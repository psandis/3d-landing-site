// Copies the chosen character models into public/, keeping only the animations in use.
// Run with: npm run models
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cast = JSON.parse(readFileSync(join(root, 'src/data/cast.json'), 'utf8'))

const JSON_CHUNK = 0x4e4f534a
const BIN_CHUNK = 0x004e4942

function read(path) {
  const file = readFileSync(path)
  const jsonLength = file.readUInt32LE(12)
  const json = JSON.parse(file.toString('utf8', 20, 20 + jsonLength))
  const bin = file.subarray(28 + jsonLength, 28 + jsonLength + file.readUInt32LE(20 + jsonLength))
  return { json, bin }
}

function pad(buffer, fill) {
  return Buffer.concat([buffer, Buffer.alloc((4 - (buffer.length % 4)) % 4, fill)])
}

function write(path, json, bin) {
  const text = pad(Buffer.from(JSON.stringify(json)), 0x20)
  const data = pad(bin, 0)
  const header = Buffer.alloc(20)
  header.write('glTF', 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(28 + text.length + data.length, 8)
  header.writeUInt32LE(text.length, 12)
  header.writeUInt32LE(JSON_CHUNK, 16)
  const binHeader = Buffer.alloc(8)
  binHeader.writeUInt32LE(data.length, 0)
  binHeader.writeUInt32LE(BIN_CHUNK, 4)
  writeFileSync(path, Buffer.concat([header, text, binHeader, data]))
}

// Drops the unused animations and every piece of data only they referred to.
export function keepClips({ json, bin }, names) {
  const missing = names.filter((name) => !json.animations.some((clip) => clip.name === name))
  if (missing.length) throw new Error(`Missing animations: ${missing.join(', ')}`)
  const animations = json.animations.filter((clip) => names.includes(clip.name))

  const primitives = json.meshes.flatMap((mesh) => mesh.primitives)
  const used = new Set([
    ...primitives.flatMap((p) => [p.indices, ...Object.values(p.attributes), ...(p.targets ?? []).flatMap(Object.values)]),
    ...(json.skins ?? []).map((skin) => skin.inverseBindMatrices),
    ...animations.flatMap((clip) => clip.samplers.flatMap((s) => [s.input, s.output])),
  ].filter((index) => index !== undefined))

  const accessorIds = [...used].sort((a, b) => a - b)
  const viewIds = [...new Set([
    ...accessorIds.map((i) => json.accessors[i].bufferView),
    ...(json.images ?? []).map((image) => image.bufferView),
  ].filter((index) => index !== undefined))].sort((a, b) => a - b)

  const accessor = (old) => (old === undefined ? undefined : accessorIds.indexOf(old))
  const view = (old) => (old === undefined ? undefined : viewIds.indexOf(old))
  const remap = (object) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, accessor(value)]))

  const chunks = []
  let offset = 0
  const bufferViews = viewIds.map((id) => {
    const old = json.bufferViews[id]
    const start = old.byteOffset ?? 0
    const piece = pad(bin.subarray(start, start + old.byteLength), 0)
    chunks.push(piece)
    const moved = { ...old, byteOffset: offset }
    offset += piece.length
    return moved
  })

  for (const p of primitives) {
    p.attributes = remap(p.attributes)
    if (p.indices !== undefined) p.indices = accessor(p.indices)
    if (p.targets) p.targets = p.targets.map(remap)
  }
  for (const skin of json.skins ?? []) {
    if (skin.inverseBindMatrices !== undefined) skin.inverseBindMatrices = accessor(skin.inverseBindMatrices)
  }
  for (const image of json.images ?? []) {
    if (image.bufferView !== undefined) image.bufferView = view(image.bufferView)
  }

  return {
    json: {
      ...json,
      accessors: accessorIds.map((i) => ({ ...json.accessors[i], bufferView: view(json.accessors[i].bufferView) })),
      bufferViews,
      buffers: [{ byteLength: offset }],
      animations: animations.map((clip) => ({
        ...clip,
        samplers: clip.samplers.map((s) => ({ ...s, input: accessor(s.input), output: accessor(s.output) })),
      })),
    },
    bin: Buffer.concat(chunks),
  }
}

const target = join(root, 'public', cast.folder)
mkdirSync(target, { recursive: true })

const animals = JSON.parse(readFileSync(join(root, 'src/data/animals.json'), 'utf8'))
const models = [
  ...cast.characters.map((character) => ({ ...character, source: join(cast.sources, character.source) })),
  animals.dog,
]

for (const character of models) {
  const model = read(join(root, character.source))
  if (model.json.accessors.some((a) => a.sparse)) throw new Error(`Sparse data is not handled: ${character.source}`)
  const trimmed = keepClips(model, Object.values(character.clips))
  const path = join(target, `${character.id}.glb`)
  write(path, trimmed.json, trimmed.bin)
  console.log(`${character.id}: ${Math.round(readFileSync(path).length / 1024)} kB`)
}
