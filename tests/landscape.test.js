import { describe, expect, it } from 'vitest'
import landscape from '../src/data/landscape.json'
import formation from '../src/data/formation.json'
import { getTerrainHeight, isInWater, lakeDistance } from '../src/components/terrainHeight'
import { scatter, trails, trailDistance, pickQuality } from '../src/components/scatter'
import { treePositions } from '../src/components/worldData'
import { lineSlots } from '../src/components/formation'

const { lake } = landscape

describe('lake', () => {
  it('holds water in the middle and has dry banks all round', () => {
    expect(getTerrainHeight(lake.x, lake.z)).toBeLessThan(lake.level - 1)
    for (let angle = 0; angle < Math.PI * 2; angle += 0.05) {
      const x = lake.x + Math.cos(angle) * lake.radius * 1.15
      const z = lake.z + Math.sin(angle) * lake.radius * 1.15
      // The edge of the water surface must stay hidden under the ground.
      expect(getTerrainHeight(x, z)).toBeGreaterThan(lake.level)
    }
  })

  it('stays clear of every walking route and of the line', () => {
    const routes = trails.flatMap((path) =>
      path.flatMap((from, i) => {
        const to = path[(i + 1) % path.length]
        return Array.from({ length: 41 }, (_, step) => ({
          x: from.x + ((to.x - from.x) * step) / 40,
          z: from.z + ((to.z - from.z) * step) / 40,
        }))
      })
    )
    for (const point of [...routes, ...Object.values(lineSlots(formation))]) {
      expect(lakeDistance(point.x, point.z)).toBeGreaterThan(lake.radius * 1.2)
    }
  })

  it('has no trees standing in it', () => {
    for (const tree of treePositions) expect(isInWater(tree.x, tree.z)).toBe(false)
  })
})

describe('planting', () => {
  const options = { count: 500, radius: 55, seed: 3, clearOfTrails: 1 }

  it('keeps out of the water and off the trails', () => {
    for (const spot of scatter(options)) {
      expect(isInWater(spot.x, spot.z)).toBe(false)
      expect(trailDistance(spot.x, spot.z)).toBeGreaterThanOrEqual(1)
      expect(spot.y).toBe(getTerrainHeight(spot.x, spot.z))
    }
  })

  it('is the same on every visit', () => {
    expect(scatter(options)).toEqual(scatter(options))
  })

  it('draws less on small devices', () => {
    expect(pickQuality(true).tufts).toBeLessThan(pickQuality(false).tufts)
  })
})
