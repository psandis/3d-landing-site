export function formationHeading(formation) {
  return (formation.headingDegrees * Math.PI) / 180
}

// Places the characters side by side, all facing the formation heading.
export function lineSlots(formation) {
  const heading = formationHeading(formation)
  const sideX = Math.cos(heading)
  const sideZ = -Math.sin(heading)
  const middle = (formation.order.length - 1) / 2

  return Object.fromEntries(
    formation.order.map((id, index) => {
      const offset = (index - middle) * formation.spacing
      return [id, { x: formation.center.x + sideX * offset, z: formation.center.z + sideZ * offset }]
    })
  )
}

// How far the camera must stand for the whole line to fit on a screen of this shape.
export function cameraDistance(formation, fovDegrees, aspect) {
  const halfWidth = ((formation.order.length - 1) / 2) * formation.spacing + formation.camera.margin
  const needed = halfWidth / (Math.tan((fovDegrees * Math.PI) / 360) * aspect)
  return Math.max(formation.camera.distance, needed)
}
