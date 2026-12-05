// Two people who cross paths stop for a word, then walk on.
import speech from '../data/speech.json'

const { meet } = speech

export function createEncounters() {
  const meetings = []
  const restedUntil = {}

  return {
    partnerOf(id) {
      const meeting = meetings.find((m) => m.pair.includes(id))
      return meeting ? meeting.pair.find((other) => other !== id) : null
    },

    // Returns the lines to be said because of meetings that begin now.
    update(time, positions, allowed) {
      if (!allowed) {
        meetings.length = 0
        return []
      }
      for (let i = meetings.length - 1; i >= 0; i--) {
        if (time >= meetings[i].ends) meetings.splice(i, 1)
      }

      const free = Object.keys(positions).filter(
        (id) => (restedUntil[id] ?? 0) <= time && !meetings.some((m) => m.pair.includes(id))
      )
      const lines = []
      while (free.length > 1) {
        const first = free.shift()
        const at = positions[first]
        const index = free.findIndex((id) => Math.hypot(positions[id].x - at.x, positions[id].z - at.z) < meet.distance)
        if (index < 0) continue
        const [second] = free.splice(index, 1)
        meetings.push({ pair: [first, second], ends: time + meet.seconds })
        restedUntil[first] = restedUntil[second] = time + meet.seconds + meet.cooldown
        lines.push({ id: first, event: 'meet', delay: 0.3 }, { id: second, event: 'reply', delay: meet.replyAfter })
      }
      return lines
    },
  }
}
