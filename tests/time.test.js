import { describe, expect, it, beforeEach } from 'vitest'
import time from '../src/data/time.json'
import camp from '../src/data/camp.json'
import { lightingAt, darknessAt, sunDirection, moonDirection, isEvening, formatClock, phaseOf } from '../src/components/timeOfDay'
import { timeStore } from '../src/components/timeStore'
import { orderFor } from '../src/components/places'
import { flowerPatches, scatter } from '../src/components/scatter'
import { isInWater } from '../src/components/terrainHeight'

beforeEach(() => timeStore.set(time.startHour))

const apart = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b)

describe('sun and moon', () => {
  it('keep the moon in view of the camp camera for as long as it is up', () => {
    const heading = (camp.headingDegrees * Math.PI) / 180
    const looking = { x: -Math.sin(heading), z: -Math.cos(heading) }
    let seen = 0
    for (let hour = 0; hour < 24; hour += 0.25) {
      const moon = moonDirection(hour)
      const elevation = (Math.asin(moon.y) * 180) / Math.PI
      if (elevation < 3) continue
      seen++
      const across = Math.hypot(moon.x, moon.z)
      const alignment = Math.max(-1, Math.min(1, (moon.x * looking.x + moon.z * looking.z) / across))
      const off = (Math.acos(alignment) * 180) / Math.PI
      expect(off, `moon at ${hour}`).toBeLessThan(30)
      // The camp camera looks slightly down, so the top of its view is about 16 degrees up, and the
      // clock covers the top edge; the hills reach about 8 degrees.
      expect(elevation, `moon at ${hour}`).toBeLessThan(13)
      // Between nine in the evening and three in the morning it stands clear of the hills.
      if (hour >= 21 || hour <= 3) expect(elevation, `moon at ${hour}`).toBeGreaterThan(9)
    }
    expect(seen).toBeGreaterThan(30)
  })

  it('move without a jump at any hour, round the clock and through sunrise and sunset', () => {
    let sun = sunDirection(0)
    let moon = moonDirection(0)
    for (let hour = 0.01; hour <= 24.001; hour += 0.01) {
      const nextSun = sunDirection(hour)
      const nextMoon = moonDirection(hour)
      expect(nextSun.distanceTo(sun), `sun at ${hour.toFixed(2)}`).toBeLessThan(0.05)
      expect(nextMoon.distanceTo(moon), `moon at ${hour.toFixed(2)}`).toBeLessThan(0.05)
      sun = nextSun
      moon = nextMoon
    }
  })

  it('has the sun up by day and down by night, with the moon up only when the sun is down', () => {
    expect(sunDirection((time.sun.rise + time.sun.set) / 2).y).toBeGreaterThan(0.5)
    expect(sunDirection(0).y).toBeLessThan(-0.5)
    expect(sunDirection(time.sun.rise).y).toBeCloseTo(0, 1)
    expect(sunDirection(time.sun.set).y).toBeCloseTo(0, 1)
    for (let hour = 0; hour < 24; hour += 0.5) {
      const sun = sunDirection(hour)
      const moon = moonDirection(hour)
      expect(Math.sign(moon.y)).toBe(-Math.sign(sun.y))
      // The moon sweeps less sideways than the sun, so it is on the opposite side, not exactly opposite.
      expect(moon.clone().setY(0).normalize().dot(sun.clone().setY(0).normalize())).toBeLessThan(-0.9)
    }
  })

  it('rises and sets on opposite sides', () => {
    const flat = (hour) => sunDirection(hour).setY(0).normalize()
    // The path leans toward one side, as it does far from the equator, so it is not exactly opposite.
    expect(flat(time.sun.rise).dot(flat(time.sun.set))).toBeLessThan(0.5)
  })

  it('has the midnight moon in front of the camp camera, high enough to be in view', () => {
    const heading = (camp.headingDegrees * Math.PI) / 180
    const looking = { x: -Math.sin(heading), z: -Math.cos(heading) }
    const moon = moonDirection(0)
    const across = Math.hypot(moon.x, moon.z)
    expect((moon.x * looking.x + moon.z * looking.z) / across).toBeGreaterThan(0.99)
    // The camp camera looks level, and its view reaches about twenty degrees up.
    const elevation = (Math.asin(moon.y) * 180) / Math.PI
    expect(elevation).toBeGreaterThan(10)
    expect(elevation).toBeLessThan(19)
  })
})

