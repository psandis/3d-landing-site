import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import cast from '../src/data/cast.json'
import animals from '../src/data/animals.json'
import { gaitFor } from '../src/components/gait'

function describeModel(id) {
  const file = readFileSync(new URL(`../public/${cast.folder}/${id}.glb`, import.meta.url))
  return { size: file.length, json: JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12))) }
}

describe('character models', () => {
  for (const character of [...cast.characters, { ...animals.dog, colors: {} }]) {
    it(`ships ${character.id} with just the animations it uses`, () => {
      const { size, json } = describeModel(character.id)
      expect(json.animations.map((clip) => clip.name).sort()).toEqual(Object.values(character.clips).sort())
      for (const material of Object.keys(character.colors)) {
        expect(json.materials.map((m) => m.name)).toContain(material)
      }
      expect(size).toBeLessThan(1_500_000)
    })
  }
})

describe('gait', () => {
  const stride = { walk: 1.7, run: 4 }

  it('stands, walks and runs according to speed', () => {
    expect(gaitFor(0, stride).idle).toBe(1)
    expect(gaitFor(1.7, stride).walk).toBe(1)
    expect(gaitFor(4, stride).run).toBe(1)
  })

  it('always adds up to one whole pose', () => {
    for (let speed = 0; speed < 7; speed += 0.1) {
      const gait = gaitFor(speed, stride)
      expect(gait.idle + gait.walk + gait.run).toBeCloseTo(1)
    }
  })
})
