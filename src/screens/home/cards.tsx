import type { CSSProperties, ReactNode } from 'react'
import type { HomeState } from '../../api/types.ts'
import { Art, Bar, Card, Label, Press, Toggle, Transport } from '../../components/ui.tsx'
import {
  clockParts,
  formatAgo,
  formatDate,
  formatDuration,
  formatHour,
  sameDay,
} from '../../state/clock.ts'
import { house } from '../../state/commands.ts'
import { progressFraction } from '../../state/media.ts'
import { roomsOn } from '../../state/reducers.ts'
import { useStore } from '../../state/store.ts'
import { routinesFor, type CardId, type Period, type Placement } from './layout.ts'

interface CardProps {
  home: HomeState
  /** The time the panel shows (may be a `?time=` preview). */
  now: Date
  /** The real time, for things that count against the real clock: playback and timers. */
  nowMs: number
  period: Period
  place: Placement
}

function Hero({ home, now, period, place }: CardProps) {
  const { time, meridiem } = clockParts(now)
  const { commute } = home
  const leave =
    period !== 'night' && commute.active && commute.leaveBy && commute.routes[0]
      ? ` Leave by ${commute.leaveBy} for ${commute.routes[0].name}.`
      : ''
  return (
    <Card w={place.w} h={place.h}>
      <div className="clock">
        {time}
        <small>{meridiem}</small>
      </div>
      <div className="t" style={{ opacity: 0.75, marginTop: 14, fontWeight: 500, fontSize: 30 }}>
        {formatDate(now)}
      </div>
      <div className="s wrap end" style={{ fontSize: 24 }}>
        {home.weather.headline}
        {leave}
      </div>
    </Card>
  )
}

