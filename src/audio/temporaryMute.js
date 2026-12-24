const media = new Set()
let muted = false

export function trackMedia(element) {
  element.muted = muted
  media.add(element)
  return () => media.delete(element)
}

export function toggleMute() {
  muted = !muted
  for (const element of media) element.muted = muted
  return muted
}
