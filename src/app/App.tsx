import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import {
  HomeIcon,
  LightIcon,
  MoreIcon,
  MusicIcon,
  TrafficIcon,
  TriviaIcon,
  WeatherIcon,
} from '../components/icons.tsx'
import { Press } from '../components/ui.tsx'
import { HomeScreen } from '../screens/home/HomeScreen.tsx'
import { IdleScreen } from '../screens/IdleScreen.tsx'
import { periodFor } from '../screens/home/layout.ts'
import { LightsScreen } from '../screens/LightsScreen.tsx'
import { MoreScreen } from '../screens/MoreScreen.tsx'
import { MusicScreen } from '../screens/MusicScreen.tsx'
import { TrafficScreen } from '../screens/TrafficScreen.tsx'
import { TriviaScreen } from '../screens/TriviaScreen.tsx'
import { WeatherScreen } from '../screens/WeatherScreen.tsx'
import { displayNow } from '../state/clock.ts'
import { connect } from '../state/connection.ts'
import { useIdle } from '../state/idle.ts'
import { useStore, type ScreenName } from '../state/store.ts'

const STAGE = { width: 1920, height: 1080 }
const CLEAN_SECONDS = 30

const NAV: { id: ScreenName; name: string; icon: ReactNode }[] = [
  { id: 'home', name: 'Home', icon: <HomeIcon /> },
  { id: 'lights', name: 'Lights', icon: <LightIcon /> },
  { id: 'music', name: 'Music', icon: <MusicIcon /> },
  { id: 'weather', name: 'Weather', icon: <WeatherIcon /> },
  { id: 'traffic', name: 'Traffic', icon: <TrafficIcon /> },
  { id: 'trivia', name: 'Trivia', icon: <TriviaIcon /> },
  { id: 'more', name: 'More', icon: <MoreIcon /> },
]

/** The stage is always 1920x1080; this is how much to shrink or grow it to fit the window. */
function useStageScale(): number {
  const measure = () => Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height)
  const [scale, setScale] = useState(measure)
  useEffect(() => {
    // Watching the page itself (not just window resizes) also catches a kiosk browser that
    // starts with no size and is given one a moment later.
    const observer = new ResizeObserver(() => setScale(measure()))
    observer.observe(document.documentElement)
    return () => observer.disconnect()
  }, [])
  return scale
}

/** Counts down from 30 while a full-screen layer swallows every touch. */
function useScreenClean() {
  const [secondsLeft, setSecondsLeft] = useState(0)
  useEffect(() => {
    if (secondsLeft <= 0) return
    const id = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000)
    return () => clearTimeout(id)
  }, [secondsLeft])
  return { secondsLeft, start: () => setSecondsLeft(CLEAN_SECONDS) }
}

export function App() {
  const home = useStore((store) => store.home)
  const connection = useStore((store) => store.connection)
  const theme = useStore((store) => store.theme)
  const screen = useStore((store) => store.screen)
  const setScreen = useStore((store) => store.setScreen)
  const scale = useStageScale()
  const clean = useScreenClean()
  const idle = useIdle()

  useEffect(() => connect(), [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const night = screen === 'home' && periodFor(displayNow()) === 'night'

  return (
    <div
      className={night ? 'stage night' : 'stage'}
      style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
    >
      <nav className="rail">
        {NAV.map((item) => (
          <Press key={item.id} current={screen === item.id} onPress={() => setScreen(item.id)}>
            {item.icon}
            {item.name}
          </Press>
        ))}
      </nav>

      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={screen}
          className="screen"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          {!home ? (
            <div className="grow center t">Connecting to the house…</div>
          ) : screen === 'home' ? (
            <HomeScreen home={home} />
          ) : screen === 'lights' ? (
            <LightsScreen home={home} />
          ) : screen === 'music' ? (
            <MusicScreen home={home} />
          ) : screen === 'weather' ? (
            <WeatherScreen home={home} />
          ) : screen === 'traffic' ? (
            <TrafficScreen home={home} />
          ) : screen === 'trivia' ? (
            <TriviaScreen />
          ) : (
            <MoreScreen home={home} onClean={clean.start} />
          )}
        </motion.main>
      </AnimatePresence>

      {connection === 'demo' && <div className="badge">Demo data</div>}
      {connection === 'reconnecting' && <div className="badge">Reconnecting…</div>}

      <AnimatePresence>
        {idle.idle && home && (
          <IdleScreen
            home={home}
            onWake={() => {
              idle.wake()
              setScreen('home')
            }}
          />
        )}
      </AnimatePresence>

      {clean.secondsLeft > 0 && (
        <div className="overlay">
          <div>
            <div className="clock">{clean.secondsLeft}</div>
            <div className="t" style={{ fontSize: 32, marginTop: 24 }}>
              Touch is off while you clean the screen
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
