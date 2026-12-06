import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getTerrainHeight } from './terrainHeight'
import { personPositions } from './navigation'
import { createWalker, stepWalker } from './walker'
import { orderFor } from './places'
import { gaitFor } from './gait'
import { talk } from './talk'
import { timeStore } from './timeStore'
import { darknessAt } from './timeOfDay'
import { useCharacterModel } from './useCharacterModel'
import { useCharacter } from './CharacterContext'
import SpeechBubble from './SpeechBubble'
import camp from '../data/camp.json'
import cast from '../data/cast.json'
import speech from '../data/speech.json'

const between = ({ min, max }) => min + Math.random() * (max - min)

// Plays the blend that fits the speed, with a gesture laid over it when one is due.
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

export default function PersonBase({ character, path, encountersRef }) {
  const { id, speed, height, modelHeight, stride } = character
  const groupRef = useRef()
  const walkerRef = useRef(createWalker(path[0]))
  const greetingRef = useRef(null)
  const wasArrivedRef = useRef(false)
  const seatedRef = useRef(0)
  const chatRef = useRef(between(speech.campChat))
  const frameCountRef = useRef(0)
  const model = useCharacterModel(character)
  const words = useSyncExternalStore(talk.subscribe, () => talk.textOf(id))

  const { selected, selectCharacter, updatePosition, command, povMode, stage } = useCharacter()
  const isSelected = selected === id

  useEffect(() => {
    personPositions[id] = { x: walkerRef.current.x, z: walkerRef.current.z }
  }, [id])

  // A wave to whoever has just flown in.
  useEffect(() => {
    if (stage !== 'explore') return
    greetingRef.current = 0
    model.restartGreeting()
  }, [stage, model])

  // A gesture and a line together.
  const react = (event, delay = 0) => {
    greetingRef.current = 0
    model.restartGreeting()
    talk.say(id, event, delay)
  }

  const currentOrder = () => {
    const order = orderFor(command, id)
    if (order) return order
    const partner = encountersRef.current?.partnerOf(id)
    const other = partner && personPositions[partner]
    return other ? { face: Math.atan2(other.x - walkerRef.current.x, other.z - walkerRef.current.z) } : null
  }

  useFrame((_, delta) => {
    if (!groupRef.current) return

    const dt = Math.min(delta, 0.05)
    const walker = walkerRef.current
    stepWalker(walker, { id, path, speed }, dt, currentOrder())
    personPositions[id] = { x: walker.x, z: walker.z }

    if (walker.arrived && !wasArrivedRef.current) {
      react(command === 'camp' ? 'camp' : 'line', Math.random() * 1.5)
    }
    wasArrivedRef.current = walker.arrived

    const sitting = command === 'camp' && walker.arrived
    seatedRef.current = Math.max(0, Math.min(1, seatedRef.current + (sitting ? dt : -dt * 2) * camp.seat.settle))
    if (sitting) {
      chatRef.current -= dt
      // Round the fire one speaks at a time.
      if (chatRef.current <= 0 && !talk.busy()) {
        chatRef.current = between(speech.campChat)
        react(darknessAt(timeStore.hour) > 0.6 ? 'night' : 'chat')
      }
    }

    const terrainY = getTerrainHeight(walker.x, walker.z)
    groupRef.current.position.set(walker.x, terrainY, walker.z)
    groupRef.current.rotation.y = walker.heading
    // In first person the camera sits inside this head.
    groupRef.current.visible = !(povMode && isSelected)

    model.sitter.restore()
    animate(model, greetingRef, walker.speed, stride, dt)
    const eased = seatedRef.current ** 2 * (3 - 2 * seatedRef.current)
    model.sitter.apply(eased, terrainY + camp.seat.hipHeight, new THREE.Vector3(Math.sin(walker.heading), 0, Math.cos(walker.heading)))

    // Report position every 6 frames to avoid excessive state updates
    frameCountRef.current++
    if (frameCountRef.current % 6 === 0) {
      updatePosition(id, walker.x, walker.z, terrainY)
    }
  })

  const handleClick = (e) => {
    e.stopPropagation()
    if (walkerRef.current.arrived || walkerRef.current.speed < 0.1) react('click')
    else talk.say(id, 'click')
    selectCharacter(id)
  }

  const seatedDrop = command === 'camp' ? 0.5 : 0

  return (
    <group ref={groupRef} onClick={handleClick}>
      <primitive object={model.scene} scale={height / modelHeight} />

      {/* An unseen shape that is easy to click */}
      <mesh position={[0, height / 2, 0]}>
        <capsuleGeometry args={[0.45, height - 0.9, 2, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {words && !(povMode && isSelected) && <SpeechBubble text={words} height={height + 0.75 - seatedDrop} />}

      {/* Selection indicator */}
      {isSelected && (
        <mesh position={[0, height + 0.4 - seatedDrop, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.15, 0.3, 4]} />
          <meshBasicMaterial color="#fff" />
        </mesh>
      )}
    </group>
  )
}
