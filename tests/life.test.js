import { describe, expect, it, beforeEach } from 'vitest'
import camp from '../src/data/camp.json'
import landscape from '../src/data/landscape.json'
import speech from '../src/data/speech.json'
import animals from '../src/data/animals.json'
import cast from '../src/data/cast.json'
import { campObstacles, campSeats, tentSpot } from '../src/components/campLayout'
import { chooseVoice } from '../src/components/voices'
import audio from '../src/data/audio.json'
import { trails } from '../src/components/scatter'
import { treePositions } from '../src/components/worldData'
import { isInWater, getTerrainHeight } from '../src/components/terrainHeight'
import { isBlocked, personPositions } from '../src/components/navigation'
import { createWalker, stepWalker } from '../src/components/walker'
import { stepDog } from '../src/components/heel'
import { createRabbits, stepRabbit } from '../src/components/hopping'
import { createEncounters } from '../src/components/encounters'
import { pickLine } from '../src/components/talk'
import { orderFor, dogOrder } from '../src/components/places'
import { joggerPath } from '../src/components/paths'

const dt = 1 / 60

beforeEach(() => {
  for (const id of Object.keys(personPositions)) delete personPositions[id]
})

describe('camp', () => {
  it('stands on level dry ground with room around the tent and fire', () => {
    const seats = Object.values(campSeats())
    const ground = getTerrainHeight(camp.center.x, camp.center.z)
    for (const seat of seats) {
      expect(isInWater(seat.x, seat.z)).toBe(false)
      expect(getTerrainHeight(seat.x, seat.z)).toBeCloseTo(ground)
    }
    for (const thing of campObstacles) {
      expect(isInWater(thing.x, thing.z)).toBe(false)
      for (const tree of treePositions) {
        expect(Math.hypot(tree.x - thing.x, tree.z - thing.z)).toBeGreaterThan(thing.radius + 1)
      }
    }
  })

  it('keeps the whole tent and every log on level ground', () => {
    const ground = getTerrainHeight(camp.center.x, camp.center.z)
    const reach = camp.tent.radius + 0.4
    for (let angle = 0; angle < Math.PI * 2; angle += 0.2) {
      expect(getTerrainHeight(tentSpot.x + Math.sin(angle) * reach, tentSpot.z + Math.cos(angle) * reach)).toBeCloseTo(ground, 2)
      const logs = camp.radius + camp.seat.behind + camp.seat.length / 2
      expect(getTerrainHeight(camp.center.x + Math.sin(angle) * logs, camp.center.z + Math.cos(angle) * logs)).toBeCloseTo(ground, 2)
    }
  })

  it('slopes gently down to the water', () => {
    const toLake = Math.atan2(landscape.lake.x - camp.center.x, landscape.lake.z - camp.center.z)
    for (let distance = 0; distance < 10; distance += 0.5) {
      const at = (d) => getTerrainHeight(camp.center.x + Math.sin(toLake) * d, camp.center.z + Math.cos(toLake) * d)
      expect(Math.abs(at(distance + 0.5) - at(distance))).toBeLessThan(0.25)
    }
  })

  it('leaves the walking routes open', () => {
    for (const path of trails) {
      path.forEach((from, i) => {
        const to = path[(i + 1) % path.length]
        for (let step = 0; step <= 40; step++) {
          const x = from.x + ((to.x - from.x) * step) / 40
          const z = from.z + ((to.z - from.z) * step) / 40
          for (const thing of campObstacles) expect(Math.hypot(x - thing.x, z - thing.z)).toBeGreaterThan(thing.radius + 0.5)
        }
      })
    }
  })
})

