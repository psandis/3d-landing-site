import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { useCharacter } from './CharacterContext'
import intro from '../data/intro.json'
import './Welcome.css'

const { words, captions, patienceSeconds } = intro

// The world turns behind this while the models arrive.
export function Welcome() {
  const { startIntro } = useCharacter()
  const { progress, active } = useProgress()
  const [waited, setWaited] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), patienceSeconds * 1000)
    return () => clearTimeout(timer)
  }, [])

  // The door opens even if a model never arrives.
  const ready = waited || (!active && progress === 100)

  return (
    <div className="welcome">
      <div className="welcome-content">
        <div className="welcome-badge">{words.badge}</div>
        <h1 className="welcome-title">
          {words.title} <span>{words.accent}</span>
        </h1>
        <p className="welcome-subtitle">{words.subtitle}</p>
        {ready ? (
          <button className="welcome-enter" onClick={startIntro}>
            &#9655; {words.enter}
          </button>
        ) : (
          <div className="welcome-loading" role="progressbar" aria-valuenow={Math.round(progress)}>
            <div className="welcome-track">
              <div className="welcome-fill" style={{ width: `${Math.max(6, progress)}%` }} />
            </div>
            <p>{words.loading}</p>
          </div>
        )}
      </div>
      <p className="welcome-footer">&copy; 2026 Petri Sandholm. All rights reserved.</p>
    </div>
  )
}

// Titles over the opening flight.
export function Flight() {
  const { finishIntro } = useCharacter()

  return (
    <div className="flight">
      <div className="flight-veil" />
      <div className="flight-bar flight-bar-top" />
      <div className="flight-bar flight-bar-bottom" />
      {captions.map((caption) => (
        <div
          key={caption.title}
          className="flight-caption"
          style={{ animationDelay: `${caption.at}s`, animationDuration: `${caption.seconds}s` }}
        >
          <h2>{caption.title}</h2>
          <p>{caption.text}</p>
        </div>
      ))}
      <button className="flight-skip" onClick={finishIntro}>
        {words.skip} &#8250;
      </button>
    </div>
  )
}
