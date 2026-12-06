import { useFrame } from '@react-three/fiber'
import { useCharacter } from './CharacterContext'
import { timeStore } from './timeStore'

// Lets the day pass once the visitor is in the world.
export default function TimeKeeper() {
  const { stage } = useCharacter()

  useFrame((_, delta) => {
    if (stage === 'explore') timeStore.advance(Math.min(delta, 0.1))
  })

  return null
}
