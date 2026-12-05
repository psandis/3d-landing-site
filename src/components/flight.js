// The camera's movements before the visitor takes over.
import * as THREE from 'three'
import intro from '../data/intro.json'

const { orbit, flight } = intro
const vector = (point) => new THREE.Vector3(...point)

// A slow circle high above the lake, shown behind the welcome screen.
export function orbitView(time) {
  const angle = ((orbit.startDegrees + time * orbit.degreesPerSecond) * Math.PI) / 180
  const [x, y, z] = orbit.center
  return {
    eye: new THREE.Vector3(x + Math.sin(angle) * orbit.radius, y + orbit.height, z + Math.cos(angle) * orbit.radius),
    look: vector(orbit.center),
  }
}

// A swoop that begins wherever the camera happens to be and ends at the everyday view.
export function createFlight(fromEye, fromLook) {
  const eyes = new THREE.CatmullRomCurve3([fromEye.clone(), ...flight.eye.map(vector)], false, 'centripetal')
  const looks = new THREE.CatmullRomCurve3([fromLook.clone(), ...flight.look.map(vector)], false, 'centripetal')

  return (time) => {
    const t = Math.max(0, Math.min(1, time / flight.seconds))
    const eased = t * t * (3 - 2 * t) * 0.6 + t * 0.4
    return { eye: eyes.getPoint(eased), look: looks.getPoint(eased), done: t >= 1 }
  }
}
