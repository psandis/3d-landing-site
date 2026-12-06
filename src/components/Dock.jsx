import { useState } from 'react'
import { useCharacter } from './CharacterContext'
import TimePanel from './TimePanel'
import dock from '../data/dock.json'
import './Dock.css'

function DockButton({ icon, label, active, disabled, onClick }) {
  return (
    <button className={`dock-btn ${active ? 'active' : ''}`} onClick={onClick} aria-pressed={active} disabled={disabled}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={icon} fillRule="evenodd" />
      </svg>
      <span>{label}</span>
    </button>
  )
}

// Everything the visitor can do, in one place at the bottom.
export default function Dock({ trackerOpen, onTracker }) {
  const { command, evening, callTo, carryOn, soundOn, toggleSound, leave } = useCharacter()
  const [timeOpen, setTimeOpen] = useState(false)
  const { buttons } = dock

  return (
    <>
      {timeOpen && <TimePanel />}
      <nav className="dock">
        <div className="dock-group">
          {evening ? (
            // After dark everyone is at the fire, so nobody can be called elsewhere.
            <DockButton {...buttons.evening} active disabled />
          ) : (
            ['line', 'camp'].map((place) => {
              const here = command === place
              return (
                <DockButton key={place} {...(here ? buttons.resume : buttons[place])} active={here} onClick={() => (here ? carryOn() : callTo(place))} />
              )
            })
          )}
        </div>
        <div className="dock-group">
          <DockButton {...buttons.time} active={timeOpen} onClick={() => setTimeOpen(!timeOpen)} />
          <DockButton {...buttons.tracker} active={trackerOpen} onClick={onTracker} />
          <DockButton {...(soundOn ? buttons.soundOn : buttons.soundOff)} active={soundOn} onClick={toggleSound} />
          <DockButton {...buttons.exit} onClick={leave} />
        </div>
      </nav>
    </>
  )
}
