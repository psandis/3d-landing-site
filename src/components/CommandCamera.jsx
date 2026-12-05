import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useCharacter } from './CharacterContext'
import { cameraDistance } from './formation'
import { places } from './places'
import { getTerrainHeight } from './terrainHeight'

// Turns the view toward the place everyone is called to, then hands control back.
export default function CommandCamera({ orbitControlsRef }) {
  const { command, povMode } = useCharacter()
  const timeLeft = useRef(0)

  useEffect(() => {
    timeLeft.current = places[command]?.settings.camera.seconds ?? 0
  }, [command])

  useFrame(({ camera, size }, delta) => {
    const controls = orbitControlsRef.current
    if (timeLeft.current <= 0 || povMode || !controls) return
    timeLeft.current -= delta

    const { settings, heading } = places[command]
    const { center, camera: view } = settings
    const distance = cameraDistance(settings, camera.fov, size.width / size.height)
    const ground = getTerrainHeight(center.x, center.z)
    const eye = new THREE.Vector3(
      center.x + Math.sin(heading) * distance,
      ground + view.height,
      center.z + Math.cos(heading) * distance
    )
    const blend = 1 - Math.exp(-3 * delta)

    camera.position.lerp(eye, blend)
    controls.target.lerp(new THREE.Vector3(center.x, ground + view.lookHeight, center.z), blend)
    controls.update()
  })

  return null
}
