import { describe, expect, it } from 'vitest'
import { requestFor } from '../src/state/commands.ts'
import { createDemoState, demoPlaylist } from '../src/state/mock.ts'
import { applyCommand, roomsOn, type Command } from '../src/state/reducers.ts'

const now = new Date(2026, 10, 30, 19, 42)
const start = () => createDemoState(now)
const apply = (command: Command, state = start()) =>
  applyCommand(state, command, { now, playlist: demoPlaylist })
const room = (state: ReturnType<typeof start>, id: string) =>
  state.lights.rooms.find((r) => r.id === id)!

describe('lights', () => {
  it('turns a room and all of its lights off', () => {
    const after = room(apply({ type: 'room', id: 'living', command: { on: false } }), 'living')
    expect(after.on).toBe(false)
    expect(after.lights.every((light) => !light.on)).toBe(true)
  })

  it('setting brightness turns the room on', () => {
    const after = room(
      apply({ type: 'room', id: 'bedroom', command: { brightness: 30 } }),
      'bedroom',
    )
    expect(after).toMatchObject({ on: true, brightness: 30 })
    expect(after.lights.every((light) => light.on && light.brightness === 30)).toBe(true)
  })

  it('keeps brightness between 1 and 100', () => {
    expect(
      room(apply({ type: 'room', id: 'office', command: { brightness: 0 } }), 'office').brightness,
    ).toBe(1)
    expect(
      room(apply({ type: 'room', id: 'office', command: { brightness: 250 } }), 'office')
        .brightness,
    ).toBe(100)
  })

  it('recalling a scene turns the room on and remembers the scene', () => {
    const after = room(
      apply({ type: 'room', id: 'bedroom', command: { sceneId: 'bedroom-relax' } }),
      'bedroom',
    )
    expect(after).toMatchObject({ on: true, activeSceneId: 'bedroom-relax' })
  })

  it('leaves the other rooms alone', () => {
    const before = start()
    const after = apply({ type: 'room', id: 'living', command: { on: false } }, before)
    expect(room(after, 'kitchen')).toBe(room(before, 'kitchen'))
  })

  it('all off darkens every room', () => {
    expect(roomsOn(apply({ type: 'allLights', on: false }))).toBe(0)
  })
})

describe('plugs', () => {
  it('switches one plug and zeroes its power reading when off', () => {
    const before = createDemoState(new Date(2026, 10, 30, 7, 42))
    const after = apply({ type: 'plug', id: 'coffee', on: false }, before)
    expect(after.plugs.plugs.find((plug) => plug.id === 'coffee')).toMatchObject({
      on: false,
      watts: 0,
    })
  })
})

describe('media', () => {
  it('pausing freezes the position where it had got to', () => {
    const before = start()
    const later = new Date(new Date(before.media.progressAt).getTime() + 4_000)
    const after = applyCommand(before, { type: 'media', action: 'pause' }, { now: later })
    expect(after.media.isPlaying).toBe(false)
    expect(after.media.progressMs).toBe(before.media.progressMs + 4_000)
  })

  it('next moves to the following track in the demo playlist and wraps at the end', () => {
    let state = start()
    const first = demoPlaylist.findIndex((track) => track.title === state.media.track?.title)
    for (let step = 1; step <= demoPlaylist.length; step++) {
      state = apply({ type: 'media', action: 'next' }, state)
      expect(state.media.track).toBe(demoPlaylist[(first + step) % demoPlaylist.length])
      expect(state.media.progressMs).toBe(0)
    }
  })

  it('previous restarts a track that is well under way', () => {
    const before = start()
    const after = apply({ type: 'media', action: 'previous' }, before)
    expect(after.media.track).toBe(before.media.track)
    expect(after.media.progressMs).toBe(0)
  })

  it('without a playlist, next only resets the position and waits for the backend', () => {
    const before = start()
    const after = applyCommand(before, { type: 'media', action: 'next' }, { now })
    expect(after.media.track).toBe(before.media.track)
    expect(after.media.progressMs).toBe(0)
  })

  it('keeps volume between 0 and 100', () => {
    expect(apply({ type: 'volume', volume: 140 }).media.volume).toBe(100)
    expect(apply({ type: 'volume', volume: -5 }).media.volume).toBe(0)
  })

  it('switching speakers leaves exactly one active', () => {
    const devices = apply({ type: 'device', deviceId: 'bedroom' }).media.devices
    expect(devices.filter((device) => device.active).map((device) => device.id)).toEqual([
      'bedroom',
    ])
  })
})

