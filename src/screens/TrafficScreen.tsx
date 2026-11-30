import type { HomeState } from '../api/types.ts'
import { Card, Label } from '../components/ui.tsx'
import { formatAgo, useTick } from '../state/clock.ts'

export function TrafficScreen({ home }: { home: HomeState }) {
  const nowMs = useTick(30_000)
  const { commute } = home
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.6fr)' }}>
      <div className="stack" style={{ gap: 20 }}>
        {commute.routes.map((route) => (
          <Card kind="commute" key={route.id} className="grow">
            <Label aside={route.delayMinutes > 0 ? `+${route.delayMinutes} min` : 'On time'}>
              {route.name}
            </Label>
            <div className="big grow" style={{ marginTop: 16, fontSize: 110 }}>
              {route.minutes}
              <small>min</small>
            </div>
            <div className="t">{route.note}</div>
            <div className="s">Typically {route.typicalMinutes} min</div>
          </Card>
        ))}
        {commute.routes.length === 0 && (
          <Card kind="commute" className="grow">
            <Label>Commute</Label>
            <div className="s wrap" style={{ marginTop: 16 }}>
              No destinations yet. Add them in the hearth-services settings.
            </div>
          </Card>
        )}
      </div>
      <Card kind="traffic">
        <Label aside={`Updated ${formatAgo(commute.updatedAt, nowMs)}`}>Map</Label>
        <div className="grow center" style={{ textAlign: 'center' }}>
          <div>
            <div className="t wrap" style={{ fontSize: 34 }}>
              The live traffic map goes here
            </div>
            <div className="s wrap" style={{ marginTop: 10, fontSize: 22 }}>
              It arrives with the TomTom key: routes and traffic flow drawn on a map styled to match
              the theme.
            </div>
          </div>
        </div>
        {commute.leaveBy && <div className="t">Leave by {commute.leaveBy}</div>}
      </Card>
    </div>
  )
}
