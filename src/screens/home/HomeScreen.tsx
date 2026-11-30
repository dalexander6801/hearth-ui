import type { HomeState } from '../../api/types.ts'
import { displayNow, useTick } from '../../state/clock.ts'
import { HomeCard } from './cards.tsx'
import { layoutFor, periodFor } from './layout.ts'

export function HomeScreen({ home }: { home: HomeState }) {
  const nowMs = useTick(1000)
  const now = displayNow()
  const period = periodFor(now)
  return (
    <div className="board">
      {layoutFor(now, home).map((place) => (
        <HomeCard
          key={place.id}
          home={home}
          now={now}
          nowMs={nowMs}
          period={period}
          place={place}
        />
      ))}
    </div>
  )
}