describe('dog', () => {
  function walkTheDog(command, seconds, state) {
    const { jogger, dog, character } = state
    const gaps = []
    for (let frame = 0; frame < seconds / dt; frame++) {
      stepWalker(jogger, character, dt, orderFor(command, 'jogger'))
      personPositions.jogger = { x: jogger.x, z: jogger.z }
      stepDog(dog, jogger, dt, dogOrder(command))
      expect(isBlocked(dog.x, dog.z)).toBe(false)
      gaps.push(Math.hypot(dog.x - jogger.x, dog.z - jogger.z))
    }
    return gaps.sort((a, b) => a - b)
  }

  const setOut = () => ({
    jogger: createWalker(joggerPath[0]),
    dog: createWalker({ x: joggerPath[0].x + 1.5, z: joggerPath[0].z - 1.5 }),
    character: { id: 'jogger', speed: cast.characters.find((c) => c.id === 'jogger').speed, path: joggerPath },
  })

  it('keeps up with the jogger', () => {
    const gaps = walkTheDog(null, 300, setOut())
    expect(gaps[Math.floor(gaps.length * 0.95)]).toBeLessThan(5)
  })

  // The camp can be called while the pair are anywhere on their round.
  for (const after of [0, 11, 23, 37, 52, 68, 85, 104]) {
    it(`rests in its own spot beside the jogger when called after ${after} s`, () => {
      const state = setOut()
      walkTheDog(null, after, state)
      walkTheDog('camp', 60, state)
      const spot = dogOrder('camp')
      expect(state.dog.arrived).toBe(true)
      expect(Math.hypot(state.dog.x - spot.x, state.dog.z - spot.z)).toBeLessThanOrEqual(animals.dog.follow.stopAt)
      expect(Math.hypot(state.dog.x - state.jogger.x, state.dog.z - state.jogger.z)).toBeLessThan(3)
    })
  }
})

describe('rabbits', () => {
  it('never end up in a tree, the tent or the water', () => {
    const rabbits = createRabbits()
    expect(rabbits).toHaveLength(animals.rabbits.count)
    for (let frame = 0; frame < 120 / dt; frame++) {
      for (const rabbit of rabbits) {
        stepRabbit(rabbit, [], dt)
        if (!rabbit.jump) expect(isBlocked(rabbit.x, rabbit.z)).toBe(false)
      }
    }
  })

  it('bolt away from anyone who comes close', () => {
    const [rabbit] = createRabbits()
    const visitor = { x: rabbit.x + 1, z: rabbit.z }
    const before = Math.hypot(rabbit.x - visitor.x, rabbit.z - visitor.z)
    for (let frame = 0; frame < 2 / dt; frame++) stepRabbit(rabbit, [visitor], dt)
    expect(Math.hypot(rabbit.x - visitor.x, rabbit.z - visitor.z)).toBeGreaterThan(before + 1.5)
  })
})

describe('meetings', () => {
  const close = { explorer: { x: 0, z: 0 }, hiker: { x: 2, z: 0 }, scout: { x: 30, z: 0 } }

  it('start a conversation between two who are close, then let them go', () => {
    const encounters = createEncounters()
    const lines = encounters.update(0, close, true)
    expect(lines.map((line) => line.id)).toEqual(['explorer', 'hiker'])
    expect(encounters.partnerOf('explorer')).toBe('hiker')
    expect(encounters.partnerOf('scout')).toBe(null)
    encounters.update(speech.meet.seconds + 0.1, close, true)
    expect(encounters.partnerOf('explorer')).toBe(null)
    expect(encounters.update(speech.meet.seconds + 1, close, true)).toEqual([])
  })

  it('stop at once when an order is given', () => {
    const encounters = createEncounters()
    encounters.update(0, close, true)
    encounters.update(1, close, false)
    expect(encounters.partnerOf('explorer')).toBe(null)
  })
})

describe('voices', () => {
  const voice = (name, localService = true, lang = 'en-US') => ({ name, localService, lang })
  const mac = ['Albert', 'Bad News', 'Bahh', 'Bells', 'Boing', 'Daniel', 'Samantha (English (US))'].map((name) => voice(name))

  it('gives every character a speaking voice, never a joke one', () => {
    for (const { id } of cast.characters) {
      expect(chooseVoice(mac, speech.voices[id].names, audio.voices).name).toMatch(/Daniel|Samantha/)
    }
  })

  it('stays quiet rather than use a joke voice or send text away', () => {
    const poor = [voice('Bahh'), voice('Daniel', false), voice('Satu', true, 'fi-FI')]
    expect(chooseVoice(poor, ['Daniel'], audio.voices)).toBe(null)
  })
})

describe('lines', () => {
  it('exist for everyone and every occasion', () => {
    for (const { id } of cast.characters) {
      for (const event of ['line', 'camp', 'meet', 'reply', 'chat', 'click']) {
        expect(pickLine(id, event, 0.99), `${id} ${event}`).toBeTruthy()
        expect(speech.voices[id]).toBeDefined()
      }
    }
    expect(pickLine('dog', 'click', 0)).toBe('Woof!')
  })
})
