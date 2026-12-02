import { describe, expect, it } from 'vitest'
import type { WeatherState } from '../src/api/types.ts'
import { createDemoState } from '../src/state/mock.ts'
import {
  dateKey,
  dayOf,
  outlookFor,
  wearFor,
  weatherIcon,
  type Outlook,
} from '../src/state/weather.ts'

const at = (hours: number, minutes = 0, day = 30) => new Date(2026, 10, day, hours, minutes)

/** Twelve hourly entries from `start`, all with the same temperature, chance and code unless given. */
function hourly(start: Date, temps: number[], chance = 0, code = 3): WeatherState['hourly'] {
  return temps.map((tempF, index) => ({
    time: new Date(start.getTime() + index * 3600_000).toISOString(),
    tempF,
    precipChance: chance,
    code,
  }))
}

function weather(overrides: Partial<WeatherState>): WeatherState {
  return { ...createDemoState(at(8)).weather, ...overrides }
}

const outlook = (overrides: Partial<Outlook>): Outlook => ({
  when: 'today',
  lowF: 50,
  highF: 55,
  rainy: false,
  snowy: false,
  sunny: false,
  ...overrides,
})
const ids = (o: Outlook) => wearFor(o).map((item) => item.id)

describe('weatherIcon', () => {
  it('draws the sun by day and the moon by night for a clear sky', () => {
    expect(weatherIcon(0, true)).toBe('☀️')
    expect(weatherIcon(0, false)).toBe('🌙')
  })

  it('tells rain, snow and storms apart', () => {
    expect(weatherIcon(63)).toBe('🌧️')
    expect(weatherIcon(81)).toBe('🌦️')
    expect(weatherIcon(73)).toBe('🌨️')
    expect(weatherIcon(95)).toBe('⛈️')
    expect(weatherIcon(45)).toBe('🌫️')
  })
})

describe('daily dates', () => {
  it('round-trips a local date through the forecast format', () => {
    const date = at(23, 30, 5)
    expect(dateKey(date)).toBe('2026-11-05')
    expect(dayOf({ date: '2026-11-05', highF: 0, lowF: 0, condition: '', code: 0 }).getDate()).toBe(
      5,
    )
  })
})

describe('outlookFor', () => {
  it('uses the rest of today from the hourly forecast in the morning', () => {
    const now = at(8)
    const result = outlookFor(
      weather({ hourly: hourly(now, [38, 41, 44, 47, 49, 50, 48, 45, 42, 40, 39, 37]) }),
      now,
    )
    expect(result).toMatchObject({ when: 'today', lowF: 37, highF: 50, rainy: false })
  })

  it('ignores hours after 8 pm', () => {
    const now = at(15)
    // 3 pm to 2 am; the 25° hours come after 8 pm.
    const temps = [50, 50, 50, 50, 50, 50, 25, 25, 25, 25, 25, 25]
    expect(outlookFor(weather({ hourly: hourly(now, temps) }), now)?.lowF).toBe(50)
  })

  it('counts a 40% chance of rain as rainy', () => {
    const now = at(9)
    expect(outlookFor(weather({ hourly: hourly(now, Array(12).fill(50), 40) }), now)?.rainy).toBe(
      true,
    )
    expect(outlookFor(weather({ hourly: hourly(now, Array(12).fill(50), 30) }), now)?.rainy).toBe(
      false,
    )
  })

  it('switches to tomorrow from the daily forecast in the evening', () => {
    const now = at(19)
    const daily = [
      { date: '2026-11-30', highF: 48, lowF: 38, condition: 'Rain', code: 61 },
      { date: '2026-12-01', highF: 30, lowF: 18, condition: 'Snow', code: 73 },
    ]
    expect(outlookFor(weather({ daily }), now)).toEqual({
      when: 'tomorrow',
      lowF: 18,
      highF: 30,
      rainy: false,
      snowy: true,
      sunny: false,
    })
  })

  it('treats the small hours as the day that is starting', () => {
    const now = at(2, 0, 1)
    const daily = [{ date: '2026-11-01', highF: 60, lowF: 45, condition: 'Clear', code: 0 }]
    expect(outlookFor(weather({ daily }), now)).toMatchObject({ when: 'today', sunny: true })
  })

  it('has nothing to say without a forecast', () => {
    expect(outlookFor(weather({ hourly: [], daily: [] }), at(10))).toBeNull()
  })
})

describe('wearFor', () => {
  it('bundles up below freezing', () => {
    expect(ids(outlook({ lowF: 20, highF: 28 }))).toEqual(['winter-coat', 'hat-gloves'])
  })

  it('picks one outer layer by the coldest part of the day', () => {
    expect(ids(outlook({ lowF: 40, highF: 44 }))).toEqual(['warm-coat'])
    expect(ids(outlook({ lowF: 50, highF: 55 }))).toEqual(['jacket'])
    expect(ids(outlook({ lowF: 62, highF: 66 }))).toEqual(['sweatshirt'])
    expect(ids(outlook({ lowF: 70, highF: 76 }))).toEqual(['t-shirt'])
  })

  it('suggests layers when the day warms up a lot, and shorts when it gets hot', () => {
    expect(ids(outlook({ lowF: 45, highF: 66 }))).toEqual(['jacket', 'layers'])
    expect(ids(outlook({ lowF: 66, highF: 85 }))).toEqual(['sweatshirt', 'shorts'])
  })

  it('brings rain gear, or snow boots instead when it snows', () => {
    expect(ids(outlook({ rainy: true }))).toEqual(['jacket', 'umbrella', 'rain-boots'])
    expect(ids(outlook({ lowF: 25, highF: 30, rainy: true, snowy: true }))).toEqual([
      'winter-coat',
      'hat-gloves',
      'snow-boots',
    ])
  })

  it('adds sunglasses on sunny days and sunscreen when it is warm', () => {
    expect(ids(outlook({ sunny: true }))).toEqual(['jacket', 'sunglasses'])
    expect(ids(outlook({ lowF: 70, highF: 82, sunny: true }))).toEqual([
      't-shirt',
      'shorts',
      'sunglasses',
      'sunscreen',
    ])
  })

  it('never lists more than five things', () => {
    expect(
      wearFor(outlook({ lowF: 20, highF: 40, rainy: true, sunny: true })).length,
    ).toBeLessThanOrEqual(5)
  })

  it('has advice for the demo house', () => {
    const now = at(7, 42)
    const result = outlookFor(createDemoState(now).weather, now)
    expect(result).not.toBeNull()
    expect(wearFor(result!).length).toBeGreaterThan(0)
  })
})