describe('climate', () => {
  it('heats when the target is above the room and idles when it is not', () => {
    expect(apply({ type: 'climate', targetF: 72 }).climate).toMatchObject({
      targetF: 72,
      action: 'heating',
    })
    expect(apply({ type: 'climate', targetF: 66 }).climate).toMatchObject({
      targetF: 66,
      action: 'idle',
    })
  })
})

describe('timers', () => {
  it('adds a timer that ends its duration from now, and removes it again', () => {
    const added = apply({ type: 'addTimer', id: 't1', label: 'Eggs', durationSec: 420 })
    const timer = added.timers.timers.find((candidate) => candidate.id === 't1')!
    expect(new Date(timer.endsAt).getTime()).toBe(now.getTime() + 420_000)
    const removed = apply({ type: 'removeTimer', id: 't1' }, added)
    expect(removed.timers.timers.some((candidate) => candidate.id === 't1')).toBe(false)
  })
})

describe('demo routines', () => {
  it('Goodnight turns off the lights and plugs and pauses the music', () => {
    const after = apply({ type: 'routine', id: 'goodnight' })
    expect(roomsOn(after)).toBe(0)
    expect(after.plugs.plugs.every((plug) => !plug.on)).toBe(true)
    expect(after.media.isPlaying).toBe(false)
  })

  it('Movie recalls the Movie scene in every room that has one', () => {
    const after = apply({ type: 'routine', id: 'movie' })
    expect(after.lights.rooms.every((r) => r.activeSceneId === `${r.id}-movie`)).toBe(true)
  })
})

describe('requestFor', () => {
  it('maps each command to the REST call in the contract', () => {
    expect(requestFor({ type: 'room', id: 'living', command: { brightness: 40 } })).toEqual({
      method: 'POST',
      path: '/api/lights/rooms/living',
      body: { brightness: 40 },
    })
    expect(requestFor({ type: 'allLights', on: false })).toEqual({
      method: 'POST',
      path: '/api/lights/all',
      body: { on: false },
    })
    expect(requestFor({ type: 'plug', id: 'coffee', on: true })).toEqual({
      method: 'POST',
      path: '/api/plugs/coffee',
      body: { on: true },
    })
    expect(requestFor({ type: 'media', action: 'next' })).toEqual({
      method: 'POST',
      path: '/api/media/next',
    })
    expect(requestFor({ type: 'volume', volume: 30 })).toEqual({
      method: 'POST',
      path: '/api/media/volume',
      body: { volume: 30 },
    })
    expect(requestFor({ type: 'device', deviceId: 'd1' })).toEqual({
      method: 'POST',
      path: '/api/media/device',
      body: { deviceId: 'd1' },
    })
    expect(requestFor({ type: 'climate', targetF: 70 })).toEqual({
      method: 'POST',
      path: '/api/climate',
      body: { targetF: 70 },
    })
    expect(requestFor({ type: 'addTimer', id: 'local', label: 'Tea', durationSec: 180 })).toEqual({
      method: 'POST',
      path: '/api/timers',
      body: { label: 'Tea', durationSec: 180 },
    })
    expect(requestFor({ type: 'removeTimer', id: 't 1' })).toEqual({
      method: 'DELETE',
      path: '/api/timers/t%201',
    })
    expect(requestFor({ type: 'routine', id: 'goodnight' })).toEqual({
      method: 'POST',
      path: '/api/routines/goodnight/run',
    })
  })
})
