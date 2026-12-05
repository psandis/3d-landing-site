// The places people can be called to.
import formation from '../data/formation.json'
import camp from '../data/camp.json'
import { lineSlots, formationHeading } from './formation'
import { campSeats, campHeading, dogSpot } from './campLayout'

const slots = lineSlots(formation)
const seats = campSeats()
const lineHeading = formationHeading(formation)

export const places = {
  line: {
    settings: formation,
    heading: lineHeading,
    spot: (id) => ({ slot: slots[id], heading: lineHeading }),
  },
  camp: {
    settings: camp,
    heading: campHeading,
    spot: (id) => ({ slot: seats[id], heading: seats[id].heading }),
  },
}

// Where the dog rests, looking into the fire; null means it stays at heel.
export function dogOrder(command) {
  return command === 'camp' ? { x: dogSpot.x, z: dogSpot.z, look: camp.center } : null
}

// What a character is told to do, or null when nobody has asked for anything.
export function orderFor(command, id) {
  const place = places[command]
  return place ? { ...place.spot(id), formation: place.settings } : null
}
