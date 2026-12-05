import { Suspense, useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import PersonBase from './PersonBase'
import { createEncounters } from './encounters'
import { personPositions } from './navigation'
import { talk } from './talk'
import { useCharacter } from './CharacterContext'
import { explorerPath, hikerPath, joggerPath, wandererPath, scoutPath } from './paths'
import cast from '../data/cast.json'

const paths = { explorer: explorerPath, hiker: hikerPath, jogger: joggerPath, wanderer: wandererPath, scout: scoutPath }

// The world shows at once; the people step in when their models have arrived.
export default function People() {
  const encountersRef = useRef(null)
  const { command } = useCharacter()

  useEffect(() => {
    encountersRef.current = createEncounters()
  }, [])

  // Whatever was being said belongs to the previous order.
  useEffect(() => talk.hush, [command])

  useFrame(({ clock }) => {
    const lines = encountersRef.current?.update(clock.elapsedTime, personPositions, !command) ?? []
    for (const line of lines) talk.say(line.id, line.event, line.delay)
  })

  return cast.characters.map((character) => (
    <Suspense key={character.id} fallback={null}>
      <PersonBase character={character} path={paths[character.id]} encountersRef={encountersRef} />
    </Suspense>
  ))
}
