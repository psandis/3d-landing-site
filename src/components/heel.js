// The dog trots at its owner's heel, hurrying when left behind, and has a spot of its own at rest.
import { advance, paceToward, turnToward } from './walker'
import walking from '../data/walking.json'
import animals from '../data/animals.json'

const { follow } = animals.dog

export function heel(leader) {
  const forward = { x: Math.sin(leader.heading), z: Math.cos(leader.heading) }
  return {
    x: leader.x - forward.x * follow.behind + forward.z * follow.beside,
    z: leader.z - forward.z * follow.behind - forward.x * follow.beside,
  }
}

// spot is a place to go and lie by, given while the owner has been called somewhere to stay.
export function stepDog(dog, leader, dt, spot = null) {
  if (dt <= 0) return
  const target = spot ?? heel(leader)
  const away = Math.hypot(target.x - dog.x, target.z - dog.z)
  // The heel may be behind a tree, so being close to a standing owner is good enough.
  const byOwner = !spot && leader.speed < 0.1 && Math.hypot(leader.x - dog.x, leader.z - dog.z) < follow.behind + 0.6
  const settled = away <= follow.stopAt || byOwner

  const pace = away * follow.eagerness + (spot ? walking.creep : leader.speed * 0.5)
  paceToward(dog, settled ? 0 : Math.min(follow.maxSpeed, pace), dt)

  const look = settled ? spot?.look ?? leader : target
  const wanted = Math.atan2(look.x - dog.x, look.z - dog.z)
  if (dog.speed > 0.05) advance(dog, wanted, dog.speed * dt, dt)
  else dog.heading = turnToward(dog.heading, wanted, walking.turnRate * dt)
  dog.arrived = settled && dog.speed < 0.05
}
