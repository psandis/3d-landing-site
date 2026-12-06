import { describe, expect, it } from 'vitest'
import intro from '../src/data/intro.json'
import { orbitView, createFlight, progressAt } from '../src/components/flight'
import { getTerrainHeight } from '../src/components/terrainHeight'
import { treePositions } from '../src/components/worldData'
import { tentSpot } from '../src/components/campLayout'

const { orbit, flight, captions, limits } = intro
const dt = 1 / 60

// The visitor may press enter at any moment of the welcome sway.
const starts = Array.from({ length: 16 }, (_, i) => (i * orbit.periodSeconds) / 16)

function fly(start) {
  const from = orbitView(start)
  return createFlight(from.eye, from.look)
}

describe('welcome view', () => {
  it('sways gently and stays on one side of the lake', () => {
    const rate = (orbit.swayDegrees * 2 * Math.PI) / orbit.periodSeconds
    expect(rate).toBeLessThan(3)
    for (const start of starts) {
      expect(orbitView(start).eye.y).toBeGreaterThan(20)
    }
  })
})

describe('opening flight', () => {
  it('begins where the camera is and ends at the everyday view', () => {
    const from = orbitView(7)
    const glide = createFlight(from.eye, from.look)
    expect(glide(0).eye.distanceTo(from.eye)).toBeCloseTo(0)
    const end = glide(flight.seconds)
    expect(end.done).toBe(true)
    const whole = (vector) => vector.toArray().map((value) => Math.round(value) + 0)
    expect(whole(end.eye)).toEqual(flight.eye.at(-1))
    expect(whole(end.look)).toEqual(flight.look.at(-1))
  })

  it('starts and stops softly and never goes backwards', () => {
    let before = 0
    for (let time = dt; time <= flight.seconds; time += dt) {
      const now = progressAt(time)
      expect(now).toBeGreaterThanOrEqual(before)
      before = now
    }
    expect(progressAt(0.5)).toBeLessThan(0.01)
    expect(progressAt(flight.seconds)).toBe(1)
  })

  it('never moves or turns hard enough to tire the eyes, wherever it starts', () => {
    for (const start of starts) {
      const glide = fly(start)
      let before = glide(0)
      for (let time = dt; time <= flight.seconds; time += dt) {
        const now = glide(time)
        expect(now.eye.distanceTo(before.eye) / dt, `speed from ${start}`).toBeLessThan(limits.speed)
        const was = before.look.clone().sub(before.eye).normalize()
        const is = now.look.clone().sub(now.eye).normalize()
        const turn = (Math.acos(Math.min(1, was.dot(is))) * 180) / Math.PI / dt
        expect(turn, `turn from ${start} at ${time.toFixed(1)} s`).toBeLessThan(limits.turnDegreesPerSecond)
        before = now
      }
    }
  })

  it('never goes into the ground, a tree or the tent, from anywhere', () => {
    for (const start of starts) {
      const glide = fly(start)
      for (let time = 0; time <= flight.seconds; time += 0.05) {
        const { eye } = glide(time)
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

  it('shows each title in turn within the flight', () => {
    captions.forEach((caption, i) => {
      expect(caption.at + caption.seconds).toBeLessThanOrEqual(flight.seconds)
      if (i) expect(caption.at).toBeGreaterThanOrEqual(captions[i - 1].at + captions[i - 1].seconds)
    })
  })
})
