import { useEffect, useRef, useState } from 'react'
import type { CalendarEvent } from '../api/types.ts'
import { formatTime, sameDay } from './clock.ts'

/** How long the panel waits without a touch before showing the idle screen. */
export const IDLE_AFTER_MS = 2 * 60_000

const WEEK_MS = 7 * 24 * 60 * 60_000

export interface Upcoming {
  /** "Now", "9:00 am", or "All day". */
  when: string
  /** "Tomorrow" or "Thu" for an event after today, otherwise null. */
  day: string | null
  title: string
}

function dayLabel(start: Date, now: Date): string | null {
  if (sameDay(start, now)) return null
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (sameDay(start, tomorrow)) return 'Tomorrow'
  return start.toLocaleDateString('en-US', { weekday: 'short' })
}

/**
 * The next event worth showing from across the room: the first timed event that has not ended
 * within the coming week, or failing that the first all-day one.
 */
export function nextEvent(events: CalendarEvent[], now: Date): Upcoming | null {
  const horizon = now.getTime() + WEEK_MS
  const upcoming = events
    .filter((event) => new Date(event.end) > now && new Date(event.start).getTime() < horizon)
    .sort((a, b) => a.start.localeCompare(b.start))
  const event = upcoming.find((candidate) => !candidate.allDay) ?? upcoming[0]
  if (!event) return null

  const start = new Date(event.start)
  const day = dayLabel(start, now)
  const { title } = event
  if (event.allDay) return { when: 'All day', day, title }
  if (start <= now) return { when: 'Now', day: null, title }
  return { when: formatTime(start), day, title }
}

// Small steps, so the move is invisible from across the room but no pixel shows the same thing for hours.
const SHIFTS: [number, number][] = [
  [0, 0],
  [14, -10],
  [-12, 12],
  [10, 14],
  [-14, -8],
  [6, -14],
]

/** Where the idle screen's content sits this minute, in stage pixels. Moves it once a minute against burn-in. */
export function pixelShift(nowMs: number): { x: number; y: number } {
  const [x, y] = SHIFTS[Math.floor(nowMs / 60_000) % SHIFTS.length]
  return { x, y }
}

/** `?idle` opens the panel already idle, for previews and screenshots. */
function startsIdle(): boolean {
  return typeof location !== 'undefined' && new URLSearchParams(location.search).has('idle')
}

/**
 * True once nobody has touched the panel for `afterMs`. Any touch or key counts. `wake` ends idle;
 * the idle screen calls it with the touch that woke it, so that touch never reaches a control.
 */
export function useIdle(afterMs = IDLE_AFTER_MS): { idle: boolean; wake: () => void } {
  const [idle, setIdle] = useState(startsIdle)
  const lastTouch = useRef(0)

  useEffect(() => {
    lastTouch.current = Date.now()
    const touched = () => {
      lastTouch.current = Date.now()
    }
    window.addEventListener('pointerdown', touched, true)
    window.addEventListener('keydown', touched, true)
    const id = setInterval(() => {
      if (Date.now() - lastTouch.current >= afterMs) setIdle(true)
    }, 1000)
    return () => {
      window.removeEventListener('pointerdown', touched, true)
      window.removeEventListener('keydown', touched, true)
      clearInterval(id)
    }
  }, [afterMs])

  return {
    idle,
    wake: () => {
      lastTouch.current = Date.now()
      setIdle(false)
    },
  }
}
