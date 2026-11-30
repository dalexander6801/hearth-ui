import type { HomeState, MediaAction, MediaState, Room, RoomCommand, Track } from '../api/types.ts'
import { progressNow } from './media.ts'

/** Everything the panel can ask the house to do. Each maps to one REST call (see types.ts). */
export type Command =
  | { type: 'room'; id: string; command: RoomCommand }
  | { type: 'allLights'; on: boolean }
  | { type: 'plug'; id: string; on: boolean }
  | { type: 'media'; action: MediaAction }
  | { type: 'volume'; volume: number }
  | { type: 'device'; deviceId: string }
  | { type: 'climate'; targetF: number }
  | { type: 'addTimer'; id: string; label: string; durationSec: number }
  | { type: 'removeTimer'; id: string }
  | { type: 'routine'; id: string }

export interface ApplyContext {
  now: Date
  /** Only the demo knows what plays next; against the real backend the next track arrives as a push. */
  playlist?: Track[]
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function applyRoom(room: Room, command: RoomCommand): Room {
  let next = { ...room }
  if (command.sceneId !== undefined) {
    next = {
      ...next,
      activeSceneId: command.sceneId,
      on: true,
      lights: next.lights.map((light) => ({ ...light, on: true })),
    }
  }
  if (command.brightness !== undefined) {
    const brightness = clamp(Math.round(command.brightness), 1, 100)
    next = {
      ...next,
      brightness,
      on: true,
      lights: next.lights.map((light) => ({ ...light, on: true, brightness })),
    }
  }
  if (command.on !== undefined) {
    next = {
      ...next,
      on: command.on,
      lights: next.lights.map((light) => ({ ...light, on: command.on! })),
    }
  }
  return next
}

function applyMedia(media: MediaState, action: MediaAction, context: ApplyContext): MediaState {
  const nowMs = context.now.getTime()
  const sampled = { progressMs: progressNow(media, nowMs), progressAt: context.now.toISOString() }
  switch (action) {
    case 'play':
      return { ...media, ...sampled, isPlaying: media.track !== null }
    case 'pause':
      return { ...media, ...sampled, isPlaying: false }
    case 'next':
    case 'previous': {
      const restart = { ...media, progressMs: 0, progressAt: sampled.progressAt }
      const playlist = context.playlist
      if (!playlist?.length) return restart
      // Like every player: "previous" restarts the track unless it has only just begun.
      if (action === 'previous' && sampled.progressMs > 3000) return restart
      const index = playlist.findIndex((track) => track.title === media.track?.title)
      const step = action === 'next' ? 1 : -1
      const track = playlist[(index + step + playlist.length) % playlist.length]
      return { ...restart, track, isPlaying: true }
    }
  }
}

/** What each built-in demo routine does. The real ones live in hearth-services. */
function applyRoutine(state: HomeState, id: string, context: ApplyContext): HomeState {
  const allLights = (on: boolean) => applyCommand(state, { type: 'allLights', on }, context)
  switch (id) {
    case 'all-off':
    case 'leaving':
      return allLights(false)
    case 'good-morning':
      return allLights(true)
    case 'goodnight': {
      const dark = allLights(false)
      return {
        ...dark,
        plugs: {
          plugs: dark.plugs.plugs.map((plug) => ({
            ...plug,
            on: false,
            watts: plug.watts === null ? null : 0,
          })),
        },
        media: applyMedia(dark.media, 'pause', context),
      }
    }
    default: {
      // Scene-style routines (dinner, movie, relax): recall the scene of that name where a room has one.
      const rooms = state.lights.rooms.map((room) => {
        const scene = room.scenes.find((candidate) => candidate.id.endsWith(`-${id}`))
        return scene ? applyRoom(room, { sceneId: scene.id }) : room
      })
      return { ...state, lights: { rooms } }
    }
  }
}

/**
 * The state after a command, assuming it succeeds. Used twice: to update the screen the moment a
 * control is touched (the backend's push then confirms or corrects it), and as the whole "house"
 * in demo mode.
 */
export function applyCommand(state: HomeState, command: Command, context: ApplyContext): HomeState {
  switch (command.type) {
    case 'room':
      return {
        ...state,
        lights: {
          rooms: state.lights.rooms.map((room) =>
            room.id === command.id ? applyRoom(room, command.command) : room,
          ),
        },
      }
    case 'allLights':
      return {
        ...state,
        lights: { rooms: state.lights.rooms.map((room) => applyRoom(room, { on: command.on })) },
      }
    case 'plug':
      return {
        ...state,
        plugs: {
          plugs: state.plugs.plugs.map((plug) =>
            plug.id === command.id
              ? {
                  ...plug,
                  on: command.on,
                  watts: plug.watts === null ? null : command.on ? plug.watts : 0,
                }
              : plug,
          ),
        },
      }
    case 'media':
      return { ...state, media: applyMedia(state.media, command.action, context) }
    case 'volume':
      return {
        ...state,
        media: { ...state.media, volume: clamp(Math.round(command.volume), 0, 100) },
      }
    case 'device':
      return {
        ...state,
        media: {
          ...state.media,
          devices: state.media.devices.map((device) => ({
            ...device,
            active: device.id === command.deviceId,
          })),
        },
      }
    case 'climate':
      return applyClimate(state, clamp(Math.round(command.targetF), 50, 90))
    case 'addTimer':
      return {
        ...state,
        timers: {
          timers: [
            ...state.timers.timers,
            {
              id: command.id,
              label: command.label,
              durationSec: command.durationSec,
              endsAt: new Date(context.now.getTime() + command.durationSec * 1000).toISOString(),
            },
          ],
        },
      }
    case 'removeTimer':
      return {
        ...state,
        timers: { timers: state.timers.timers.filter((timer) => timer.id !== command.id) },
      }
    case 'routine':
      return applyRoutine(state, command.id, context)
  }
}

function applyClimate(state: HomeState, targetF: number): HomeState {
  const { currentF, mode } = state.climate
  const action =
    mode === 'heat' && targetF > currentF
      ? 'heating'
      : mode === 'cool' && targetF < currentF
        ? 'cooling'
        : 'idle'
  return { ...state, climate: { ...state.climate, targetF, action } }
}

/** How many rooms have a light on. */
export function roomsOn(state: HomeState): number {
  return state.lights.rooms.filter((room) => room.on).length
}
