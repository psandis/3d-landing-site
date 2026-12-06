// What the sky and the light are like at a given hour. Pure, so it can be tested.
import * as THREE from 'three'
import time from '../data/time.json'
import camp from '../data/camp.json'

const AXIS = new THREE.Vector3(0, 1, 0)

const COLORS = ['zenith', 'horizon', 'sunColor', 'cloud', 'hemiSky', 'hemiGround']
const NUMBERS = ['sun', 'moon', 'ambient', 'hemi', 'stars', 'dark']

const keys = time.keys.map((key) => ({
  ...key,
  ...Object.fromEntries(COLORS.map((name) => [name, new THREE.Color(key[name])])),
}))

const smooth = (t) => t * t * (3 - 2 * t)
const wrap = (hour) => ((hour % 24) + 24) % 24

function between(hour) {
  const h = wrap(hour)
  let i = keys.findIndex((key) => key.hour > h) - 1
  if (i < 0) i = keys.length - 2
  const from = keys[i]
  const to = keys[i + 1]
  return { from, to, t: smooth((h - from.hour) / (to.hour - from.hour)) }
}

export function lightingAt(hour) {
  const { from, to, t } = between(hour)
  const light = {}
  for (const name of NUMBERS) light[name] = from[name] + (to[name] - from[name]) * t
  for (const name of COLORS) light[name] = from[name].clone().lerp(to[name], t)
  return light
}

export function darknessAt(hour) {
  const { from, to, t } = between(hour)
  return from.dark + (to.dark - from.dark) * t
}

function rawSun(hour) {
  const { rise, set } = time.sun
  const h = wrap(hour)
  const dayLength = set - rise
  const angle = h >= rise && h <= set
    ? (Math.PI * (h - rise)) / dayLength
    : Math.PI + (Math.PI * (((h - set) % 24) + 24) % 24) / (24 - dayLength)
  return new THREE.Vector3(Math.cos(angle), Math.sin(angle), time.tilt).normalize()
}

// The whole path is turned so that at midnight the moon stands right over what the camp camera looks at.
const midnightMoon = rawSun(0).negate()
const lookAtCamp = (camp.headingDegrees * Math.PI) / 180 + Math.PI
const turn = Math.atan2(Math.sin(lookAtCamp), Math.cos(lookAtCamp)) - Math.atan2(midnightMoon.x, midnightMoon.z)

// The sun rises in the east, is highest at midday and sets in the west; the night arc is the shorter way round.
export function sunDirection(hour) {
  return rawSun(hour).applyAxisAngle(AXIS, turn)
}

// The moon keeps to the side of the sky opposite the sun, but low, so that it stays in view.
export function moonDirection(hour) {
  const sun = sunDirection(hour)
  return new THREE.Vector3(-sun.x, -sun.y * time.moon.flatten, -sun.z).normalize()
}

export function isEvening(hour) {
  const h = wrap(hour)
  return h >= time.evening.from || h < time.evening.to
}

export function formatClock(hour) {
  const minutes = Math.floor(wrap(hour) * 60)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

export function phaseOf(hour) {
  const h = wrap(hour)
  return [...time.phases].reverse().find((phase) => h >= phase.from)?.name ?? time.phases.at(-1).name
}
