import { pickQuality } from './scatter'

export const isSmallDevice = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches

export const quality = pickQuality(isSmallDevice)
