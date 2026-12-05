import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useCharacter } from './CharacterContext'
import { formationHeading, cameraDistance } from './formation'
import { getTerrainHeight } from './terrainHeight'
import formation from '../data/formation.json'

// Turns the view toward the line when it is ordered, then hands control back.
export default function CommandCamera({ orbitControlsRef }) {
  const { command, povMode } = useCharacter()
  const timeLeft = useRef(0)

  useEffect(() => {
    timeLeft.current = command === 'line' ? formation.camera.seconds : 0
  }, [command])

  useFrame(({ camera, size }, delta) => {
    const controls = orbitControlsRef.current
    if (timeLeft.current <= 0 || povMode || !controls) return
    timeLeft.current -= delta

    const { center, camera: view } = formation
    const heading = formationHeading(formation)
    const distance = cameraDistance(formation, camera.fov, size.width / size.height)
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
