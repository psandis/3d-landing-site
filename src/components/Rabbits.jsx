import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createRabbits, stepRabbit } from './hopping'
import { tint } from './plantShapes'
import { personPositions } from './navigation'
import { timeStore } from './timeStore'
import { darknessAt } from './timeOfDay'
import { getTerrainHeight } from './terrainHeight'
import animals from '../data/animals.json'

function createRabbitShape(color) {
  const ball = (radius, x, y, z, sx, sy, sz, hex) =>
    tint(new THREE.SphereGeometry(radius, 12, 9).scale(sx, sy, sz).translate(x, y, z), hex, 0.25)
  const ear = (side) =>
    tint(new THREE.CapsuleGeometry(0.035, 0.2, 3, 8).scale(1, 1, 0.55).rotateZ(-side * 0.22).rotateX(-0.25).translate(side * 0.065, 0.54, 0.13), color, 0.2)
  return mergeGeometries([
    ball(0.17, 0, 0.19, -0.04, 0.95, 0.95, 1.3, color),
    ball(0.11, 0, 0.33, 0.19, 1, 1, 1.05, color),
    ear(-1),
    ear(1),
    ball(0.065, 0, 0.23, -0.28, 1, 1, 1, '#f4f0e8'),
    ball(0.02, -0.075, 0.36, 0.26, 1, 1, 1, '#161210'),
    ball(0.02, 0.075, 0.36, 0.26, 1, 1, 1, '#161210'),
    ball(0.02, 0, 0.32, 0.3, 1.2, 0.8, 1, '#c98579'),
    ball(0.075, -0.11, 0.06, -0.06, 0.7, 0.55, 1.5, color),
    ball(0.075, 0.11, 0.06, -0.06, 0.7, 0.55, 1.5, color),
    ball(0.05, -0.07, 0.06, 0.16, 0.8, 1.2, 1, color),
    ball(0.05, 0.07, 0.06, 0.16, 0.8, 1.2, 1, color),
  ])
}

export default function Rabbits({ dogRef }) {
  const rabbitsRef = useRef(null)
  const meshes = useRef([])
  const { colors, count } = animals.rabbits
  const shapes = useMemo(() => colors.map(createRabbitShape), [colors])

  useEffect(() => {
    rabbitsRef.current = createRabbits()
  }, [])

  useFrame((_, delta) => {
    if (!rabbitsRef.current) return
    const asleep = darknessAt(timeStore.hour) > 0.6
    const threats = Object.values(personPositions)
    if (dogRef.current) threats.push(dogRef.current)
    rabbitsRef.current.forEach((rabbit, i) => {
      stepRabbit(rabbit, threats, Math.min(delta, 0.05), asleep)
      const mesh = meshes.current[i]
      mesh.position.set(rabbit.x, getTerrainHeight(rabbit.x, rabbit.z) + rabbit.lift, rabbit.z)
      mesh.rotation.set(rabbit.jump ? Math.cos(rabbit.jump.done * Math.PI) * -0.45 : 0, rabbit.heading, 0, 'YXZ')
    })
  })

  return Array.from({ length: count }, (_, i) => (
    <mesh key={i} ref={(mesh) => { meshes.current[i] = mesh }} geometry={shapes[i % shapes.length]} scale={1.25} castShadow>
      <meshStandardMaterial vertexColors roughness={0.95} />
    </mesh>
  ))
}
