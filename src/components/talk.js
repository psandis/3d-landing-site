// What is being said right now. Bubbles read it, and the voice speaks it when sound is on.
import speech from '../data/speech.json'
import { audio } from './audio'

export function pickLine(id, event, chance = Math.random()) {
  const options = speech.lines[id]?.[event]
  return options ? options[Math.floor(chance * options.length) % options.length] : null
}

const current = {}
const timers = {}
const listeners = new Set()
const tell = () => listeners.forEach((listener) => listener())

export const talk = {
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  textOf: (id) => current[id] ?? null,
  busy: () => Object.keys(current).length > 0,
  say(id, event, delay = 0) {
    clearTimeout(timers[id])
    timers[id] = setTimeout(() => {
      const text = pickLine(id, event)
      if (!text) return
      current[id] = text
      if (id === 'dog') audio.bark()
      else audio.speak(text, speech.voices[id])
      tell()
      timers[id] = setTimeout(() => {
        delete current[id]
        tell()
      }, speech.bubbleSeconds * 1000)
    }, delay * 1000)
  },
  hush() {
    for (const id of Object.keys(timers)) clearTimeout(timers[id])
    for (const id of Object.keys(current)) delete current[id]
    tell()
  },
}
