import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createLog, createHearth, createTent, createDogBed } from './campShapes'
import { campPoint, tentSpot, dogSpot } from './campLayout'
import { getTerrainHeight } from './terrainHeight'
import { timeStore } from './timeStore'
import { darknessAt } from './timeOfDay'
import camp from '../data/camp.json'

const { center, fire, seat, tent } = camp
const ground = getTerrainHeight(center.x, center.z)
const { logRadius } = seat

function Flames() {
  const group = useRef()
  const light = useRef()

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    group.current.children.forEach((flame, i) => {
      const flicker = Math.sin(t * (7 + i) + i * 2.1) * 0.5 + Math.sin(t * (13 - i) + i) * 0.5
      flame.scale.set(1 - flicker * 0.12, 1 + flicker * 0.32, 1 - flicker * 0.12)
      flame.rotation.y = t * (0.8 + i * 0.2)
    })
    // After dark the fire is the main light, strong enough to tell the people apart.
    const dark = darknessAt(timeStore.hour)
    light.current.intensity = fire.lightStrength * (1 + dark * fire.nightBoost) * (1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.06)
    light.current.distance = fire.lightReach + dark * fire.nightReach
  })

  return (
    <>
      <group ref={group}>
        {Array.from({ length: fire.flames }, (_, i) => {
          const angle = (i / fire.flames) * Math.PI * 2
          const reach = i === 0 ? 0 : 0.19
          const tall = i === 0 ? 0.75 : 0.34 + (i % 3) * 0.1
          return (
            <group key={i} position={[Math.sin(angle) * reach, 0.1, Math.cos(angle) * reach]}>
              <mesh position={[0, tall / 2, 0]}>
                <coneGeometry args={[i === 0 ? 0.2 : 0.11, tall, 6]} />
                <meshBasicMaterial
                  color={i % 2 ? '#ffb02e' : '#ff6a1a'}
                  transparent
                  opacity={0.78}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            </group>
          )
        })}
      </group>
      <pointLight ref={light} position={[0, 0.8, 0]} color={fire.light} decay={1.6} />
    </>
  )
}

function Smoke() {
  const group = useRef()

  useFrame(({ clock }) => {
    group.current.children.forEach((puff, i) => {
      const age = (clock.elapsedTime * 0.16 + i / fire.smoke) % 1
      puff.position.set(Math.sin(age * 5 + i) * age * 0.5 - age * 0.9, 0.8 + age * 3.4, Math.cos(age * 4 + i) * age * 0.35)
      puff.scale.setScalar(0.08 + age * 0.38)
      puff.material.opacity = Math.sin(age * Math.PI) * 0.22
    })
  })

  return (
    <group ref={group}>
      {Array.from({ length: fire.smoke }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#d8dbe0" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

export default function Camp() {
  const shapes = useMemo(
    () => ({ log: createLog(seat.length, logRadius), hearth: createHearth(fire.radius * 0.75), tent: createTent(tent.color), bed: createDogBed() }),
    []
  )
  const logs = Object.values(camp.seats).map((degrees) => campPoint(degrees, camp.radius + seat.behind))

  return (
    <group>
      <group position={[center.x, ground, center.z]}>
        <mesh geometry={shapes.hearth} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.95} />
        </mesh>
        <Flames />
        <Smoke />
      </group>

      {logs.map((log, i) => (
        <mesh key={i} geometry={shapes.log} position={[log.x, ground + logRadius * 0.85, log.z]} rotation={[0, log.angle, 0]} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.9} />
        </mesh>
      ))}

      {/* The dog's bed, where it settles for the night */}
      <mesh geometry={shapes.bed} position={[dogSpot.x, getTerrainHeight(dogSpot.x, dogSpot.z), dogSpot.z]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>

      {/* The tent opens toward the fire */}
      <mesh
        geometry={shapes.tent}
        position={[tentSpot.x, getTerrainHeight(tentSpot.x, tentSpot.z), tentSpot.z]}
        rotation={[0, tentSpot.angle + Math.PI, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial vertexColors roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
