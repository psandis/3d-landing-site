import { useRef, useSyncExternalStore } from 'react'
import { useFrame } from '@react-three/fiber'
import { createWalker } from './walker'
import { stepDog } from './heel'
import { dogOrder } from './places'
import { useCharacter } from './CharacterContext'
import { gaitFor } from './gait'
import { talk } from './talk'
import { useCharacterModel } from './useCharacterModel'
import { personPositions } from './navigation'
import { getTerrainHeight } from './terrainHeight'
import { joggerPath } from './paths'
import SpeechBubble from './SpeechBubble'
import animals from '../data/animals.json'

const settings = { ...animals.dog, colors: {} }
const between = ({ min, max }) => min + Math.random() * (max - min)

export default function Dog({ dogRef }) {
  const groupRef = useRef()
  const walkerRef = useRef(createWalker({ x: joggerPath[0].x + 1.5, z: joggerPath[0].z - 1.5 }))
  const leaderRef = useRef({ x: joggerPath[0].x, z: joggerPath[0].z, heading: 0, speed: 0 })
  const barkRef = useRef(between(settings.bark))
  const restRef = useRef(0)
  const model = useCharacterModel(settings)
  const words = useSyncExternalStore(talk.subscribe, () => talk.textOf(settings.id))
  const { command } = useCharacter()

  useFrame((_, delta) => {
    const owner = personPositions[settings.leader]
    if (!owner || !groupRef.current) return
    const dt = Math.min(delta, 0.05)

    // The owner's pace and direction are read from how they move.
    const leader = leaderRef.current
    const moved = Math.hypot(owner.x - leader.x, owner.z - leader.z)
    if (moved > 0.0005) leader.heading = Math.atan2(owner.x - leader.x, owner.z - leader.z)
    leader.speed += (moved / dt - leader.speed) * Math.min(1, dt * 8)
    leader.x = owner.x
    leader.z = owner.z

    const dog = walkerRef.current
    stepDog(dog, leader, dt, dogOrder(command))
    dogRef.current = dog

    groupRef.current.position.set(dog.x, getTerrainHeight(dog.x, dog.z), dog.z)
    groupRef.current.rotation.y = dog.heading

    restRef.current = dog.arrived ? restRef.current + dt : 0
    const nose = Math.max(0, Math.min(1, restRef.current - 2.5))
    const gait = gaitFor(dog.speed, settings.stride)
    const { actions, mixer } = model
    actions.idle.setEffectiveWeight(gait.idle * (1 - nose))
    actions.rest.setEffectiveWeight(gait.idle * nose)
    actions.walk.setEffectiveWeight(gait.walk)
    actions.run.setEffectiveWeight(gait.run)
    actions.walk.setEffectiveTimeScale(gait.walkRate)
    actions.run.setEffectiveTimeScale(gait.runRate)
    mixer.update(dt)

    barkRef.current -= dt
    if (barkRef.current <= 0) {
      barkRef.current = between(settings.bark)
      talk.say(settings.id, 'chat')
    }
  })

  const bark = (e) => {
    e.stopPropagation()
    talk.say(settings.id, 'click')
  }

  return (
    <group ref={groupRef} onClick={bark}>
      <primitive object={model.scene} scale={settings.height / settings.modelHeight} />
      <mesh position={[0, settings.height / 2, 0]}>
        <sphereGeometry args={[0.6, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {words && <SpeechBubble text={words} height={settings.height + 0.45} />}
    </group>
  )
}
