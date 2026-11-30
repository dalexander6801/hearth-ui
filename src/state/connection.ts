import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from '@microsoft/signalr'
import type { HomeState, SliceName } from '../api/types.ts'
import { displayNow } from './clock.ts'
import { progressNow } from './media.ts'
import { createDemoState, demoPlaylist } from './mock.ts'
import { applyCommand } from './reducers.ts'
import { useStore } from './store.ts'

/** How long the panel waits for hearth-services before showing demo data instead. */
const FALLBACK_AFTER_MS = 3000
const RETRY_EVERY_MS = 10_000

let demoTimer: ReturnType<typeof setInterval> | undefined

/** True when the page was asked for demo data outright (`?mock` or VITE_MOCK=1). */
export function demoRequested(): boolean {
  return import.meta.env.VITE_MOCK === '1' || new URLSearchParams(location.search).has('mock')
}

export function inDemo(): boolean {
  return useStore.getState().connection === 'demo'
}

function startDemo() {
  const store = useStore.getState()
  store.setHome(createDemoState(displayNow()))
  store.setConnection('demo')
  clearInterval(demoTimer)
  // The demo house's only moving parts: tracks end and the next one starts; timers run out.
  demoTimer = setInterval(() => {
    const { home, setHome } = useStore.getState()
    if (!home) return
    const now = new Date()
    let next = home
    const { media } = home
    if (
      media.isPlaying &&
      media.track &&
      progressNow(media, now.getTime()) >= media.track.durationMs
    ) {
      next = applyCommand(next, { type: 'media', action: 'next' }, { now, playlist: demoPlaylist })
    }
    const running = next.timers.timers.filter(
      (timer) => new Date(timer.endsAt).getTime() > now.getTime() - 5000,
    )
    if (running.length !== next.timers.timers.length)
      next = { ...next, timers: { timers: running } }
    if (next !== home) setHome(next)
  }, 1000)
}

function stopDemo() {
  clearInterval(demoTimer)
  demoTimer = undefined
}

async function loadSnapshot(hub: HubConnection) {
  const home = await hub.invoke<HomeState>('GetState')
  stopDemo()
  useStore.getState().setHome(home)
  useStore.getState().setConnection('live')
}

/**
 * Connects the store to the house. Call once at startup. Resolves to a function that disconnects.
 * If hearth-services isn't reachable the panel shows demo data and keeps trying in the background.
 */
export function connect(): () => void {
  if (demoRequested()) {
    startDemo()
    return stopDemo
  }

  const hub = new HubConnectionBuilder()
    .withUrl('/hub/home')
    .withAutomaticReconnect({ nextRetryDelayInMilliseconds: () => 2000 })
    .configureLogging(LogLevel.Error)
    .build()

  hub.on('sliceChanged', <K extends SliceName>(name: K, value: HomeState[K]) => {
    if (!inDemo()) useStore.getState().setSlice(name, value)
  })
  hub.onreconnecting(() => useStore.getState().setConnection('reconnecting'))
  // Pushes were missed while disconnected, so start again from a full snapshot.
  hub.onreconnected(() => void loadSnapshot(hub).catch(() => undefined))

  let stopped = false
  let retry: ReturnType<typeof setTimeout> | undefined

  const attempt = async () => {
    if (stopped || hub.state !== HubConnectionState.Disconnected) return
    try {
      await hub.start()
      await loadSnapshot(hub)
    } catch {
      if (!stopped) retry = setTimeout(() => void attempt(), RETRY_EVERY_MS)
    }
  }
  // Once started, automatic reconnect covers drops; a close means it gave up, so start over.
  hub.onclose(() => {
    if (!stopped) retry = setTimeout(() => void attempt(), RETRY_EVERY_MS)
  })

  void attempt()
  const fallback = setTimeout(() => {
    if (useStore.getState().connection === 'connecting') startDemo()
  }, FALLBACK_AFTER_MS)

  return () => {
    stopped = true
    clearTimeout(fallback)
    clearTimeout(retry)
    stopDemo()
    void hub.stop()
  }
}
