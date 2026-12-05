import { useMemo } from 'react'
import * as THREE from 'three'
import landscape from '../data/landscape.json'
import { getTerrainHeight, lakeDistance } from './terrainHeight'
import { trailDistance } from './scatter'
import { campDistance } from './campLayout'
import camp from '../data/camp.json'
import { layeredNoise, valueNoise, smoothstep } from './noise'

const { size, segments, lake, trail, ground } = landscape

function createGround() {
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments)
  geometry.rotateX(-Math.PI / 2)
  const positions = geometry.attributes.position
  for (let i = 0; i < positions.count; i++) {
    positions.setY(i, getTerrainHeight(positions.getX(i), positions.getZ(i)))
  }
  geometry.computeVertexNormals()
  paint(geometry)
  return geometry
}

// Colours the ground by what is there: meadow, dry patches, slopes, trails and shore.
function paint(geometry) {
  const palette = Object.fromEntries(Object.entries(ground).map(([name, hex]) => [name, new THREE.Color(hex)]))
  const positions = geometry.attributes.position
  const normals = geometry.attributes.normal
  const colors = new Float32Array(positions.count * 3)
  const color = new THREE.Color()

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    const steep = 1 - normals.getY(i)

    color.copy(palette.grassDark).lerp(palette.grassLight, smoothstep(0.3, 0.7, layeredNoise(x * 0.09, z * 0.09)))
    color.lerp(palette.dryGrass, smoothstep(0.58, 0.8, layeredNoise(x * 0.045 + 31, z * 0.045 + 17)) * 0.8)
    color.lerp(palette.high, smoothstep(5, 13, y))
    color.lerp(palette.rock, smoothstep(0.16, 0.34, steep))
    color.lerp(palette.soil, 1 - smoothstep(trail.width, trail.width + trail.soft, trailDistance(x, z)))

    if (lakeDistance(x, z) < lake.radius * 1.5) {
      color.lerp(palette.sand, 1 - smoothstep(lake.level + 0.1, lake.level + 0.55, y))
      color.lerp(palette.lakeBed, smoothstep(lake.level, lake.level - 0.8, y))
    }

    // Trodden earth around the fire.
    color.lerp(palette.soil, 1 - smoothstep(camp.level.bare * 0.45, camp.level.bare, campDistance(x, z) + valueNoise(x, z) * 0.8))

    color.multiplyScalar(0.9 + valueNoise(x * 1.7, z * 1.7) * 0.2)
    color.toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

export default function Terrain() {
  const geometry = useMemo(() => createGround(), [])

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} />
    </mesh>
  )
}
