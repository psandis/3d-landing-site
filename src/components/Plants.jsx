import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import landscape from '../data/landscape.json'
import { treePositions } from './worldData'
import { getTerrainHeight } from './terrainHeight'
import { scatter, flowerPatches, FLOWERS_PER_PATCH } from './scatter'
import { seededRandom } from './noise'
import { quality } from './quality'
import { createSpruce, createBirch, createBush, createRock, createFlower, createStem, createFlowerHeart } from './plantShapes'

const { trees, rocks, bushes, flowers, trail, seed } = landscape

// Draws one shape many times over.
function Copies({ geometry, items, shadows = true }) {
  const ref = useRef()

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    items.forEach((item, i) => {
      dummy.position.set(item.x, item.y, item.z)
      dummy.rotation.set(0, item.turn, 0)
      dummy.scale.setScalar(item.scale)
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
      ref.current.setColorAt(i, color.set(item.color))
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [items])

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} castShadow={shadows} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.9} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

const choose = (list, pick) => list[Math.floor(pick * list.length) % list.length]

function plantTrees() {
  const rand = seededRandom(seed + 2)
  // The near trees keep their places and sizes: the characters walk around them.
  const near = treePositions.map((tree) => ({
    x: tree.x,
    y: getTerrainHeight(tree.x, tree.z),
    z: tree.z,
    scale: tree.radius / 1.8,
    turn: rand() * Math.PI * 2,
    pick: rand(),
    birch: rand() < trees.birchShare,
  }))
  const far = scatter({ count: trees.distant, from: trees.distantFrom, radius: trees.distantTo, seed: seed + 3 })
    .map((spot) => ({ ...spot, scale: 0.8 + spot.size * 1.1, birch: spot.size < trees.birchShare }))

  const kind = (birch, list) =>
    list.filter((tree) => tree.birch === birch).map((tree) => ({
      ...tree,
      color: choose(birch ? trees.birchColors : trees.spruceColors, tree.pick),
    }))
  const wood = (list) => list.map((tree) => ({ ...tree, color: '#ffffff' }))

  return [false, true].flatMap((birch) =>
    [{ list: kind(birch, near), shadows: true }, { list: kind(birch, far), shadows: false }].map((group) => ({
      birch,
      shadows: group.shadows,
      leaves: group.list,
      wood: wood(group.list),
    }))
  )
}

function plantLow() {
  const rockSpots = scatter({ count: rocks.count, radius: rocks.radius, seed: seed + 4, clearOfTrails: trail.width + 0.8 })
  const bushSpots = scatter({ count: bushes.count, radius: bushes.radius, seed: seed + 5, clearOfTrails: trail.width + 1 })
  const patches = flowerPatches(quality.flowerShare)
  const rand = seededRandom(seed + 8)

  return {
    rocks: rockSpots.map((s) => ({ ...s, y: s.y - 0.08, scale: 0.15 + s.size ** 3 * 0.9, color: rocks.color })),
    bushes: bushSpots.map((s) => ({ ...s, y: s.y - 0.08, scale: 0.4 + s.size * 0.7, color: choose(bushes.colors, s.pick) })),
    flowers: patches.flatMap((patch) =>
      Array.from({ length: FLOWERS_PER_PATCH }, () => {
        const x = patch.x + (rand() - 0.5) * 3
        const z = patch.z + (rand() - 0.5) * 3
        return { x, z, y: getTerrainHeight(x, z), turn: rand() * 6, scale: 0.7 + rand() * 0.7, color: choose(flowers.colors, patch.pick) }
      })
    ),
  }
}

export default function Plants() {
  const shapes = useMemo(
    () => ({
      spruce: createSpruce(),
      birch: createBirch(seed + 9),
      bush: createBush(seed + 10),
      rock: createRock(),
      flower: createFlower(),
      stem: createStem(),
      heart: createFlowerHeart(),
    }),
    []
  )
  const forest = useMemo(() => plantTrees(), [])
  const low = useMemo(() => plantLow(), [])

  return (
    <group>
      {forest.map((group, i) => {
        const shape = group.birch ? shapes.birch : shapes.spruce
        return (
          <group key={i}>
            <Copies geometry={shape.wood} items={group.wood} shadows={group.shadows} />
            <Copies geometry={shape.leaves} items={group.leaves} shadows={group.shadows} />
          </group>
        )
      })}
      <Copies geometry={shapes.rock} items={low.rocks} />
      <Copies geometry={shapes.bush} items={low.bushes} />
      <Copies geometry={shapes.flower} items={low.flowers} shadows={false} />
      <Copies geometry={shapes.stem} items={low.flowers.map((flower) => ({ ...flower, color: '#ffffff' }))} shadows={false} />
      <Copies geometry={shapes.heart} items={low.flowers.map((flower) => ({ ...flower, color: '#ffffff' }))} shadows={false} />
    </group>
  )
}
