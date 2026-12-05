// Shared world data so the characters know where trees are
import landscape from '../data/landscape.json'
import { seededRandom } from './noise'
import { lakeDistance } from './terrainHeight'

const TREE_COUNT = 80
const rand = seededRandom(landscape.seed)

export const treePositions = []
for (let i = 0; i < TREE_COUNT; i++) {
  const x = (rand() - 0.5) * 140
  const z = (rand() - 0.5) * 140
  const scale = 0.8 + rand() * 1.2
  if (lakeDistance(x, z) < landscape.lake.radius * 1.3) continue
  treePositions.push({ x, z, radius: 1.8 * scale }) // collision radius
}
