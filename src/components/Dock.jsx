import { useCharacter } from './CharacterContext'
import dock from '../data/dock.json'
import './Dock.css'

function DockButton({ icon, label, active, onClick }) {
  return (
    <button className={`dock-btn ${active ? 'active' : ''}`} onClick={onClick} aria-pressed={active}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={icon} fillRule="evenodd" />
      </svg>
      <span>{label}</span>
    </button>
  )
}

// Everything the visitor can do, in one place at the bottom.
export default function Dock({ trackerOpen, onTracker }) {
  const { command, callTo, carryOn, soundOn, toggleSound, leave } = useCharacter()
  const { buttons } = dock

  return (
    <nav className="dock">
      <div className="dock-group">
        {['line', 'camp'].map((place) => {
          const here = command === place
          return (
            <DockButton key={place} {...(here ? buttons.resume : buttons[place])} active={here} onClick={() => (here ? carryOn() : callTo(place))} />
          )
        })}
      </div>
      <div className="dock-group">
        <DockButton {...buttons.tracker} active={trackerOpen} onClick={onTracker} />
        <DockButton {...(soundOn ? buttons.soundOn : buttons.soundOff)} active={soundOn} onClick={toggleSound} />
        <DockButton {...buttons.exit} onClick={leave} />
      </div>
    </nav>
  )
}
