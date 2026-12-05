import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { getTerrainHeight } from './terrainHeight'
import { personPositions } from './navigation'
import { createWalker, stepWalker } from './walker'
import { lineSlots, formationHeading } from './formation'
import { gaitFor } from './gait'
import { useCharacterModel } from './useCharacterModel'
import { useCharacter } from './CharacterContext'
import formation from '../data/formation.json'
import cast from '../data/cast.json'

const slots = lineSlots(formation)
const lineHeading = formationHeading(formation)

// Plays the blend that fits the speed, with a greeting laid over it when one is due.
function animate(model, greeting, speed, stride, dt) {
  const gait = gaitFor(speed, stride)
  const { actions, mixer, greetLength } = model

  let greet = 0
  if (greeting.current !== null) {
    greeting.current += dt
    greet = Math.max(0, Math.min(1, greeting.current / cast.greetFade, (greetLength - greeting.current) / cast.greetFade))
    if (greeting.current >= greetLength) greeting.current = null
  }

  actions.idle.setEffectiveWeight(gait.idle * (1 - greet))
  actions.walk.setEffectiveWeight(gait.walk * (1 - greet))
  actions.run.setEffectiveWeight(gait.run * (1 - greet))
  actions.greet.setEffectiveWeight(greet)
  actions.walk.setEffectiveTimeScale(gait.walkRate)
  actions.run.setEffectiveTimeScale(gait.runRate)
  mixer.update(dt)
}

export default function PersonBase({ character, path }) {
  const { id, speed, height, modelHeight, stride } = character
  const groupRef = useRef()
  const walkerRef = useRef(createWalker(path[0]))
  const greetingRef = useRef(null)
  const wasArrivedRef = useRef(false)
  const frameCountRef = useRef(0)
  const model = useCharacterModel(character)

  const { selected, selectCharacter, updatePosition, command, povMode } = useCharacter()
  const isSelected = selected === id

  useEffect(() => {
    personPositions[id] = { x: walkerRef.current.x, z: walkerRef.current.z }
  }, [id])

  const greet = () => {
    greetingRef.current = 0
    model.restartGreeting()
  }

  useFrame((_, delta) => {
    if (!groupRef.current) return

    const dt = Math.min(delta, 0.05)
    const walker = walkerRef.current
    const order = command === 'line' ? { slot: slots[id], heading: lineHeading, formation } : null
    stepWalker(walker, { id, path, speed }, dt, order)
    personPositions[id] = { x: walker.x, z: walker.z }

    if (walker.arrived && !wasArrivedRef.current) greet()
    if (!walker.arrived && wasArrivedRef.current) greetingRef.current = null
    wasArrivedRef.current = walker.arrived

    const terrainY = getTerrainHeight(walker.x, walker.z)
    groupRef.current.position.set(walker.x, terrainY, walker.z)
    groupRef.current.rotation.y = walker.heading
    // In first person the camera sits inside this head.
    groupRef.current.visible = !(povMode && isSelected)

    animate(model, greetingRef, walker.speed, stride, dt)

    // Report position every 6 frames to avoid excessive state updates
    frameCountRef.current++
    if (frameCountRef.current % 6 === 0) {
      updatePosition(id, walker.x, walker.z, terrainY)
    }
  })

  const handleClick = (e) => {
    e.stopPropagation()
    if (walkerRef.current.arrived) greet()
    selectCharacter(id)
  }

  return (
    <group ref={groupRef} onClick={handleClick}>
      <primitive object={model.scene} scale={height / modelHeight} />

      {/* An unseen shape that is easy to click */}
      <mesh position={[0, height / 2, 0]}>
        <capsuleGeometry args={[0.45, height - 0.9, 2, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Selection indicator */}
      {isSelected && (
        <mesh position={[0, height + 0.55, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.15, 0.3, 4]} />
          <meshBasicMaterial color="#fff" />
        </mesh>
      )}
    </group>
  )
}
