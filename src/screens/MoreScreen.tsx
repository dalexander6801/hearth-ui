import type { HomeState, IntegrationStatus } from '../api/types.ts'
import { Card, Label, Press } from '../components/ui.tsx'
import { clockParts, displayNow, formatDuration, sameDay, useTick } from '../state/clock.ts'
import { house } from '../state/commands.ts'
import { useStore, type ThemeName } from '../state/store.ts'

const STATUS: Record<IntegrationStatus, string> = {
  ok: 'Connected',
  simulated: 'Demo data',
  degraded: 'Having trouble',
  offline: 'Offline',
  notConfigured: 'Not set up',
}
const THEMES: { id: ThemeName; name: string }[] = [
  { id: 'dusk', name: 'Dusk' },
  { id: 'loam', name: 'Loam' },
]
const TIMER_PRESETS = [1, 5, 10, 15, 30]

export function MoreScreen({ home, onClean }: { home: HomeState; onClean: () => void }) {
  const nowMs = useTick(1000)
  const now = displayNow()
  const theme = useStore((store) => store.theme)
  const setTheme = useStore((store) => store.setTheme)
  const connection = useStore((store) => store.connection)
  const upcoming = home.calendar.events
    .filter((event) => new Date(event.end).getTime() >= now.getTime())
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 6)

  return (
    <div
      className="grid"
      style={{
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gridTemplateRows: 'minmax(0, 1.5fr) minmax(0, 1fr)',
      }}
    >
      <Card kind="timers">
        <Label aside={home.timers.timers.length}>Timers</Label>
        <div className="list grow" style={{ marginTop: 12 }}>
          {home.timers.timers.map((timer) => {
            const remaining = Math.max(0, (new Date(timer.endsAt).getTime() - nowMs) / 1000)
            return (
              <div className="row between" key={timer.id} style={{ padding: '8px 0' }}>
                <div className="stack">
                  <div className="big" style={{ fontSize: 44 }}>
                    {remaining > 0 ? formatDuration(remaining) : 'Done'}
                  </div>
                  <div className="s">{timer.label}</div>
                </div>
                <Press className="pill" onPress={() => house.removeTimer(timer.id)}>
                  Cancel
                </Press>
              </div>
            )
          })}
          {home.timers.timers.length === 0 && (
            <div className="s" style={{ padding: '14px 0' }}>
              No timers running
            </div>
          )}
        </div>
        <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
          {TIMER_PRESETS.map((minutes) => (
            <Press
              key={minutes}
              className="pill"
              onPress={() => house.addTimer(`${minutes} min`, minutes * 60)}
            >
              {minutes} min
            </Press>
          ))}
        </div>
      </Card>

      <Card kind="calendar">
        <Label aside={upcoming.length}>Coming up</Label>
        <div className="list grow" style={{ marginTop: 12 }}>
          {upcoming.map((event) => {
            const start = new Date(event.start)
            return (
              <div className="ev" key={event.id} style={{ gridTemplateColumns: '120px 1fr' }}>
                <time>
                  {sameDay(start, now)
                    ? ''
                    : `${start.toLocaleDateString('en-US', { weekday: 'short' })} `}
                  {event.allDay ? 'All day' : clockParts(start).time}
                </time>
                <div className="stack">
                  <div className="t">{event.title}</div>
                  {event.note && <div className="s">{event.note}</div>}
                </div>
              </div>
            )
          })}
          {upcoming.length === 0 && (
            <div className="s" style={{ padding: '14px 0' }}>
              Nothing coming up
            </div>
          )}
        </div>
      </Card>

      <Card kind="system" className="h2">
        <Label aside={home.system.version}>System</Label>
        <div className="list grow" style={{ marginTop: 12 }}>
          <div className="row" style={{ padding: '14px 0' }}>
            <span
              className={
                connection === 'live'
                  ? 'dot ok'
                  : connection === 'demo'
                    ? 'dot simulated'
                    : 'dot degraded'
              }
            />
            <div className="stack">
              <div className="t">Hearth services</div>
              <div className="s">
                {connection === 'live'
                  ? 'Connected'
                  : connection === 'demo'
                    ? 'Not reachable · showing demo data'
                    : 'Connecting'}
              </div>
            </div>
          </div>
          {home.system.integrations.map((integration) => (
            <div className="row" key={integration.id} style={{ padding: '14px 0' }}>
              <span className={`dot ${integration.status}`} />
              <div className="stack">
                <div className="t">{integration.name}</div>
                <div className="s">{integration.detail ?? STATUS[integration.status]}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card kind="routines">
        <Label>Appearance</Label>
        <div className="row grow">
          {THEMES.map((option) => (
            <Press
              key={option.id}
              className={theme === option.id ? 'pill on' : 'pill'}
              style={{ flex: 1, minHeight: 84, fontSize: 26 }}
              onPress={() => setTheme(option.id)}
            >
              {option.name}
            </Press>
          ))}
        </div>
        <div className="s wrap">
          Dusk gives each card its own colour. Loam keeps one material and colours the numbers.
        </div>
      </Card>

      <Card kind="plugs">
        <Label>Screen</Label>
        <div className="grow center">
          <Press
            className="pill primary"
            style={{ minHeight: 84, fontSize: 26, padding: '0 36px' }}
            onPress={onClean}
          >
            Clean the screen
          </Press>
        </div>
        <div className="s wrap">Ignores every touch for 30 seconds so you can wipe the glass.</div>
      </Card>
    </div>
  )
}
