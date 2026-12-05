// Where everything in the camp stands. Angles are counted from the side the camera is on.
import camp from '../data/camp.json'

export const campHeading = (camp.headingDegrees * Math.PI) / 180

export function campPoint(degrees, distance) {
  const angle = campHeading + (degrees * Math.PI) / 180
  return { x: camp.center.x + Math.sin(angle) * distance, z: camp.center.z + Math.cos(angle) * distance, angle }
}

// Each seat, with the direction the sitter looks: into the fire.
export function campSeats() {
  return Object.fromEntries(
    Object.entries(camp.seats).map(([id, degrees]) => {
      const { x, z, angle } = campPoint(degrees, camp.radius)
      return [id, { x, z, heading: angle + Math.PI }]
    })
  )
}

export const dogSpot = campPoint(camp.dogSpot.angle, camp.dogSpot.distance)

export const tentSpot = campPoint(camp.tent.angle, camp.tent.distance)

// Solid things nobody walks through.
export const campObstacles = [
  { x: camp.center.x, z: camp.center.z, radius: camp.fire.radius },
  { x: tentSpot.x, z: tentSpot.z, radius: camp.tent.radius },
]

export function campDistance(x, z) {
  return Math.hypot(x - camp.center.x, z - camp.center.z)
}
