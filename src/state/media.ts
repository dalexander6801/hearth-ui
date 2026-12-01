import type { MediaAction, MediaState } from '../api/types.ts'

/**
 * Where playback is right now. The backend only samples the position every second or two, so the
 * UI advances it locally from the sample while the track plays.
 */
export function progressNow(media: MediaState, nowMs: number): number {
  if (!media.track) return 0
  const elapsed = media.isPlaying ? Math.max(0, nowMs - new Date(media.progressAt).getTime()) : 0
  return Math.min(media.track.durationMs, Math.max(0, media.progressMs + elapsed))
}

/** Whether the player will take this control now; the panel dims the ones it won't. */
export function allows(media: MediaState, action: MediaAction): boolean {
  return !media.disallowed.includes(action)
}

/** 0 to 1. */
export function progressFraction(media: MediaState, nowMs: number): number {
  if (!media.track || media.track.durationMs <= 0) return 0
  return progressNow(media, nowMs) / media.track.durationMs
}

/** A stable hue (0 to 359) for a piece of text, used to draw stand-in album art. */
export function hueFor(text: string): number {
  let hash = 0
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0
  return hash % 360
}
