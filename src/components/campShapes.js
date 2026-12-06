import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { tint } from './plantShapes'

const rod = (radius, length, color) => tint(new THREE.CylinderGeometry(radius, radius, length, 9).rotateZ(Math.PI / 2), color, 0.25)

// A log lying on its side, with pale cut ends.
export function createLog(length, radius) {
  const ends = [-1, 1].map((side) => rod(radius * 0.86, 0.02, '#c9a06a').translate((side * length) / 2, 0, 0))
  return mergeGeometries([rod(radius, length, '#6b4a30'), ...ends])
}

export function createHearth(radius) {
  const stones = Array.from({ length: 11 }, (_, i) => {
    const angle = (i / 11) * Math.PI * 2
    return tint(new THREE.IcosahedronGeometry(0.13 + (i % 3) * 0.025, 0).scale(1, 0.7, 1), '#8b877f', 0.35)
      .translate(Math.sin(angle) * radius, 0.06, Math.cos(angle) * radius)
  })
  // Sticks leaning in like a tipi: the tops meet over the middle, the feet rest on the ground outside.
  const wood = Array.from({ length: 5 }, (_, i) =>
    rod(0.065, 0.75, '#3f2a1c').rotateZ(-0.55).translate(0.2, 0.2, 0).rotateY((i / 5) * Math.PI * 2)
  )
  return mergeGeometries([...stones, ...wood])
}

// A round bed for the dog: a woven rim round a soft blue cushion.
export function createDogBed() {
  const rim = tint(new THREE.TorusGeometry(0.62, 0.11, 8, 22).rotateX(Math.PI / 2).translate(0, 0.11, 0), '#a97b50', 0.3)
  const base = tint(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 22).translate(0, 0.04, 0), '#7a5638', 0.2)
  const cushion = tint(new THREE.CylinderGeometry(0.5, 0.52, 0.11, 22).translate(0, 0.1, 0), '#3f5f95', 0.15)
  return mergeGeometries([rim, base, cushion])
}

// A ridge tent: two sloping sides, a closed back and an open flap.
export function createTent(color) {
  const width = 1.15
  const height = 1.55
  const length = 1.1
  const front = [[-width, 0, length], [width, 0, length], [0, height, length]]
  const back = [[-width, 0, -length], [width, 0, -length], [0, height, -length]]
  const triangles = (points) => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3))
    geometry.computeVertexNormals()
    return geometry
  }
  const sides = triangles([
    front[0], front[2], back[2], front[0], back[2], back[0],
    front[1], back[1], back[2], front[1], back[2], front[2],
  ])
  const ends = triangles([
    back[0], back[2], back[1],
    front[0], [-width * 0.3, 0, length], front[2],
    front[1], front[2], [width * 0.3, 0, length],
  ])
  const inside = triangles([[-width * 0.9, 0.01, -length * 0.5], [width * 0.9, 0.01, -length * 0.5], [0, height * 0.9, -length * 0.5]])
  const pole = tint(new THREE.CylinderGeometry(0.025, 0.025, length * 2.3, 6).rotateX(Math.PI / 2).translate(0, height + 0.02, 0), '#4a3424', 0.1)
  return mergeGeometries([tint(sides, color, 0.3), tint(ends, color, 0.5), tint(inside, '#2a1a10', 0.1), pole])
}
