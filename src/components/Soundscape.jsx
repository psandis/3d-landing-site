import { useFrame } from '@react-three/fiber'
import { audio } from './audio'
import { lakeDistance } from './terrainHeight'
import { campDistance } from './campLayout'
import landscape from '../data/landscape.json'

// Water and fire grow louder as the camera comes closer to them.
export default function Soundscape() {
  useFrame(({ camera }) => {
    const { x, y, z } = camera.position
    const toWater = Math.hypot(Math.max(0, lakeDistance(x, z) - landscape.lake.radius), y)
    audio.listen(toWater, Math.hypot(campDistance(x, z), y))
  })
  return null
}
