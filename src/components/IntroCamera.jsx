import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCharacter } from './CharacterContext'
import { orbitView, createFlight } from './flight'

// Moves the camera until the visitor is exploring.
export default function IntroCamera({ orbitControlsRef }) {
  const { stage, finishIntro } = useCharacter()
  const flightRef = useRef(null)
  const timeRef = useRef(0)
  const lookRef = useRef(null)

  useFrame(({ camera }, delta) => {
    if (stage === 'explore') {
      flightRef.current = null
      return
    }
    const dt = Math.min(delta, 0.05)

    if (stage === 'welcome') {
      flightRef.current = null
      timeRef.current += dt
      const view = orbitView(timeRef.current)
      camera.position.copy(view.eye)
      camera.lookAt(view.look)
      lookRef.current = view.look
      return
    }

    if (!flightRef.current) {
      flightRef.current = { at: createFlight(camera.position, lookRef.current ?? orbitView(0).look), time: 0 }
    }
    flightRef.current.time += dt
    const view = flightRef.current.at(flightRef.current.time)
    camera.position.copy(view.eye)
    camera.lookAt(view.look)
    orbitControlsRef.current?.target.copy(view.look)
    if (view.done) finishIntro()
  })

  return null
}
