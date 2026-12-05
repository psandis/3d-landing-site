import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import cast from '../data/cast.json'
import { createSitter } from './sitPose'

export const modelUrl = (id) => `${import.meta.env.BASE_URL}${cast.folder}/${id}.glb`

function dress(scene, colors) {
  scene.traverse((object) => {
    if (!object.isMesh) return
    object.castShadow = true
    object.frustumCulled = false
    // Clicks are caught by a simple shape around the body instead.
    object.raycast = () => {}
    object.material = object.material.clone()
    object.material.metalness = 0
    object.material.roughness = 0.8
    const wanted = colors[object.material.name]
    if (wanted) object.material.color.set(wanted)
  })
}

// A private copy of the model with its animations ready to be blended.
export function useCharacterModel(character) {
  const gltf = useGLTF(modelUrl(character.id), false, false)

  return useMemo(() => {
    const scene = clone(gltf.scene)
    dress(scene, character.colors)
    const mixer = new THREE.AnimationMixer(scene)
    const actions = Object.fromEntries(
      Object.entries(character.clips).map(([role, name]) => {
        const action = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, name))
        action.play()
        action.setEffectiveWeight(role === 'idle' ? 1 : 0)
        return [role, action]
      })
    )
    const restartGreeting = () => {
      actions.greet.time = 0
    }
    const sitter = createSitter(scene)
    return { scene, mixer, actions, sitter, restartGreeting, greetLength: actions.greet?.getClip().duration ?? 0 }
  }, [gltf, character])
}
