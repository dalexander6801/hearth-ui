import { motion } from 'motion/react'
import type { HomeState } from '../api/types.ts'
import { periodFor } from './home/layout.ts'
import { clockParts, displayNow, formatDate, formatDuration, useTick } from '../state/clock.ts'
import { nextEvent, pixelShift } from '../state/idle.ts'

/**
 * Shown after a couple of minutes without a touch: the time, the weather, what's next. Readable
 * from across the room, and dimmer at night. The touch that wakes it goes no further.
 */
export function IdleScreen({ home, onWake }: { home: HomeState; onWake: () => void }) {
  const nowMs = useTick(1000)
  const now = displayNow()
  const { time, meridiem } = clockParts(now)
  const { x, y } = pixelShift(nowMs)
  const today = home.weather.daily[0]
  const upcoming = nextEvent(home.calendar.events, now)
  const timer = [...home.timers.timers].sort((a, b) => a.endsAt.localeCompare(b.endsAt))[0]
  const timerLeft = timer ? Math.max(0, (new Date(timer.endsAt).getTime() - nowMs) / 1000) : 0
  const track = home.media.isPlaying ? home.media.track : null

  return (
    <motion.div
      className={periodFor(now) === 'night' ? 'idle night' : 'idle'}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      onPointerDown={(event) => {
        event.stopPropagation()
        event.preventDefault()
        onWake()
      }}
    >
      <div className="idle-body" style={{ transform: `translate(${x}px, ${y}px)` }}>
        <div className="clock">
          {time}
          <small>{meridiem}</small>
        </div>
        <div className="idle-date">{formatDate(now)}</div>

        <div className="idle-facts">
          <div>
            <div className="big">{Math.round(home.weather.current.tempF)}°</div>
            <div className="t">{home.weather.current.condition}</div>
            {today && (
              <div className="s">
                High {Math.round(today.highF)}° · Low {Math.round(today.lowF)}°
              </div>
            )}
          </div>
          {upcoming && (
            <div>
              <div className="big">{upcoming.when}</div>
              <div className="t">{upcoming.title}</div>
              <div className="s">
                {upcoming.day ? `${upcoming.day} · next on the calendar` : 'Next on the calendar'}
              </div>
            </div>
          )}
          {timer && (
            <div>
              <div className="big">{timerLeft > 0 ? formatDuration(timerLeft) : 'Done'}</div>
              <div className="t">{timer.label}</div>
              <div className="s">Timer</div>
            </div>
          )}
          {track && (
            <div>
              <div className="big">♪</div>
              <div className="t">{track.title}</div>
              <div className="s">{track.artist}</div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
