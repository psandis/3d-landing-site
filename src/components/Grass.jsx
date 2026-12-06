import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import landscape from '../data/landscape.json'
import { scatter, trailDistance, flowerPatches } from './scatter'
import { getTerrainHeight } from './terrainHeight'
import { seededRandom, smoothstep } from './noise'
import { quality } from './quality'

const { grass, trail, seed } = landscape
const clock = { value: 0 }

// One tuft: a handful of tapered blades, dark at the root and light at the tip.
function createTuft() {
  const rand = seededRandom(seed + 7)
  const positions = []
  const colors = []
  const normals = []
  const index = []
  const base = new THREE.Color(grass.base)
  const tip = new THREE.Color(1, 1, 1)

  for (let blade = 0; blade < 5; blade++) {
    const angle = rand() * Math.PI * 2
    const offsetX = (rand() - 0.5) * 0.35
    const offsetZ = (rand() - 0.5) * 0.35
    const height = grass.tuftHeight * (0.6 + rand() * 0.6)
    const lean = (rand() - 0.5) * 0.22
    const sideX = Math.cos(angle) * 0.032
    const sideZ = Math.sin(angle) * 0.032
    const start = positions.length / 3

    positions.push(
      offsetX - sideX, 0, offsetZ - sideZ,
      offsetX + sideX, 0, offsetZ + sideZ,
      offsetX + lean, height, offsetZ + lean * 0.5
    )
    colors.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b)
    // Normals point up so the blades are lit like the ground, from both sides.
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0)
    index.push(start, start + 1, start + 2, start + 1, start, start + 2)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setIndex(index)
  return geometry
}

// The wind is worked out on the graphics card, not once per tuft in JavaScript.
function addWind(shader) {
  shader.uniforms.time = clock
  shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    vec3 root = instanceMatrix[3].xyz;
    float gust = sin(time * 1.7 + root.x * 0.35 + root.z * 0.22) + 0.5 * sin(time * 3.1 + root.x * 0.9);
    float bend = position.y / ${grass.tuftHeight.toFixed(3)};
    transformed.x += gust * bend * bend * ${grass.wind.toFixed(3)};
    transformed.z += gust * bend * bend * ${(grass.wind * 0.5).toFixed(3)};`
  )
}

export default function Grass() {
  const meshRef = useRef()
  const geometry = useMemo(() => createTuft(), [])
  const spots = useMemo(() => {
    const meadow = scatter({ count: quality.tufts, radius: grass.radius, seed: seed + 1, clearOfTrails: trail.width + 0.3 })
    // Flowers grow among tall grass, so every patch gets a crowd of tufts of its own.
    const rand = seededRandom(seed + 11)
    const among = flowerPatches(quality.flowerShare).flatMap((patch) =>
      Array.from({ length: grass.aroundFlowers }, () => {
        const angle = rand() * Math.PI * 2
        const reach = Math.sqrt(rand()) * 1.9
        const x = patch.x + Math.cos(angle) * reach
        const z = patch.z + Math.sin(angle) * reach
        return { x, z, y: getTerrainHeight(x, z), turn: rand() * Math.PI * 2, size: 0.7 + rand() * 0.3, pick: rand() }
      })
    )
    return [...meadow, ...among]
  }, [])

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    spots.forEach((spot, i) => {
      const edge = 1 - smoothstep(grass.radius * 0.75, grass.radius, Math.hypot(spot.x, spot.z))
      const meadow = smoothstep(trail.width + 0.3, trail.width + 2, trailDistance(spot.x, spot.z))
      dummy.position.set(spot.x, spot.y - 0.02, spot.z)
      dummy.rotation.set(0, spot.turn, 0)
      dummy.scale.setScalar((0.6 + spot.size * 0.8) * (0.4 + 0.6 * edge) * (0.55 + 0.45 * meadow))
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
      meshRef.current.setColorAt(i, color.set(grass.tips[Math.floor(spot.pick * grass.tips.length)]))
    })
    meshRef.current.instanceMatrix.needsUpdate = true
    meshRef.current.instanceColor.needsUpdate = true
    meshRef.current.computeBoundingSphere()
  }, [spots])

  useFrame((state) => {
    clock.value = state.clock.elapsedTime
  })

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, spots.length]} receiveShadow>
      <meshLambertMaterial vertexColors onBeforeCompile={addWind} />
    </instancedMesh>
  )
}
