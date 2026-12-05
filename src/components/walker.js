import { getAvoidanceForce, isBlocked, clampBounds } from './navigation'
import walking from '../data/walking.json'

export function createWalker(start) {
  return { x: start.x, z: start.z, heading: 0, speed: 0, waypoint: 0, stuckFor: 0, arrived: false }
}

export function turnToward(current, target, maxStep) {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current))
  return current + Math.max(-maxStep, Math.min(maxStep, difference))
}

// Speed changes gradually, both setting off and slowing down.
export function paceToward(walker, target, dt) {
  const change = target - walker.speed
  walker.speed += Math.max(-walking.deceleration * dt, Math.min(walking.acceleration * dt, change))
}

// Walks along a curve toward the wanted direction, or the nearest free one around an obstacle.
export function advance(walker, wanted, distance, dt) {
  const course = turnToward(walker.heading, wanted, walking.turnRate * dt)
  for (const degrees of walking.detourDegrees) {
    const angle = course + (degrees * Math.PI) / 180
    const x = walker.x + Math.sin(angle) * distance
    const z = walker.z + Math.cos(angle) * distance
    if (!isBlocked(x, z)) {
      walker.x = x
      walker.z = z
      clampBounds(walker)
      walker.heading = turnToward(walker.heading, angle, walking.turnRate * dt)
      return
    }
  }
  walker.speed = 0
  walker.heading = course
}

function steer(walker, id, target, avoidanceWeight) {
  const toX = target.x - walker.x
  const toZ = target.z - walker.z
  const distance = Math.hypot(toX, toZ) || 1
  const avoidance = getAvoidanceForce(walker.x, walker.z, id)
  return Math.atan2(toX / distance + avoidance.x * avoidanceWeight, toZ / distance + avoidance.z * avoidanceWeight)
}

function roam(walker, { id, path, speed }, dt) {
  walker.arrived = false
  const target = path[walker.waypoint]
  if (Math.hypot(target.x - walker.x, target.z - walker.z) < walking.waypointReach) {
    walker.waypoint = (walker.waypoint + 1) % path.length
  }

  const before = { x: walker.x, z: walker.z }
  paceToward(walker, speed, dt)
  advance(walker, steer(walker, id, path[walker.waypoint], 1), walker.speed * dt, dt)
  const travelled = Math.hypot(walker.x - before.x, walker.z - before.z)

  walker.stuckFor = travelled / dt < walking.stuckSpeed ? walker.stuckFor + dt : 0
  if (walker.stuckFor > walking.stuckSeconds) {
    walker.stuckFor = 0
    walker.waypoint = (walker.waypoint + 1) % path.length
  }
}

// Slows to a halt and turns toward whoever has been met.
function pause(walker, face, dt) {
  walker.arrived = false
  walker.stuckFor = 0
  paceToward(walker, 0, dt)
  if (walker.speed > 0.05) advance(walker, face, walker.speed * dt, dt)
  else walker.heading = turnToward(walker.heading, face, walking.turnRate * dt)
}

function assemble(walker, { id, speed }, dt, order) {
  const { slot, heading, formation } = order
  const remaining = Math.hypot(slot.x - walker.x, slot.z - walker.z)
  // A spot left over from an earlier order does not count.
  if (walker.arrived && remaining > formation.arriveDistance * 2) walker.arrived = false
  if (remaining <= formation.arriveDistance) walker.arrived = true

  if (walker.arrived) {
    paceToward(walker, 0, dt)
    walker.heading = turnToward(walker.heading, heading, walking.turnRate * dt)
    return
  }

  // Never faster than what can still be braked off before the spot.
  const brakable = Math.sqrt(2 * walking.deceleration * 0.6 * remaining)
  paceToward(walker, Math.min(speed * formation.hurry, brakable + walking.creep), dt)

  const near = remaining < formation.approachDistance
  const wanted = steer(walker, id, slot, near ? formation.approachAvoidance : 1)
  const off = Math.abs(Math.atan2(Math.sin(wanted - walker.heading), Math.cos(wanted - walker.heading)))
  // Close to the spot, turn on it first rather than circle round it.
  if (near && off > Math.PI / 3) walker.speed = Math.min(walker.speed, walking.creep)
  advance(walker, wanted, Math.min(walker.speed * dt, remaining), dt)
}

// order is null while roaming, { face } during a chat, otherwise a spot to go to.
export function stepWalker(walker, character, dt, order = null) {
  if (dt <= 0) return
  if (!order) roam(walker, character, dt)
  else if (order.face !== undefined) pause(walker, order.face, dt)
  else assemble(walker, character, dt, order)
}
