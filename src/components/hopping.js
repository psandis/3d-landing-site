// Rabbits sit, hop about, and bolt when anyone comes close.
import animals from '../data/animals.json'
import { seededRandom } from './noise'
import { isBlocked } from './navigation'

const { count, range, fear, hop, rest, seed } = animals.rabbits

function freeSpot(rand) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const angle = rand() * Math.PI * 2
    const distance = Math.sqrt(rand()) * range
    const spot = { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance }
    if (!isBlocked(spot.x, spot.z)) return spot
  }
  return { x: 0, z: 0 }
}

export function createRabbits() {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, () => ({
    ...freeSpot(rand),
    heading: rand() * Math.PI * 2,
    wait: rand() * rest.max,
    jump: null,
    lift: 0,
    fleeing: false,
    rand: seededRandom(Math.floor(rand() * 100000) + 1),
  }))
}

function nearest(rabbit, threats) {
  let found = null
  for (const threat of threats) {
    const distance = Math.hypot(threat.x - rabbit.x, threat.z - rabbit.z)
    if (distance < fear && (!found || distance < found.distance)) found = { ...threat, distance }
  }
  return found
}

function leap(rabbit, threat) {
  const toHome = Math.atan2(-rabbit.x, -rabbit.z)
  const outside = Math.hypot(rabbit.x, rabbit.z) > range
  let wanted = rabbit.heading + (rabbit.rand() - 0.5) * 2
  if (outside) wanted = toHome
  if (threat) wanted = Math.atan2(rabbit.x - threat.x, rabbit.z - threat.z)
  const length = threat ? hop.flight : hop.length * (0.6 + rabbit.rand() * 0.7)

  for (const turn of [0, 0.7, -0.7, 1.5, -1.5, 2.4, -2.4, Math.PI]) {
    const heading = wanted + turn
    const to = { x: rabbit.x + Math.sin(heading) * length, z: rabbit.z + Math.cos(heading) * length }
    const middle = { x: (rabbit.x + to.x) / 2, z: (rabbit.z + to.z) / 2 }
    if (isBlocked(to.x, to.z) || isBlocked(middle.x, middle.z)) continue
    rabbit.heading = heading
    rabbit.jump = { from: { x: rabbit.x, z: rabbit.z }, to, done: 0 }
    return
  }
}

// asleep keeps a rabbit still unless something comes close.
export function stepRabbit(rabbit, threats, dt, asleep = false) {
  const threat = nearest(rabbit, threats)
  rabbit.fleeing = Boolean(threat)

  if (rabbit.jump) {
    const jump = rabbit.jump
    jump.done = Math.min(1, jump.done + dt / hop.seconds)
    rabbit.x = jump.from.x + (jump.to.x - jump.from.x) * jump.done
    rabbit.z = jump.from.z + (jump.to.z - jump.from.z) * jump.done
    rabbit.lift = Math.sin(jump.done * Math.PI) * hop.height
    if (jump.done === 1) {
      rabbit.jump = null
      rabbit.wait = rest.min + rabbit.rand() ** 2 * (rest.max - rest.min)
    }
    return
  }

  if (asleep && !threat) return
  rabbit.wait -= dt
  if (threat || rabbit.wait <= 0) leap(rabbit, threat)
}
