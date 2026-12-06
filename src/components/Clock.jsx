import { useSyncExternalStore } from 'react'
import { timeStore } from './timeStore'
import { formatClock, phaseOf, darknessAt } from './timeOfDay'
import './Clock.css'

// The time of day, in the middle of the top line.
export default function Clock() {
  useSyncExternalStore(timeStore.subscribe, timeStore.version)
  const hour = timeStore.hour
  const night = darknessAt(hour) > 0.5

  return (
    <span className="clock" aria-label="Time of day">
      <span className="clock-icon">{night ? '☾' : '☀'}</span>
      <span className="clock-time">{formatClock(hour)}</span>
      <span className="clock-phase">{phaseOf(hour)}</span>
    </span>
  )
}