describe('light through the day', () => {
  it('is bright at noon and has stars and moonlight at midnight', () => {
    const noon = lightingAt(12)
    const night = lightingAt(0)
    expect(noon.sun).toBeGreaterThan(2)
    expect(noon.stars).toBe(0)
    expect(night.sun).toBe(0)
    expect(night.moon).toBeGreaterThan(0.4)
    expect(night.stars).toBe(1)
    expect(darknessAt(0)).toBe(1)
    expect(darknessAt(12)).toBe(0)
  })

  it('changes smoothly, with no jump at any hour or at midnight', () => {
    let before = lightingAt(0)
    for (let hour = 0.05; hour <= 24.001; hour += 0.05) {
      const now = lightingAt(hour)
      expect(Math.abs(now.sun - before.sun)).toBeLessThan(0.25)
      expect(Math.abs(now.moon - before.moon)).toBeLessThan(0.1)
      expect(Math.abs(now.stars - before.stars)).toBeLessThan(0.1)
      expect(apart(now.horizon, before.horizon)).toBeLessThan(0.2)
      before = now
    }
    expect(apart(lightingAt(23.999).zenith, lightingAt(0).zenith)).toBeLessThan(0.01)
  })

  it('always leaves enough light to see the people by', () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      const light = lightingAt(hour)
      expect(light.ambient + light.hemi * 0.5 + light.moon + light.sun).toBeGreaterThan(0.3)
    }
  })
})

describe('the clock', () => {
  it('reads like a clock', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(14.5)).toBe('14:30')
    expect(formatClock(23.99)).toBe('23:59')
    expect(phaseOf(8)).toBe('Morning')
    expect(phaseOf(13)).toBe('Day')
    expect(phaseOf(19)).toBe('Evening')
    expect(phaseOf(2)).toBe('Night')
  })

  it('runs a whole day in the set time, faster when asked, and stops when paused', () => {
    const start = timeStore.hour
    timeStore.advance(time.dayMinutes * 30)
    expect(timeStore.hour).toBeCloseTo((start + 12) % 24)
    timeStore.set(start)
    timeStore.setSpeed(4)
    timeStore.advance(time.dayMinutes * 15)
    expect(timeStore.hour).toBeCloseTo((start + 24) % 24, 3)
    timeStore.setSpeed(1)
    timeStore.togglePause()
    const held = timeStore.hour
    timeStore.advance(100)
    expect(timeStore.hour).toBe(held)
    timeStore.togglePause()
  })

  it('tells the page when a minute has passed', () => {
    let calls = 0
    const stop = timeStore.subscribe(() => calls++)
    timeStore.advance(0.01)
    expect(calls).toBe(0)
    timeStore.advance((time.dayMinutes * 60) / 24 / 60 + 0.01)
    expect(calls).toBe(1)
    stop()
  })
})

describe('evening', () => {
  it('calls everyone to the fire from dusk until dawn', () => {
    expect(isEvening(12)).toBe(false)
    expect(isEvening(time.evening.from)).toBe(true)
    expect(isEvening(23)).toBe(true)
    expect(isEvening(3)).toBe(true)
    expect(isEvening(time.evening.to)).toBe(false)
    expect(orderFor('camp', 'jogger')).not.toBe(null)
  })

  it('starts when the sun is low, so they gather as it gets dark', () => {
    expect(darknessAt(time.evening.from)).toBeGreaterThan(0.2)
    expect(darknessAt(time.evening.from)).toBeLessThan(0.8)
    expect(sunDirection(time.evening.from).y).toBeLessThan(0.15)
    expect(lightingAt(time.evening.from).sun).toBeGreaterThan(0.1)
  })

  it('leaves the sun shining while it is above the horizon', () => {
    for (let hour = time.sun.rise + 0.5; hour < time.sun.set - 0.5; hour += 0.25) {
      expect(lightingAt(hour).sun, `hour ${hour}`).toBeGreaterThan(0.8)
    }
  })

  it('has a fire strong enough to light the faces after dark', () => {
    expect(camp.fire.lightStrength * (1 + camp.fire.nightBoost)).toBeGreaterThan(40)
  })
})

describe('flowers and grass', () => {
  it('grow in patches clear of the water', () => {
    const patches = flowerPatches(1)
    expect(patches.length).toBeGreaterThan(50)
    for (const patch of patches) expect(isInWater(patch.x, patch.z)).toBe(false)
    expect(flowerPatches(0.4).length).toBeLessThan(patches.length)
    expect(scatter({ count: 5, radius: 20, seed: 6 })).toHaveLength(5)
  })
})
