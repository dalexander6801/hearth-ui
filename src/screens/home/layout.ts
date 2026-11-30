import type { HomeState } from '../../api/types.ts'

export type CardId =
  | 'hero'
  | 'commute'
  | 'calendar'
  | 'hourly'
  | 'thermostat'
  | 'door'
  | 'lights'
  | 'music'
  | 'musicLarge'
  | 'timers'
  | 'routines'
  | 'routinesWide'
  | 'rooms'
  | 'tomorrow'

export interface Placement {
  id: CardId
  /** Columns spanned. */
  w: 1 | 2
  /** Rows spanned. */
  h: 1 | 2
}

export type Period = 'morning' | 'day' | 'evening' | 'night'

/** The Home board is a 5 by 3 grid; every layout fills it exactly, in reading order. */
export const BOARD = { columns: 5, rows: 3 } as const

export function periodFor(date: Date): Period {
  const hour = date.getHours()
  if (hour >= 22 || hour < 5) return 'night'
  if (hour < 10) return 'morning'
  if (hour < 17) return 'day'
  return 'evening'
}

const card = (id: CardId, w: 1 | 2 = 1, h: 1 | 2 = 1): Placement => ({ id, w, h })

/**
 * What Home shows right now. The same cards reshuffle through the day: mornings lead with the
 * commute, the weather and today's calendar; evenings with music, the rooms and routines. The
 * commute card only appears inside the commute window, and its space goes to something else for
 * the rest of the day.
 */
export function layoutFor(date: Date, state: Pick<HomeState, 'commute'>): Placement[] {
  const period = periodFor(date)
  if (state.commute.active && state.commute.routes.length > 0 && period !== 'night') {
    return [
      card('hero', 2),
      card('commute', 2),
      card('calendar', 1, 2),
      card('hourly', 2),
      card('thermostat'),
      card('door'),
      card('lights'),
      card('music', 2),
      card('timers'),
      card('routines'),
    ]
  }
  switch (period) {
    case 'morning':
    case 'day':
      return [
        card('hero', 2),
        card('hourly', 2),
        card('calendar', 1, 2),
        card('music', 2),
        card('thermostat'),
        card('door'),
        card('lights'),
        card('tomorrow', 2),
        card('timers'),
        card('routines'),
      ]
    case 'evening':
      return [
        card('hero', 2),
        card('musicLarge', 2, 2),
        card('rooms', 1, 2),
        card('routinesWide', 2),
        card('thermostat'),
        card('door'),
        card('tomorrow', 2),
        card('timers'),
      ]
    case 'night':
      return [
        card('hero', 2),
        card('tomorrow', 2),
        card('rooms', 1, 2),
        card('routinesWide', 2),
        card('thermostat'),
        card('door'),
        card('music', 2),
        card('hourly', 2),
        card('timers'),
      ]
  }
}

/** The routines a card offers, most likely first; the first is drawn as the primary button. */
export function routinesFor(period: Period, wide: boolean): string[] {
  if (wide) {
    return period === 'night'
      ? ['goodnight', 'relax', 'movie', 'all-off']
      : ['goodnight', 'dinner', 'movie', 'relax']
  }
  switch (period) {
    case 'morning':
      return ['leaving', 'good-morning', 'all-off']
    case 'day':
      return ['leaving', 'relax', 'all-off']
    default:
      return ['goodnight', 'movie', 'all-off']
  }
}
