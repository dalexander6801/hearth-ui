import { describe, expect, it } from 'vitest'
import type { MediaState } from '../src/api/types.ts'
import { formatDuration } from '../src/state/clock.ts'
import { allows, hueFor, progressFraction, progressNow } from '../src/state/media.ts'

const sampledAt = Date.parse('2026-11-30T12:00:00Z')
const media = (overrides: Partial<MediaState> = {}): MediaState => ({
  isPlaying: true,
  track: { title: 'Song', artist: 'Artist', album: 'Album', artUrl: null, durationMs: 200_000 },
  progressMs: 60_000,
  progressAt: new Date(sampledAt).toISOString(),
  volume: 40,
  shuffle: false,
  repeat: 'off',
  devices: [],
  disallowed: [],
  ...overrides,
})

describe('progressNow', () => {
  it('advances from the last sample while the track plays', () => {
    expect(progressNow(media(), sampledAt + 5_000)).toBe(65_000)
  })

  it('stays put while paused', () => {
    expect(progressNow(media({ isPlaying: false }), sampledAt + 5_000)).toBe(60_000)
  })

  it('stops at the end of the track', () => {
    expect(progressNow(media(), sampledAt + 10 * 60_000)).toBe(200_000)
  })

  it('does not run backwards when the panel’s clock is behind the sample', () => {
    expect(progressNow(media(), sampledAt - 5_000)).toBe(60_000)
  })

  it('is zero when nothing is playing', () => {
    expect(progressNow(media({ track: null }), sampledAt + 5_000)).toBe(0)
    expect(progressFraction(media({ track: null }), sampledAt)).toBe(0)
  })
})

describe('progressFraction', () => {
  it('is the share of the track played so far', () => {
    expect(progressFraction(media(), sampledAt + 40_000)).toBe(0.5)
  })
})

describe('hueFor', () => {
  it('gives the same text the same hue, inside the colour wheel', () => {
    expect(hueFor('Morning Light')).toBe(hueFor('Morning Light'))
    expect(hueFor('Morning Light')).toBeGreaterThanOrEqual(0)
    expect(hueFor('Morning Light')).toBeLessThan(360)
  })
})

describe('formatDuration', () => {
  it('writes minutes and seconds, and hours when there are any', () => {
    expect(formatDuration(200)).toBe('3:20')
    expect(formatDuration(5)).toBe('0:05')
    expect(formatDuration(3725)).toBe('1:02:05')
    expect(formatDuration(-4)).toBe('0:00')
  })
})

describe('allows', () => {
  it('refuses only the controls the player disallows', () => {
    expect(allows(media({ disallowed: ['previous'] }), 'previous')).toBe(false)
    expect(allows(media({ disallowed: ['previous'] }), 'next')).toBe(true)
    expect(allows(media(), 'previous')).toBe(true)
  })
})
