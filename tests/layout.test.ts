import { describe, expect, it } from 'vitest'
import {
  BOARD,
  layoutFor,
  periodFor,
  routinesFor,
  type Placement,
} from '../src/screens/home/layout.ts'
import { timeOffset } from '../src/state/clock.ts'
import { createDemoState } from '../src/state/mock.ts'

const at = (hours: number, minutes = 0) => new Date(2026, 10, 30, hours, minutes)
const commute = (active: boolean) => {
  const state = createDemoState(at(7, 42))
  return { commute: { ...state.commute, active } }
}
const ids = (layout: Placement[]) => layout.map((place) => place.id)

/** Lays the cards out the way CSS grid does (row by row, first free slot) and reports the rows used. */
function pack(layout: Placement[]): { rows: number; cells: number } {
  const taken = new Set<string>()
  let rows = 0
  for (const place of layout) {
    search: for (let row = 0; ; row++) {
      for (let column = 0; column + place.w <= BOARD.columns; column++) {
        const cells = []
        for (let r = row; r < row + place.h; r++)
          for (let c = column; c < column + place.w; c++) cells.push(`${r}:${c}`)
        if (cells.some((cell) => taken.has(cell))) continue
        cells.forEach((cell) => taken.add(cell))
        rows = Math.max(rows, row + place.h)
        break search
      }
    }
  }
  return { rows, cells: taken.size }
}

describe('periodFor', () => {
  it('splits the day into morning, day, evening and night', () => {
    expect(periodFor(at(4, 59))).toBe('night')
    expect(periodFor(at(5))).toBe('morning')
    expect(periodFor(at(9, 59))).toBe('morning')
    expect(periodFor(at(10))).toBe('day')
    expect(periodFor(at(17))).toBe('evening')
    expect(periodFor(at(22))).toBe('night')
  })
})

describe('layoutFor', () => {
  const times = [at(2), at(7, 42), at(12), at(19, 42), at(23)]

  it('fills the 5 by 3 board exactly at every time of day, with and without a commute', () => {
    for (const time of times) {
      for (const active of [true, false]) {
        const packed = pack(layoutFor(time, commute(active)))
        expect(packed, `${time.getHours()}h commute ${active}`).toEqual({ rows: 3, cells: 15 })
      }
    }
  })

  it('never shows a card twice', () => {
    for (const time of times) {
      const layout = ids(layoutFor(time, commute(true)))
      expect(new Set(layout).size).toBe(layout.length)
    }
  })

  it('leads the morning with the commute while the commute window is open', () => {
    const layout = ids(layoutFor(at(7, 42), commute(true)))
    expect(layout.slice(0, 4)).toEqual(['hero', 'commute', 'calendar', 'hourly'])
  })

  it('gives the commute card’s space to something else outside the window', () => {
    expect(ids(layoutFor(at(7, 42), commute(false)))).not.toContain('commute')
    expect(ids(layoutFor(at(12), commute(false)))).toContain('tomorrow')
  })

  it('hides the commute when there are no routes to show, even inside the window', () => {
    const state = { commute: { ...commute(true).commute, routes: [] } }
    expect(ids(layoutFor(at(7, 42), state))).not.toContain('commute')
  })

  it('leads the evening with music, the rooms and routines', () => {
    const layout = ids(layoutFor(at(19, 42), commute(false)))
    expect(layout.slice(0, 4)).toEqual(['hero', 'musicLarge', 'rooms', 'routinesWide'])
    expect(layout).not.toContain('calendar')
  })

  it('keeps the clock, thermostat, front door and timers on the board all day', () => {
    for (const time of times) {
      expect(ids(layoutFor(time, commute(false)))).toEqual(
        expect.arrayContaining(['hero', 'thermostat', 'door', 'timers']),
      )
    }
  })
})

describe('routinesFor', () => {
  it('puts Leaving first in the morning and Goodnight first in the evening', () => {
    expect(routinesFor('morning', false)[0]).toBe('leaving')
    expect(routinesFor('evening', false)[0]).toBe('goodnight')
    expect(routinesFor('evening', true)[0]).toBe('goodnight')
  })

  it('only names routines the demo house has', () => {
    const known = createDemoState(at(8)).routines.routines.map((routine) => routine.id)
    for (const period of ['morning', 'day', 'evening', 'night'] as const)
      for (const wide of [true, false])
        expect(known).toEqual(expect.arrayContaining(routinesFor(period, wide)))
  })
})

describe('timeOffset', () => {
  it('shifts the clock to the previewed time', () => {
    const real = at(13, 5)
    const shown = new Date(real.getTime() + timeOffset('?mock&time=07:42', real))
    expect([shown.getHours(), shown.getMinutes()]).toEqual([7, 42])
  })

  it('ignores a missing or nonsense time', () => {
    expect(timeOffset('', at(13))).toBe(0)
    expect(timeOffset('?time=25:00', at(13))).toBe(0)
    expect(timeOffset('?time=soon', at(13))).toBe(0)
  })
})