function Commute({ home, place }: CardProps) {
  const { commute } = home
  return (
    <Card kind="commute" w={place.w} h={place.h}>
      <Label aside={commute.leaveBy ? `Leave by ${commute.leaveBy}` : null}>Commute</Label>
      <div className="cols">
        {commute.routes.slice(0, 2).map((route) => (
          <div key={route.id}>
            <div className="big">
              {route.minutes}
              <small>min</small>
            </div>
            <div className="t">{route.name}</div>
            <div className="s">
              {route.delayMinutes > 0 ? `+${route.delayMinutes} min · ${route.note}` : route.note}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function Calendar({ home, now, place }: CardProps) {
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const today = home.calendar.events.filter((event) => sameDay(new Date(event.start), now))
  const next = home.calendar.events
    .filter((event) => sameDay(new Date(event.start), tomorrow))
    .sort((a, b) => a.start.localeCompare(b.start))[0]
  return (
    <Card kind="calendar" w={place.w} h={place.h}>
      <Label aside={today.length}>Today</Label>
      <div className="list grow" style={{ marginTop: 12 }}>
        {today.slice(0, 5).map((event) => (
          <div className="ev" key={event.id}>
            <time>{event.allDay ? 'All day' : clockParts(new Date(event.start)).time}</time>
            <div className="stack">
              <div className="t">{event.title}</div>
              {event.note && <div className="s">{event.note}</div>}
            </div>
          </div>
        ))}
        {today.length === 0 && (
          <div className="s" style={{ padding: '14px 0' }}>
            Nothing scheduled
          </div>
        )}
      </div>
      {next && <div className="s">Tomorrow: {next.title}</div>}
    </Card>
  )
}

function Hourly({ home, place }: CardProps) {
  const { weather } = home
  // Every other hour for the next fourteen.
  const hours = weather.hourly.filter((_, index) => index % 2 === 0).slice(0, 7)
  const temps = hours.map((hour) => hour.tempF)
  const low = Math.min(...temps)
  const range = Math.max(1, Math.max(...temps) - low)
  return (
    <Card kind="weather" w={place.w} h={place.h}>
      <Label aside={`${Math.round(weather.current.tempF)}° ${weather.current.condition}`}>
        Weather
      </Label>
      <div className="hours">
        {hours.map((hour) => (
          <div key={hour.time} className={hour.precipChance >= 40 ? 'wet' : undefined}>
            {Math.round(hour.tempF)}°
            <i style={{ height: 30 + ((hour.tempF - low) / range) * 40 }} />
            <span>{formatHour(new Date(hour.time))}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

const CLIMATE_ACTION = { heating: 'Heating', cooling: 'Cooling', idle: 'Idle' } as const

function Thermostat({ home, place }: CardProps) {
  const { climate } = home
  return (
    <Card kind="climate" w={place.w} h={place.h}>
      <Label aside={climate.mode === 'off' ? 'Off' : CLIMATE_ACTION[climate.action]}>
        Thermostat
      </Label>
      <div className="big grow" style={{ marginTop: 14 }}>
        {Math.round(climate.currentF)}°
      </div>
      <div className="row between">
        <div className="s">Set to {climate.targetF}°</div>
        <div className="row">
          <Press
            className="round"
            label="Cooler"
            onPress={() => house.climate(climate.targetF - 1)}
          >
            −
          </Press>
          <Press
            className="round"
            label="Warmer"
            onPress={() => house.climate(climate.targetF + 1)}
          >
            +
          </Press>
        </div>
      </div>
    </Card>
  )
}

const DOOR_EVENT = { person: 'Person', motion: 'Motion', ring: 'Doorbell' } as const

function Door({ home, nowMs, place }: CardProps) {
  const { door } = home
  return (
    <Card kind="door" w={place.w} h={place.h}>
      <Label>Front door</Label>
      <div
        className={door.snapshotUrl ? 'snap' : 'snap drawn'}
        style={door.snapshotUrl ? { backgroundImage: `url("${door.snapshotUrl}")` } : undefined}
      />
      <div className="s">
        {door.lastEventKind && door.lastEventAt
          ? `${DOOR_EVENT[door.lastEventKind]} · ${formatAgo(door.lastEventAt, nowMs)}`
          : 'No recent activity'}
      </div>
    </Card>
  )
}

function Lights({ home, place }: CardProps) {
  const setScreen = useStore((store) => store.setScreen)
  return (
    <Card kind="lights" w={place.w} h={place.h}>
      <Label aside={`${roomsOn(home)} on`}>Lights</Label>
      <div
        className="grow"
        style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignContent: 'center' }}
      >
        {home.lights.rooms.slice(0, 3).map((room) => (
          <Press
            key={room.id}
            className={room.on ? 'pill dotted on' : 'pill dotted'}
            onPress={() => house.room(room.id, { on: !room.on })}
          >
            {room.name.replace(/ room$/, '')}
          </Press>
        ))}
        <Press className="pill" onPress={() => setScreen('lights')}>
          All rooms
        </Press>
      </div>
    </Card>
  )
}

function activeDevice(home: HomeState): string {
  return home.media.devices.find((device) => device.active)?.name ?? 'No speaker'
}

function Music({ home, nowMs, place }: CardProps) {
  const { media } = home
  return (
    <Card kind="music" w={place.w} h={place.h}>
      <div className="row" style={{ gap: 24, flex: 1, minHeight: 0, alignItems: 'stretch' }}>
        <Art track={media.track} style={{ height: '100%' }} />
        <div className="stack" style={{ flex: 1 }}>
          <Label>{activeDevice(home)}</Label>
          <div className="t" style={{ fontSize: 30, marginTop: 12 }}>
            {media.track?.title ?? 'Nothing playing'}
          </div>
          <div className="s">{media.track?.artist ?? 'Pick something on the Music screen'}</div>
          <Bar fraction={progressFraction(media, nowMs)} style={{ margin: '16px 0' }} />
          <div className="end">
            <Transport media={media} />
          </div>
        </div>
      </div>
    </Card>
  )
}

function MusicLarge({ home, nowMs, place }: CardProps) {
  const { media } = home
  const setScreen = useStore((store) => store.setScreen)
  return (
    <Card kind="music" w={place.w} h={place.h}>
      <Label aside={activeDevice(home)}>Now playing</Label>
      <div className="row" style={{ gap: 28, flex: 1, marginTop: 16, minHeight: 0 }}>
        <Art track={media.track} style={{ width: '46%' }} />
        <div className="stack" style={{ flex: 1 }}>
          <div className="big wrap" style={{ fontSize: 46, lineHeight: 1.1 }}>
            {media.track?.title ?? 'Nothing playing'}
          </div>
          <div className="s" style={{ fontSize: 24, marginTop: 8 }}>
            {media.track?.artist ?? ''}
          </div>
          <Bar fraction={progressFraction(media, nowMs)} style={{ margin: '26px 0' }} />
          <Transport media={media} large />
        </div>
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        {media.devices.slice(0, 2).map((device) => (
          <Press
            key={device.id}
            className={device.active ? 'pill dotted on' : 'pill dotted'}
            onPress={() => house.device(device.id)}
          >
            {device.name}
          </Press>
        ))}
        <Press className="pill" onPress={() => setScreen('music')}>
          Open music
        </Press>
      </div>
    </Card>
  )
}

function Timers({ home, nowMs, place }: CardProps) {
  const timer = [...home.timers.timers].sort((a, b) => a.endsAt.localeCompare(b.endsAt))[0]
  const remaining = timer ? Math.max(0, (new Date(timer.endsAt).getTime() - nowMs) / 1000) : 0
  const ring = {
    '--p': timer ? `${(remaining / timer.durationSec) * 100}%` : '0%',
  } as CSSProperties
  return (
    <Card kind="timers" w={place.w} h={place.h}>
      <Label aside={home.timers.timers.length > 1 ? home.timers.timers.length : null}>Timers</Label>
      <div className="row grow" style={{ gap: 20 }}>
        <div className="ring" style={ring} />
        <div className="stack">
          <div className="big" style={{ fontSize: 54 }}>
            {timer ? (remaining > 0 ? formatDuration(remaining) : 'Done') : '0:00'}
          </div>
          <div className="s">{timer?.label ?? 'No timers'}</div>
        </div>
      </div>
      <Press
        className="pill"
        style={{ alignSelf: 'flex-start' }}
        onPress={() => house.addTimer('Timer', 300)}
      >
        + 5 min timer
      </Press>
    </Card>
  )
}

function routinesToShow(home: HomeState, period: Period, wide: boolean) {
  return routinesFor(period, wide)
    .map((id) => home.routines.routines.find((routine) => routine.id === id))
    .filter((routine) => routine !== undefined)
}

function Routines({ home, period, place }: CardProps) {
  const routines = routinesToShow(home, period, false)
  return (
    <Card kind="routines" w={place.w} h={place.h}>
      <Label>Routines</Label>
      <div className="grow stack" style={{ gap: 10, justifyContent: 'center' }}>
        {routines.map((routine, index) => (
          <Press
            key={routine.id}
            className={index === 0 ? 'pill primary' : 'pill'}
            onPress={() => house.routine(routine.id)}
          >
            {routine.name}
          </Press>
        ))}
      </div>
    </Card>
  )
}

function RoutinesWide({ home, period, place }: CardProps) {
  // The primary routine is listed first but sits last in the row, under the thumb.
  const [primary, ...rest] = routinesToShow(home, period, true)
  return (
    <Card kind="routines" w={place.w} h={place.h}>
      <Label>Routines</Label>
      <div className="scenes">
        {rest.map((routine) => (
          <Press key={routine.id} onPress={() => house.routine(routine.id)}>
            {routine.name}
          </Press>
        ))}
        {primary && (
          <Press className="primary" onPress={() => house.routine(primary.id)}>
            {primary.name}
          </Press>
        )}
      </div>
    </Card>
  )
}

function Rooms({ home, place }: CardProps) {
  return (
    <Card kind="lights" w={place.w} h={place.h}>
      <Label aside={`${roomsOn(home)} on`}>Lights</Label>
      <div className="list grow" style={{ marginTop: 12 }}>
        {home.lights.rooms.slice(0, 6).map((room) => {
          const scene = room.scenes.find((candidate) => candidate.id === room.activeSceneId)
          return (
            <div className="row between" key={room.id} style={{ padding: '8px 0' }}>
              <div className="stack">
                <div className="t">{room.name}</div>
                <div className="s">
                  {room.on ? `${scene ? `${scene.name} · ` : ''}${room.brightness}%` : 'Off'}
                </div>
              </div>
              <Toggle
                on={room.on}
                label={room.name}
                onChange={(on) => house.room(room.id, { on })}
              />
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function Tomorrow({ home, now, place }: CardProps) {
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const forecast = home.weather.daily[1]
  const first = home.calendar.events
    .filter((event) => !event.allDay && sameDay(new Date(event.start), tomorrow))
    .sort((a, b) => a.start.localeCompare(b.start))[0]
  const route = home.commute.routes[0]
  return (
    <Card kind="tomorrow" w={place.w} h={place.h}>
      <Label
        aside={tomorrow.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })}
      >
        Tomorrow
      </Label>
      <div className="cols">
        <div>
          <div className="big">
            {forecast ? `${Math.round(forecast.highF)}°` : '–'}
            {forecast && <small>/ {Math.round(forecast.lowF)}°</small>}
          </div>
          <div className="t">{forecast?.condition ?? 'No forecast'}</div>
          <div className="s">Sunrise {clockParts(new Date(home.weather.sunrise)).time} am</div>
        </div>
        <div>
          <div className="big">{first ? clockParts(new Date(first.start)).time : '–'}</div>
          <div className="t">{first?.title ?? 'Nothing scheduled'}</div>
          <div className="s">{route ? `Typical commute ${route.typicalMinutes} min` : ''}</div>
        </div>
      </div>
    </Card>
  )
}

const CARDS: Record<CardId, (props: CardProps) => ReactNode> = {
  hero: Hero,
  commute: Commute,
  calendar: Calendar,
  hourly: Hourly,
  thermostat: Thermostat,
  door: Door,
  lights: Lights,
  music: Music,
  musicLarge: MusicLarge,
  timers: Timers,
  routines: Routines,
  routinesWide: RoutinesWide,
  rooms: Rooms,
  tomorrow: Tomorrow,
}

export function HomeCard(props: CardProps) {
  const Component = CARDS[props.place.id]
  return <Component {...props} />
}
