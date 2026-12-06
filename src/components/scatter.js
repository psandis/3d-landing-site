// Decides where things grow. No drawing here, so it can be tested.
import landscape from '../data/landscape.json'
import { seededRandom, valueNoise } from './noise'
import { getTerrainHeight, isInWater } from './terrainHeight'
import { campDistance } from './campLayout'
import camp from '../data/camp.json'
import { explorerPath, hikerPath, joggerPath, wandererPath, scoutPath } from './paths'

export const trails = [explorerPath, hikerPath, joggerPath, wandererPath, scoutPath]

const segments = trails.flatMap((path) => path.map((from, i) => [from, path[(i + 1) % path.length]]))

export function trailDistance(x, z) {
  // A little wobble keeps the paths from looking ruled.
  const px = x + (valueNoise(x * 0.35, z * 0.35) - 0.5) * 1.8
  const pz = z + (valueNoise(z * 0.35, x * 0.35) - 0.5) * 1.8
  let best = Infinity
  for (const [a, b] of segments) {
    const dx = b.x - a.x
    const dz = b.z - a.z
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / (dx * dx + dz * dz || 1)))
    best = Math.min(best, Math.hypot(px - a.x - dx * t, pz - a.z - dz * t))
  }
  return best
}

// Evenly random spots inside a ring, skipping water and, if asked, the trails.
export function scatter({ count, radius, from = 0, seed, clearOfTrails = 0 }) {
  const rand = seededRandom(seed)
  const spots = []
  for (let attempt = 0; attempt < count * 4 && spots.length < count; attempt++) {
    const angle = rand() * Math.PI * 2
    const distance = Math.sqrt(from * from + rand() * (radius * radius - from * from))
    const x = Math.cos(angle) * distance
    const z = Math.sin(angle) * distance
    if (isInWater(x, z) || campDistance(x, z) < camp.level.bare) continue
    if (clearOfTrails && trailDistance(x, z) < clearOfTrails) continue
    spots.push({ x, z, y: getTerrainHeight(x, z), turn: rand() * Math.PI * 2, size: rand(), pick: rand() })
  }
  return spots
}

export const FLOWERS_PER_PATCH = 14

// The meadow patches where flowers grow, shared so the grass can gather round them.
export function flowerPatches(share) {
  const { flowers, seed } = landscape
  const count = Math.ceil(Math.round(flowers.count * share) / FLOWERS_PER_PATCH)
  return scatter({ count, radius: flowers.radius, seed: seed + 6, clearOfTrails: 2 })
}

export function pickQuality(isSmallDevice) {
  return landscape.quality[isSmallDevice ? 'mobile' : 'desktop']
}
