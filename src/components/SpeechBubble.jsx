import { Html } from '@react-three/drei'
import './SpeechBubble.css'

export default function SpeechBubble({ text, height }) {
  return (
    <Html position={[0, height, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div className="speech-bubble">{text}</div>
    </Html>
  )
}
