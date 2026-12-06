// The camera's movements before the visitor takes over.
import * as THREE from 'three'
import intro from '../data/intro.json'

const { orbit, flight } = intro
const vector = (point) => new THREE.Vector3(...point)

// A slow, wide sway high above the lake, shown behind the welcome screen. It stays on one side,
// so the flight that follows always begins from about the same place.
export function orbitView(time) {
  const sway = Math.sin((time / orbit.periodSeconds) * Math.PI * 2) * orbit.swayDegrees
  const angle = ((orbit.baseDegrees + sway) * Math.PI) / 180
  const [x, y, z] = orbit.center
  return {
    eye: new THREE.Vector3(x + Math.sin(angle) * orbit.radius, y + orbit.height, z + Math.cos(angle) * orbit.radius),
    look: vector(orbit.center),
  }
}

// How far along the path to be after this long: a gentle start, an even pace, a gentle stop.
export function progressAt(time) {
  const { seconds, easeIn, easeOut } = flight
  const cruise = 1 / (seconds - (easeIn + easeOut) / 2)
  if (time <= 0) return 0
  if (time < easeIn) return (0.5 * cruise * time * time) / easeIn
  if (time < seconds - easeOut) return cruise * (easeIn / 2 + (time - easeIn))
  if (time < seconds) return 1 - (0.5 * cruise * (seconds - time) ** 2) / easeOut
  return 1
}

// A glide that begins wherever the camera happens to be and ends at the everyday view.
export function createFlight(fromEye, fromLook) {
  const eyes = new THREE.CatmullRomCurve3([fromEye.clone(), ...flight.eye.map(vector)], false, 'centripetal')
  const looks = new THREE.CatmullRomCurve3([fromLook.clone(), ...flight.look.map(vector)], false, 'centripetal')

  return (time) => {
    const u = progressAt(time)
    return { eye: eyes.getPointAt(u), look: looks.getPointAt(u), done: time >= flight.seconds }
  }
}
