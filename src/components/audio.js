// All sound is made in the browser: no files, and silent until the visitor turns it on.
import settings from '../data/audio.json'
import { chooseVoice } from './voices'
import { timeStore } from './timeStore'
import { darknessAt } from './timeOfDay'

let context = null
let nodes = null
let birdTimer = null

function noise(seconds, shape) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = shape(i, data)
  return buffer
}

function loop(buffer, type, frequency, volume) {
  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const filter = context.createBiquadFilter()
  filter.type = type
  filter.frequency.value = frequency
  const gain = context.createGain()
  gain.gain.value = volume
  source.connect(filter).connect(gain).connect(nodes.master)
  source.start()
  return { gain, filter }
}

function tone(from, to, start, length, volume, type = 'sine') {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(from, start)
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + length * 0.2)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  oscillator.connect(gain).connect(nodes.master)
  oscillator.start(start)
  oscillator.stop(start + length + 0.05)
}

function sing() {
  const { birds } = settings
  // The birds are quiet after dark.
  if (darknessAt(timeStore.hour) > 0.5) {
    birdTimer = setTimeout(sing, birds.max * 1000)
    return
  }
  const note = birds.notes[Math.floor(Math.random() * birds.notes.length)]
  const chirps = 2 + Math.floor(Math.random() * 4)
  for (let i = 0; i < chirps; i++) {
    const start = context.currentTime + i * (0.11 + Math.random() * 0.05)
    tone(note * (0.95 + Math.random() * 0.2), note * (1.15 + Math.random() * 0.3), start, 0.08, birds.strength)
  }
  birdTimer = setTimeout(sing, (birds.min + Math.random() * (birds.max - birds.min)) * 1000)
}

function start() {
  context = new AudioContext()
  nodes = { master: context.createGain() }
  nodes.master.gain.value = settings.master
  nodes.master.connect(context.destination)

  const rumble = noise(4, (i, data) => (i ? data[i - 1] * 0.97 : 0) + (Math.random() - 0.5) * 0.25)
  const hiss = noise(3, () => Math.random() * 2 - 1)
  // Short sharp cracks over a faint glow.
  let spark = 0
  const crackle = noise(5, () => {
    if (Math.random() < 0.0004) spark = 0.4 + Math.random() * 0.6
    spark *= 0.992
    return (Math.random() * 2 - 1) * (spark + settings.fire.hiss)
  })

  loop(rumble, 'lowpass', 400, settings.wind)
  nodes.water = loop(hiss, 'bandpass', 520, 0)
  nodes.fire = loop(crackle, 'highpass', 700, 0)

  const swell = context.createOscillator()
  const depth = context.createGain()
  swell.frequency.value = 0.35
  depth.gain.value = settings.water.swell
  swell.connect(depth).connect(nodes.water.filter.frequency)
  swell.start()
  sing()
}

const near = (distance, { strength, reach }) => strength * Math.max(0, 1 - distance / reach) ** 2

export const audio = {
  get on() {
    return context !== null
  },
  // Browsers only allow sound to start from a click, so this is called from one.
  set(wanted) {
    if (wanted && !context) start()
    if (!wanted && context) {
      clearTimeout(birdTimer)
      context.close()
      context = null
      nodes = null
      window.speechSynthesis?.cancel()
    }
  },
  listen(toWater, toFire) {
    if (!context) return
    nodes.water.gain.gain.setTargetAtTime(near(toWater, settings.water), context.currentTime, 0.3)
    nodes.fire.gain.gain.setTargetAtTime(near(toFire, settings.fire), context.currentTime, 0.3)
  },
  bark() {
    if (!context) return
    for (const delay of [0, 0.22]) tone(520, 180, context.currentTime + delay, 0.14, settings.bark, 'sawtooth')
  },
  speak(text, voice) {
    const synth = window.speechSynthesis
    if (!context || !synth || synth.pending) return
    const chosen = chooseVoice(synth.getVoices(), voice.names, settings.voices)
    if (!chosen) return
    const line = new SpeechSynthesisUtterance(text)
    line.voice = chosen
    line.pitch = voice.pitch
    line.rate = voice.rate
    line.volume = settings.speech
    synth.speak(line)
  },
}
