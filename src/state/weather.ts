import type { WeatherState } from '../api/types.ts'

type DailyForecast = WeatherState['daily'][number]

// Weather helpers for the Weather screen: a picture for each WMO weather code, and what to wear
// for the part of the day that's ahead. All pure, so the rules are easy to test and tune.

const isRain = (code: number) =>
  (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95
const isSnow = (code: number) => (code >= 71 && code <= 77) || code === 85 || code === 86
const isClear = (code: number) => code <= 1

/** An emoji for a WMO weather code. `daytime` swaps the sun for the moon at night. */
export function weatherIcon(code: number, daytime = true): string {
  if (code === 0) return daytime ? '☀️' : '🌙'
  if (code === 1) return daytime ? '🌤️' : '🌙'
  if (code === 2) return daytime ? '⛅' : '☁️'
  if (code === 45 || code === 48) return '🌫️'
  if (code >= 95) return '⛈️'
  if (isSnow(code)) return '🌨️'
  if ((code >= 51 && code <= 57) || (code >= 80 && code <= 82)) return '🌦️'
  if (isRain(code)) return '🌧️'
  return '☁️'
}

/** `YYYY-MM-DD` for a local date, the way the daily forecast labels its days. */
export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** A daily forecast's date as local midnight (parsing `YYYY-MM-DD` directly would give UTC). */
export function dayOf(forecast: DailyForecast): Date {
  const [year, month, day] = forecast.date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** The part of the day someone is about to head out into. */
export interface Outlook {
  when: 'today' | 'tomorrow'
  lowF: number
  highF: number
  rainy: boolean
  snowy: boolean
  sunny: boolean
}

/** Hourly chances at or above this count as "bring an umbrella"; the Home card uses the same line. */
const WET_CHANCE = 40
const DAY_ENDS_AT = 20

/**
 * From 5 am to 4 pm: the rest of today until 8 pm, from the hourly forecast. After that the
 * advice is for tomorrow (from the daily forecast), so it's ready the night before.
 */
export function outlookFor(weather: WeatherState, now: Date): Outlook | null {
  const hour = now.getHours()
  if (hour >= 5 && hour < 16) {
    const end = new Date(now)
    end.setHours(DAY_ENDS_AT, 0, 0, 0)
    const hours = weather.hourly.filter((entry) => {
      const at = new Date(entry.time).getTime()
      return at >= now.getTime() - 3600_000 && at <= end.getTime()
    })
    if (hours.length >= 2) {
      const temps = hours.map((entry) => entry.tempF)
      return {
        when: 'today',
        lowF: Math.round(Math.min(...temps)),
        highF: Math.round(Math.max(...temps)),
        rainy: hours.some((entry) => entry.precipChance >= WET_CHANCE || isRain(entry.code)),
        snowy: hours.some((entry) => isSnow(entry.code)),
        sunny: hours.filter((entry) => isClear(entry.code)).length * 2 >= hours.length,
      }
    }
  }
  // Before 5 am "tomorrow" is really the day that's starting.
  const target = new Date(now)
  if (hour >= 5) target.setDate(target.getDate() + 1)
  const day = weather.daily.find((forecast) => forecast.date === dateKey(target))
  if (!day) return null
  return {
    when: hour >= 5 ? 'tomorrow' : 'today',
    lowF: Math.round(day.lowF),
    highF: Math.round(day.highF),
    rainy: isRain(day.code),
    snowy: isSnow(day.code),
    sunny: isClear(day.code),
  }
}

export interface WearItem {
  id: string
  icon: string
  name: string
  why: string
}

/** What to put on, warmest layer first, then rain and sun gear. At most five things. */
export function wearFor(outlook: Outlook): WearItem[] {
  const { lowF, highF } = outlook
  const items: WearItem[] = []
  const coldest = `Down to ${lowF}°`

  if (lowF < 32) {
    items.push({ id: 'winter-coat', icon: '🧥', name: 'Winter coat', why: coldest })
    items.push({ id: 'hat-gloves', icon: '🧤', name: 'Hat and gloves', why: 'Below freezing' })
  } else if (lowF < 45) {
    items.push({ id: 'warm-coat', icon: '🧥', name: 'Warm coat', why: coldest })
  } else if (lowF < 58) {
    items.push({ id: 'jacket', icon: '🧥', name: 'Jacket', why: coldest })
  } else if (lowF < 68) {
    items.push({ id: 'sweatshirt', icon: '👕', name: 'Sweatshirt', why: coldest })
  } else {
    items.push({ id: 't-shirt', icon: '👕', name: 'T-shirt', why: `Warm all day, ${lowF}° and up` })
  }
  if (highF >= 80) {
    items.push({ id: 'shorts', icon: '🩳', name: 'Shorts', why: `Up to ${highF}°` })
  } else if (lowF < 68 && highF - lowF >= 15) {
    items.push({ id: 'layers', icon: '👕', name: 'Layers', why: `Warms up to ${highF}°` })
  }

  if (outlook.snowy) {
    items.push({ id: 'snow-boots', icon: '🥾', name: 'Snow boots', why: 'Snow on the way' })
  } else if (outlook.rainy) {
    items.push({ id: 'umbrella', icon: '☂️', name: 'Umbrella', why: 'Rain likely' })
    items.push({ id: 'rain-boots', icon: '🥾', name: 'Rain boots', why: 'For the puddles' })
  }

  if (outlook.sunny) {
    items.push({ id: 'sunglasses', icon: '🕶️', name: 'Sunglasses', why: 'Sunny out' })
    if (highF >= 75)
      items.push({ id: 'sunscreen', icon: '🧴', name: 'Sunscreen', why: 'Strong sun' })
  }

  return items.slice(0, 5)
}
