// The one source of ground height: the mesh, the plants and the characters all use it.
import landscape from '../data/landscape.json'
import { layeredNoise, smoothstep } from './noise'

const { waves, roughness, hills, lake } = landscape

function openGround(x, z) {
  let height = 0
  for (const wave of waves) height += Math[wave.kind](x * wave.x + z * wave.z) * wave.height
  height += (layeredNoise(x * roughness.scale, z * roughness.scale) - 0.5) * roughness.height * 2

  const rise = smoothstep(hills.from, hills.to, Math.hypot(x, z))
  if (rise > 0) height += rise * hills.height * (0.35 + layeredNoise(x * hills.scale, z * hills.scale))
  return height
}

export function lakeDistance(x, z) {
  return Math.hypot(x - lake.x, z - lake.z)
}

export function getTerrainHeight(x, z) {
  const height = openGround(x, z)
  const distance = lakeDistance(x, z)
  if (distance > lake.radius * 1.7) return height

  // First a level bank all round the water, then the basin dug into it.
  const level = smoothstep(lake.radius * 1.7, lake.radius * 1.15, distance)
  const banked = height + (lake.level + lake.bank - height) * level
  const dug = smoothstep(lake.radius * 1.15, lake.radius * 0.55, distance)
  return banked + (lake.level - lake.depth - banked) * dug
}

export function isInWater(x, z) {
  return lakeDistance(x, z) < lake.radius * 1.2 && getTerrainHeight(x, z) < lake.level + 0.1
}
