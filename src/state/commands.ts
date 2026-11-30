import type { MediaAction, RoomCommand } from '../api/types.ts'
import { inDemo } from './connection.ts'
import { demoPlaylist } from './mock.ts'
import { applyCommand, type Command } from './reducers.ts'
import { useStore } from './store.ts'

/** The REST call for a command (see the list in api/types.ts). */
export function requestFor(command: Command): {
  method: 'POST' | 'DELETE'
  path: string
  body?: unknown
} {
  switch (command.type) {
    case 'room':
      return {
        method: 'POST',
        path: `/api/lights/rooms/${encodeURIComponent(command.id)}`,
        body: command.command,
      }
    case 'allLights':
      return { method: 'POST', path: '/api/lights/all', body: { on: command.on } }
    case 'plug':
      return {
        method: 'POST',
        path: `/api/plugs/${encodeURIComponent(command.id)}`,
        body: { on: command.on },
      }
    case 'media':
      return { method: 'POST', path: `/api/media/${command.action}` }
    case 'volume':
      return { method: 'POST', path: '/api/media/volume', body: { volume: command.volume } }
    case 'device':
      return { method: 'POST', path: '/api/media/device', body: { deviceId: command.deviceId } }
    case 'climate':
      return { method: 'POST', path: '/api/climate', body: { targetF: command.targetF } }
    case 'addTimer':
      return {
        method: 'POST',
        path: '/api/timers',
        body: { label: command.label, durationSec: command.durationSec },
      }
    case 'removeTimer':
      return { method: 'DELETE', path: `/api/timers/${encodeURIComponent(command.id)}` }
    case 'routine':
      return { method: 'POST', path: `/api/routines/${encodeURIComponent(command.id)}/run` }
  }
}

/**
 * Does something to the house. The screen changes at once, as if the command had already worked;
 * the backend's push then confirms it. If the call fails, the screen goes back to how it was.
 */
export function send(command: Command): void {
  const { home, setHome } = useStore.getState()
  if (!home) return
  const demo = inDemo()
  // A routine's effects are the backend's to decide, so only the demo applies them locally. A new
  // timer is also left to the push, which carries the real id.
  const optimistic = demo || (command.type !== 'routine' && command.type !== 'addTimer')
  const applied = optimistic
    ? applyCommand(home, command, { now: new Date(), playlist: demo ? demoPlaylist : undefined })
    : home
  if (optimistic) setHome(applied)
  if (demo) return

  const { method, path, body } = requestFor(command)
  fetch(path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
    .then((response) => {
      if (!response.ok) throw new Error(`${method} ${path} returned ${response.status}`)
    })
    .catch((error: unknown) => {
      console.error(error)
      // Undo only if nothing else has changed that part of the screen since; otherwise newer state wins.
      const current = useStore.getState().home
      const slice = sliceOf(command)
      if (optimistic && current && slice && current[slice] === applied[slice]) {
        useStore.getState().setSlice(slice, home[slice])
      }
    })
}

function sliceOf(command: Command) {
  switch (command.type) {
    case 'room':
    case 'allLights':
      return 'lights' as const
    case 'plug':
      return 'plugs' as const
    case 'media':
    case 'volume':
    case 'device':
      return 'media' as const
    case 'climate':
      return 'climate' as const
    case 'removeTimer':
      return 'timers' as const
    default:
      return null
  }
}

export const house = {
  room: (id: string, command: RoomCommand) => send({ type: 'room', id, command }),
  allLights: (on: boolean) => send({ type: 'allLights', on }),
  plug: (id: string, on: boolean) => send({ type: 'plug', id, on }),
  media: (action: MediaAction) => send({ type: 'media', action }),
  volume: (volume: number) => send({ type: 'volume', volume }),
  device: (deviceId: string) => send({ type: 'device', deviceId }),
  climate: (targetF: number) => send({ type: 'climate', targetF }),
  addTimer: (label: string, durationSec: number) =>
    send({ type: 'addTimer', id: `local-${Date.now()}`, label, durationSec }),
  removeTimer: (id: string) => send({ type: 'removeTimer', id }),
  routine: (id: string) => send({ type: 'routine', id }),
}
