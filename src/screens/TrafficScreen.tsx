import { lazy, Suspense, useEffect, useState } from 'react'
import type { HomeState, MapInfo } from '../api/types.ts'
import { Card, Label } from '../components/ui.tsx'
import { formatAgo, useTick } from '../state/clock.ts'
import { useStore } from '../state/store.ts'

// The map library is large, so it loads only when the Traffic screen first opens.
const TrafficMap = lazy(() => import('./TrafficMap.tsx'))

/** Asks the backend once whether it can serve map tiles. The demo house has no map. */
function useMapInfo(): MapInfo | null {
  const demo = useStore((store) => store.connection === 'demo')
  const [info, setInfo] = useState<MapInfo | null>(null)
  useEffect(() => {
    if (demo) return
    let cancelled = false
    fetch('/api/map')
      .then((response) => (response.ok ? (response.json() as Promise<MapInfo>) : null))
      .then((answer) => {
        if (!cancelled) setInfo(answer)
      })
      .catch(() => {
        // No map; the placeholder stays.
      })
    return () => {
      cancelled = true
    }
  }, [demo])
  return demo ? null : info
}

export function TrafficScreen({ home }: { home: HomeState }) {
  const nowMs = useTick(30_000)
  const { commute } = home
  const map = useMapInfo()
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
        {map?.available ? (
          <Suspense fallback={<div className="grow" />}>
            <TrafficMap routes={commute.routes} center={map.center} />
          </Suspense>
        ) : (
          <div className="grow center" style={{ textAlign: 'center' }}>
            <div>
              <div className="t wrap" style={{ fontSize: 34 }}>
                No live map
              </div>
              <div className="s wrap" style={{ marginTop: 10, fontSize: 22 }}>
                The traffic map appears once hearth-services has a TomTom key.
              </div>
            </div>
          </div>
        )}
        {commute.leaveBy && <div className="t">Leave by {commute.leaveBy}</div>}
      </Card>
    </div>
  )
}
