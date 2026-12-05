import { pickQuality } from './scatter'

export const quality = pickQuality(window.matchMedia('(max-width: 768px), (pointer: coarse)').matches)
