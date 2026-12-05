import { Suspense } from 'react'
import PersonBase from './PersonBase'
import { explorerPath, hikerPath, joggerPath, wandererPath, scoutPath } from './paths'
import cast from '../data/cast.json'

const paths = { explorer: explorerPath, hiker: hikerPath, jogger: joggerPath, wanderer: wandererPath, scout: scoutPath }

// The world shows at once; the people step in when their models have arrived.
export default function People() {
  return cast.characters.map((character) => (
    <Suspense key={character.id} fallback={null}>
      <PersonBase character={character} path={paths[character.id]} />
    </Suspense>
  ))
}
