import { describe, expect, it } from 'vitest'
import landscape from '../src/data/landscape.json'
import pond from '../src/data/pond.json'
import { lilyPads, reeds, duckPosition } from '../src/components/pondLife'
import { waveHeight } from '../src/components/waves'
import { getTerrainHeight, lakeDistance } from '../src/components/terrainHeight'

const { lake } = landscape

describe('waves', () => {
  it('move the open water and rest at the shore', () => {
    const heights = Array.from({ length: 60 }, (_, i) => waveHeight(lake.x, lake.z, i * 0.1))
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.04)
    expect(waveHeight(lake.x + lake.radius * 1.1, lake.z, 3)).toBeCloseTo(0)
  })
})

describe('pond life', () => {
  it('floats the lilies on water deep enough for the waves', () => {
    const pads = lilyPads()
    expect(pads.length).toBeGreaterThan(20)
    expect(pads.some((pad) => pad.flower)).toBe(true)
    for (const pad of pads) expect(getTerrainHeight(pad.x, pad.z)).toBeLessThan(lake.level - 0.1)
  })

  it('roots the reeds along the shore', () => {
    const all = reeds()
    expect(all.length).toBeGreaterThan(50)
    for (const reed of all) {
      expect(lakeDistance(reed.x, reed.z)).toBeGreaterThan(lake.radius * 0.8)
      expect(lakeDistance(reed.x, reed.z)).toBeLessThan(lake.radius * 1.12)
      expect(reed.y).toBeLessThanOrEqual(lake.level)
    }
  })

  it('keeps the ducks swimming in open water', () => {
    for (const duck of pond.ducks) {
      for (let time = 0; time < 120; time += 0.5) {
        const here = duckPosition(duck, time)
        expect(getTerrainHeight(here.x, here.z)).toBeLessThan(lake.level - 0.3)
        expect(lakeDistance(here.x, here.z)).toBeLessThan(lake.radius * pond.pads.from)
      }
    }
  })
})
