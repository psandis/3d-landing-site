import { Suspense, useRef } from 'react'
import Dog from './Dog'
import Rabbits from './Rabbits'

export default function Animals() {
  const dogRef = useRef(null)

  return (
    <>
      <Suspense fallback={null}>
        <Dog dogRef={dogRef} />
      </Suspense>
      <Rabbits dogRef={dogRef} />
    </>
  )
}
