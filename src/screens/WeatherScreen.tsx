import { useState } from 'react'
import type { HomeState, WeatherState } from '../api/types.ts'
import { Card, Label, Press } from '../components/ui.tsx'
import { displayNow, formatHour, formatTime, sameDay, useTick } from '../state/clock.ts'
import { dayOf, outlookFor, wearFor, weatherIcon } from '../state/weather.ts'

type ForecastView = 'hourly' | 'daily'

/** True when `at` falls between sunrise and sunset (by time of day, so it works for tomorrow too). */
function inDaylight(weather: WeatherState, at: Date): boolean {
  const minutes = (date: Date) => date.getHours() * 60 + date.getMinutes()
  const sunrise = minutes(new Date(weather.sunrise))
  const sunset = minutes(new Date(weather.sunset))
  const now = minutes(at)
  return now >= sunrise && now < sunset
}

function dayName(date: Date, now: Date): string {
  if (sameDay(date, now)) return 'Today'
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (sameDay(date, tomorrow)) return 'Tomorrow'
  return date.toLocaleDateString('en-US', { weekday: 'long' })
}

function Hourly({ weather }: { weather: WeatherState }) {
  const hours = weather.hourly.slice(0, 12)
  if (hours.length === 0) return <div className="grow center s">No hourly forecast yet</div>
  const temps = hours.map((hour) => hour.tempF)
  const low = Math.min(...temps)
  const range = Math.max(1, Math.max(...temps) - low)
  return (
    <div className="fc-hours" style={{ gridTemplateColumns: `repeat(${hours.length}, 1fr)` }}>
      {hours.map((hour) => {
        const at = new Date(hour.time)
        return (
          <div key={hour.time} className={hour.precipChance >= 40 ? 'wet' : undefined}>
            <span className="fc-when">{formatHour(at)}</span>
            <span className="emoji fc-icon">{weatherIcon(hour.code, inDaylight(weather, at))}</span>
            <b>{Math.round(hour.tempF)}°</b>
            <i style={{ height: 60 + ((hour.tempF - low) / range) * 300 }} />
            <span className="fc-rain">
              {hour.precipChance >= 20 ? `${hour.precipChance}%` : ''}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function Daily({ weather, now }: { weather: WeatherState; now: Date }) {
  const days = weather.daily.slice(0, 7)
  if (days.length === 0) return <div className="grow center s">No daily forecast yet</div>
  // Every day's bar sits on the same scale, from the week's coldest low to its warmest high.
  const coldest = Math.min(...days.map((day) => day.lowF))
  const span = Math.max(1, Math.max(...days.map((day) => day.highF)) - coldest)
  return (
    <div className="fc-days list">
      {days.map((day) => (
        <div key={day.date}>
          <div className="t">{dayName(dayOf(day), now)}</div>
          <span className="emoji fc-icon">{weatherIcon(day.code)}</span>
          <div className="s">{day.condition}</div>
          <b className="fc-low">{Math.round(day.lowF)}°</b>
          <div className="fc-range">
            <i
              style={{
                left: `${((day.lowF - coldest) / span) * 100}%`,
                width: `${Math.max(4, ((day.highF - day.lowF) / span) * 100)}%`,
              }}
            />
          </div>
          <b>{Math.round(day.highF)}°</b>
        </div>
      ))}
    </div>
  )
}

export function WeatherScreen({ home }: { home: HomeState }) {
  useTick(60_000)
  const now = displayNow()
  const [view, setView] = useState<ForecastView>('hourly')
  const { weather } = home
  const outlook = outlookFor(weather, now)
  const wear = outlook ? wearFor(outlook) : []

  return (
    <div
      className="grid"
      style={{
        gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)',
        gridTemplateRows: 'minmax(0, 1fr) minmax(0, 1.25fr)',
      }}
    >
      <Card kind="weather">
        <Label aside={weather.current.condition}>Now</Label>
        <div className="row grow" style={{ gap: 24 }}>
          <span className="emoji" style={{ fontSize: 120, lineHeight: 1 }}>
            {weatherIcon(weather.current.code, inDaylight(weather, now))}
          </span>
          <div className="big" style={{ fontSize: 150 }}>
            {Math.round(weather.current.tempF)}°
          </div>
        </div>
        <div className="t wrap">{weather.headline}</div>
        <div className="s" style={{ marginTop: 8 }}>
          Sunrise {formatTime(new Date(weather.sunrise))} · Sunset{' '}
          {formatTime(new Date(weather.sunset))}
        </div>
      </Card>

      <Card kind="tomorrow" className="h2">
        <div className="row between">
          <div className="label">
            <span>Forecast</span>
          </div>
          <div className="row" style={{ gap: 10 }}>
            <Press
              className={view === 'hourly' ? 'pill on' : 'pill'}
              pressed={view === 'hourly'}
              onPress={() => setView('hourly')}
            >
              Hourly
            </Press>
            <Press
              className={view === 'daily' ? 'pill on' : 'pill'}
              pressed={view === 'daily'}
              onPress={() => setView('daily')}
            >
              7 days
            </Press>
          </div>
        </div>
        {view === 'hourly' ? <Hourly weather={weather} /> : <Daily weather={weather} now={now} />}
      </Card>

      <Card kind="climate">
        <Label aside={outlook ? `${outlook.lowF}° to ${outlook.highF}°` : null}>
          {outlook?.when === 'tomorrow' ? 'Wear tomorrow' : 'Wear today'}
        </Label>
        <div className="wear grow">
          {wear.map((item) => (
            <div key={item.id}>
              <span className="emoji">{item.icon}</span>
              <div className="t">{item.name}</div>
              <div className="s">{item.why}</div>
            </div>
          ))}
          {wear.length === 0 && <div className="s">No forecast to go on yet</div>}
        </div>
      </Card>
    </div>
  )
}
