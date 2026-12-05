import { describe, expect, it, beforeEach } from 'vitest'
import formation from '../src/data/formation.json'
import walking from '../src/data/walking.json'
import cast from '../src/data/cast.json'
import { lineSlots, formationHeading, cameraDistance } from '../src/components/formation'
import { createWalker, stepWalker, turnToward } from '../src/components/walker'
import { personPositions, isInsideAnyTree } from '../src/components/navigation'
import { explorerPath, hikerPath, joggerPath, wandererPath, scoutPath } from '../src/components/paths'

const paths = { explorer: explorerPath, hiker: hikerPath, jogger: joggerPath, wanderer: wandererPath, scout: scoutPath }
const people = cast.characters.map(({ id, speed }) => ({ id, speed, path: paths[id] }))
const slots = lineSlots(formation)
const heading = formationHeading(formation)
const dt = 1 / 60

function start() {
  return people.map((character) => {
    const walker = createWalker(character.path[0])
    personPositions[character.id] = { x: walker.x, z: walker.z }
    return { character, walker }
  })
}

function run(group, seconds, ordered, watch) {
  for (let frame = 0; frame < seconds / dt; frame++) {
    for (const { character, walker } of group) {
      const order = ordered ? { slot: slots[character.id], heading, formation } : null
      const before = { ...walker }
      stepWalker(walker, character, dt, order)
      personPositions[character.id] = { x: walker.x, z: walker.z }
      watch?.(before, walker, character)
    }
  }
}

beforeEach(() => {
  for (const id of Object.keys(personPositions)) delete personPositions[id]
})

describe('line slots', () => {
  it('gives every character its own place, evenly spaced and clear of trees', () => {
    const places = formation.order.map((id) => slots[id])
    expect(places).toHaveLength(people.length)
    for (let i = 1; i < places.length; i++) {
      expect(Math.hypot(places[i].x - places[i - 1].x, places[i].z - places[i - 1].z)).toBeCloseTo(formation.spacing)
    }
    for (const place of places) expect(isInsideAnyTree(place.x, place.z)).toBe(false)
  })

  it('moves the camera back on a narrow screen', () => {
    expect(cameraDistance(formation, 50, 0.46)).toBeGreaterThan(cameraDistance(formation, 50, 1.8))
  })
})

describe('lining up on command', () => {
  // The command can arrive at any moment, so it is tried at many points of the walk.
  for (let after = 0; after <= 120; after += 3) {
    it(`brings everyone to the line when ordered after ${after} s`, () => {
      const group = start()
      run(group, after, false)
      run(group, 50, true)
      for (const { character, walker } of group) {
        const slot = slots[character.id]
        expect(Math.hypot(walker.x - slot.x, walker.z - slot.z), character.id).toBeLessThanOrEqual(formation.arriveDistance)
        expect(Math.abs(turnToward(walker.heading, heading, 10) - walker.heading), character.id).toBeLessThan(0.01)
        expect(walker.speed, character.id).toBe(0)
      }
    })
  }

  it('sends everyone walking again afterwards', () => {
    const group = start()
    run(group, 50, true)
    run(group, 5, false)
    for (const { character, walker } of group) {
      const slot = slots[character.id]
      expect(Math.hypot(walker.x - slot.x, walker.z - slot.z), character.id).toBeGreaterThan(2)
    }
  })
})

describe('smooth movement', () => {
  it('never jumps in speed or snaps round, walking or lining up', () => {
    const group = start()
    const check = (before, after, character) => {
      expect(after.speed - before.speed, character.id).toBeLessThanOrEqual(walking.acceleration * dt + 1e-9)
      const turned = Math.abs(turnToward(before.heading, after.heading, 10) - before.heading)
      expect(turned, character.id).toBeLessThanOrEqual(walking.turnRate * dt + 1e-9)
    }
    run(group, 30, false, check)
    run(group, 30, true, check)
    run(group, 10, false, check)
  })

  it('takes the shorter way round', () => {
    expect(turnToward(3, -3, 0.1)).toBeCloseTo(3.1)
  })
})
