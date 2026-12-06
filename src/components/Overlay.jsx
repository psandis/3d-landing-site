import { useState } from 'react'
import TrackerHUD from './TrackerHUD'
import Dock from './Dock'
import Clock from './Clock'
import { Welcome, Flight } from './Welcome'
import { useCharacter } from './CharacterContext'
import { isSmallDevice } from './quality'
import dock from '../data/dock.json'
import './Overlay.css'

export default function Overlay() {
  // On a small screen the panel would cover the world, so it starts closed there.
  const [trackerOpen, setTrackerOpen] = useState(!isSmallDevice)
  const { stage } = useCharacter()

  if (stage === 'welcome') return <Welcome />
  if (stage === 'flight') return <Flight />

  return (
    <>
      <header className="topbar">
        <span className="topbar-logo">{dock.logo}</span>
        <Clock />
        <span className="topbar-status">
          <span className="topbar-dot live" />
          <span className="topbar-live">{dock.live}</span>
        </span>
      </header>

      {trackerOpen && <TrackerHUD onClose={() => setTrackerOpen(false)} />}

      <Dock trackerOpen={trackerOpen} onTracker={() => setTrackerOpen(!trackerOpen)} />
    </>
  )
}
