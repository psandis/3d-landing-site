import { describe, expect, it, beforeEach } from 'vitest'
import formation from '../src/data/formation.json'
import walking from '../src/data/walking.json'
import cast from '../src/data/cast.json'
import { lineSlots, cameraDistance } from '../src/components/formation'
import { orderFor, places } from '../src/components/places'
import { createWalker, stepWalker, turnToward } from '../src/components/walker'
import { personPositions, isBlocked } from '../src/components/navigation'
import { explorerPath, hikerPath, joggerPath, wandererPath, scoutPath } from '../src/components/paths'

const paths = { explorer: explorerPath, hiker: hikerPath, jogger: joggerPath, wanderer: wandererPath, scout: scoutPath }
const people = cast.characters.map(({ id, speed }) => ({ id, speed, path: paths[id] }))
const dt = 1 / 60

function start() {
  return people.map((character) => {
    const walker = createWalker(character.path[0])
    personPositions[character.id] = { x: walker.x, z: walker.z }
    return { character, walker }
  })
}

function run(group, seconds, command, watch) {
  for (let frame = 0; frame < seconds / dt; frame++) {
    for (const { character, walker } of group) {
      const before = { ...walker }
      stepWalker(walker, character, dt, orderFor(command, character.id))
      personPositions[character.id] = { x: walker.x, z: walker.z }
      watch?.(before, walker, character)
    }
  }
}

function expectAllThere(group, command) {
  for (const { character, walker } of group) {
    const { slot, heading, formation: settings } = orderFor(command, character.id)
    expect(Math.hypot(walker.x - slot.x, walker.z - slot.z), character.id).toBeLessThanOrEqual(settings.arriveDistance)
    expect(Math.abs(turnToward(walker.heading, heading, 10) - walker.heading), character.id).toBeLessThan(0.01)
    expect(walker.speed, character.id).toBe(0)
  }
}

beforeEach(() => {
  for (const id of Object.keys(personPositions)) delete personPositions[id]
})

describe('places', () => {
  for (const command of Object.keys(places)) {
    it(`gives everyone a free spot of their own at the ${command}`, () => {
      const spots = people.map((person) => places[command].spot(person.id).slot)
      for (const spot of spots) expect(isBlocked(spot.x, spot.z)).toBe(false)
      for (let i = 0; i < spots.length; i++) {
        for (let j = i + 1; j < spots.length; j++) {
          expect(Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z)).toBeGreaterThan(1.2)
        }
      }
    })
  }

  it('spaces the line evenly', () => {
    const spots = formation.order.map((id) => lineSlots(formation)[id])
    for (let i = 1; i < spots.length; i++) {
      expect(Math.hypot(spots[i].x - spots[i - 1].x, spots[i].z - spots[i - 1].z)).toBeCloseTo(formation.spacing)
    }
  })

  it('moves the camera back on a narrow screen', () => {
    expect(cameraDistance(formation, 50, 0.46)).toBeGreaterThan(cameraDistance(formation, 50, 1.8))
  })
})

// A command can arrive at any moment, so each is tried at many points of the walk.
for (const command of Object.keys(places)) {
  describe(`calling everyone to the ${command}`, () => {
    for (let after = 0; after <= 120; after += 3) {
      it(`works when ordered after ${after} s`, () => {
        const group = start()
        run(group, after, null)
        run(group, 55, command)
        expectAllThere(group, command)
      })
    }
  })
}

describe('changing orders', () => {
  it('moves from the line to the camp and sends everyone off again', () => {
    const group = start()
    run(group, 55, 'line')
    run(group, 55, 'camp')
    expectAllThere(group, 'camp')
    run(group, 5, null)
    for (const { character, walker } of group) {
      const { slot } = orderFor('camp', character.id)
      expect(Math.hypot(walker.x - slot.x, walker.z - slot.z), character.id).toBeGreaterThan(2)
    }
  })
})

describe('smooth movement', () => {
  it('never jumps in speed or snaps round, whatever the order', () => {
    const group = start()
    const check = (before, after, character) => {
      expect(after.speed - before.speed, character.id).toBeLessThanOrEqual(walking.acceleration * dt + 1e-9)
      const turned = Math.abs(turnToward(before.heading, after.heading, 10) - before.heading)
      expect(turned, character.id).toBeLessThanOrEqual(walking.turnRate * dt + 1e-9)
    }
    run(group, 30, null, check)
    run(group, 30, 'line', check)
    run(group, 30, 'camp', check)
    run(group, 10, null, check)
  })

  it('takes the shorter way round', () => {
    expect(turnToward(3, -3, 0.1)).toBeCloseTo(3.1)
  })
})
