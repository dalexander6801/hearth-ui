import { useEffect, useState } from 'react'

/**
 * `?time=HH:MM` previews the panel at another time of day. Returns the offset in milliseconds to
 * add to the real clock, or 0 when there is no (valid) override.
 */
export function timeOffset(search: string, realNow: Date): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(new URLSearchParams(search).get('time') ?? '')
  if (!match) return 0
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return 0
  const target = new Date(realNow)
  target.setHours(hours, minutes, 0, 0)
  return target.getTime() - realNow.getTime()
}

const offset = typeof location === 'undefined' ? 0 : timeOffset(location.search, new Date())

/** The time the panel shows: the real clock, shifted by any `?time=` override. */
export function displayNow(): Date {
  return new Date(Date.now() + offset)
}

/** Re-renders the caller every `everyMs` and returns the real time in milliseconds. */
export function useTick(everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs)
    return () => clearInterval(id)
  }, [everyMs])
  return now
}

export function clockParts(date: Date): { time: string; meridiem: 'am' | 'pm' } {
  const hours = date.getHours()
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return { time: `${hours % 12 || 12}:${minutes}`, meridiem: hours < 12 ? 'am' : 'pm' }
}

/** "7:42 am" */
export function formatTime(date: Date): string {
  const { time, meridiem } = clockParts(date)
  return `${time} ${meridiem}`
}

/** "8a", "12p" */
export function formatHour(date: Date): string {
  const hours = date.getHours()
  return `${hours % 12 || 12}${hours < 12 ? 'a' : 'p'}`
}

/** "Monday, November 30" */
export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

/** "3:20" or "1:02:05" for a number of seconds. */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = String(seconds % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** "just now", "12 min ago", "3 h ago" */
export function formatAgo(iso: string, nowMs: number): string {
  const minutes = Math.round((nowMs - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  return `${Math.round(minutes / 60)} h ago`
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}
