// Picks a real speaking voice. Systems also list joke voices, so only known names are used.
// Only voices that live on the device qualify, so no text is sent anywhere.
export function chooseVoice(available, wanted, known) {
  const usable = available.filter((voice) => voice.localService && voice.lang.startsWith('en'))
  for (const name of [...wanted, ...known]) {
    const found = usable.find((voice) => voice.name.startsWith(name))
    if (found) return found
  }
  return null
}
