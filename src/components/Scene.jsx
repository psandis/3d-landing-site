import { useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useCharacter } from './CharacterContext'
import Lighting from './Lighting'
import TimeKeeper from './TimeKeeper'
import Terrain from './Terrain'
import Grass from './Grass'
import Plants from './Plants'
import Water from './Water'
import Pond from './Pond'
import SkyDome from './SkyDome'
import People from './People'
import Animals from './Animals'
import Camp from './Camp'
import Soundscape from './Soundscape'
import FollowCamera from './FollowCamera'
import CommandCamera from './CommandCamera'
import IntroCamera from './IntroCamera'
import { quality } from './quality'
import light from '../data/light.json'

function SceneContent() {
  const orbitRef = useRef()
  const { povMode, selected, stage } = useCharacter()

  return (
    <>
      <SkyDome />

      <TimeKeeper />
      <Lighting />

      {/* World */}
      <Terrain />
      <Grass />
      <Plants />
      <Water />
      <Pond />

      {/* Characters */}
      <People />
      <Animals />
      <Camp />
      <Soundscape />

      {/* POV Camera */}
      <FollowCamera enabled={povMode && !!selected} orbitControlsRef={orbitRef} />
      <CommandCamera orbitControlsRef={orbitRef} />
      <IntroCamera orbitControlsRef={orbitRef} />

      {/* Controls */}
      <OrbitControls
        ref={orbitRef}
        enablePan={true}
        enableZoom={true}
        minDistance={5}
        maxDistance={60}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI / 2.1}
        autoRotate={false}
        enabled={!povMode && stage === 'explore'}
      />

      {/* Fog */}
      <fog attach="fog" args={['#c3dcee', light.fog.near, light.fog.far]} />
    </>
  )
}

export default function Scene() {
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
      <Canvas
        shadows="percentage"
        dpr={[1, quality.maxPixelRatio]}
        camera={{ position: [20, 15, 25], fov: 50 }}
        gl={{ antialias: true }}
      >
        <SceneContent />
      </Canvas>
    </div>
  )
}
