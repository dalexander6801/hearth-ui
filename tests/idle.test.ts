import { describe, expect, it } from 'vitest'
import type { CalendarEvent } from '../src/api/types.ts'
import { nextEvent, pixelShift } from '../src/state/idle.ts'

// Tuesday 1 December 2026, 2:00 pm local time.
const now = new Date(2026, 11, 1, 14, 0)
const at = (day: number, hours: number, minutes = 0) =>
  new Date(2026, 11, day, hours, minutes).toISOString()

function event(id: string, start: string, end: string, allDay = false): CalendarEvent {
  return { id, title: id, start, end, allDay, note: null }
}

describe('nextEvent', () => {
  it('skips events that have ended and shows the next one by its time', () => {
    const events = [
      event('Lunch', at(1, 12), at(1, 13)),
      event('Dentist', at(1, 16, 30), at(1, 17)),
    ]
    expect(nextEvent(events, now)).toEqual({ when: '4:30 pm', day: null, title: 'Dentist' })
  })

  it('says Now for an event under way', () => {
    expect(nextEvent([event('Call', at(1, 13, 45), at(1, 14, 30))], now)).toEqual({
      when: 'Now',
      day: null,
      title: 'Call',
    })
  })

  it('names the day for events after today', () => {
    expect(nextEvent([event('Standup', at(2, 9), at(2, 9, 15))], now)).toMatchObject({
      when: '9:00 am',
      day: 'Tomorrow',
    })
    expect(nextEvent([event('Review', at(3, 10), at(3, 11))], now)?.day).toBe('Thu')
  })

  it('prefers a timed event to an all-day one', () => {
    const events = [
      event('Holiday', at(1, 0), at(2, 0), true),
      event('Dinner', at(1, 19), at(1, 21)),
    ]
    expect(nextEvent(events, now)?.title).toBe('Dinner')
    expect(nextEvent([events[0]], now)).toEqual({ when: 'All day', day: null, title: 'Holiday' })
  })

  it('looks no further than a week ahead', () => {
    expect(nextEvent([event('Trip', at(20, 9), at(20, 10))], now)).toBeNull()
    expect(nextEvent([], now)).toBeNull()
  })
})

describe('pixelShift', () => {
  it('moves a few pixels once a minute and holds still within a minute', () => {
    const minute = 60_000
    const first = pixelShift(0)
    expect(pixelShift(minute - 1)).toEqual(first)
    expect(pixelShift(minute)).not.toEqual(first)
    for (let i = 0; i < 12; i++) {
      const { x, y } = pixelShift(i * minute)
      expect(Math.abs(x)).toBeLessThanOrEqual(16)
      expect(Math.abs(y)).toBeLessThanOrEqual(16)
    }
  })
})
