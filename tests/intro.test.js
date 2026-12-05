import { describe, expect, it } from 'vitest'
import intro from '../src/data/intro.json'
import { orbitView, createFlight } from '../src/components/flight'
import { getTerrainHeight } from '../src/components/terrainHeight'
import { treePositions } from '../src/components/worldData'
import { tentSpot } from '../src/components/campLayout'

const { orbit, flight, captions } = intro

// The visitor may press enter at any point of the circle.
const starts = Array.from({ length: 24 }, (_, i) => (i * 360) / 24 / orbit.degreesPerSecond)

describe('opening flight', () => {
  it('begins where the camera is and ends at the everyday view', () => {
    const from = orbitView(7)
    const fly = createFlight(from.eye, from.look)
    expect(fly(0).eye.distanceTo(from.eye)).toBeCloseTo(0)
    const end = fly(flight.seconds)
    expect(end.done).toBe(true)
    expect(end.eye.toArray().map(Math.round)).toEqual(flight.eye.at(-1))
    expect(end.look.toArray().map(Math.round)).toEqual(flight.look.at(-1))
  })

  it('never goes into the ground, a tree or the tent, from anywhere on the circle', () => {
    for (const start of starts) {
      const from = orbitView(start)
      const fly = createFlight(from.eye, from.look)
      for (let time = 0; time <= flight.seconds; time += 0.05) {
        const { eye } = fly(time)
        expect(eye.y - getTerrainHeight(eye.x, eye.z)).toBeGreaterThan(3)
        expect(Math.hypot(eye.x - tentSpot.x, eye.z - tentSpot.z, eye.y)).toBeGreaterThan(3)
        for (const tree of treePositions) {
          const size = tree.radius / 1.8
          if (Math.hypot(eye.x - tree.x, eye.z - tree.z) > 1.5 * size) continue
          expect(eye.y, `tree at ${tree.x.toFixed(0)},${tree.z.toFixed(0)}`).toBeGreaterThan(getTerrainHeight(tree.x, tree.z) + 4.8 * size)
        }
      }
    }
  })

  it('moves without jumps', () => {
    const from = orbitView(0)
    const fly = createFlight(from.eye, from.look)
    let before = fly(0).eye
    for (let time = 1 / 60; time <= flight.seconds; time += 1 / 60) {
      const { eye } = fly(time)
      expect(eye.distanceTo(before)).toBeLessThan(1)
      before = eye
    }
  })

  it('shows each title in turn within the flight', () => {
    captions.forEach((caption, i) => {
      expect(caption.at + caption.seconds).toBeLessThanOrEqual(flight.seconds)
      if (i) expect(caption.at).toBeGreaterThanOrEqual(captions[i - 1].at + captions[i - 1].seconds)
    })
  })
})
