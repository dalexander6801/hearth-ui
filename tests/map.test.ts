import { describe, expect, it } from 'vitest'
import type { CommuteRoute } from '../src/api/types.ts'
import { routeBounds, routeLines, trafficTiles } from '../src/state/map.ts'

const route = (id: string, path: [number, number][]): CommuteRoute => ({
  id,
  name: id,
  minutes: 10,
  typicalMinutes: 10,
  delayMinutes: 0,
  note: 'Usual traffic',
  path: path.map(([lat, lon]) => ({ lat, lon })),
})

describe('routeBounds', () => {
  it('boxes every route outline as west-south, east-north', () => {
    const routes = [
      route('a', [
        [37.5, -77.6],
        [37.55, -77.5],
      ]),
      route('b', [[37.52, -77.45]]),
    ]
    expect(routeBounds(routes)).toEqual([
      [-77.6, 37.5],
      [-77.45, 37.55],
    ])
  })

  it('is null when no route has an outline', () => {
    expect(routeBounds([route('a', [])])).toBeNull()
    expect(routeBounds([])).toBeNull()
  })
})

describe('routeLines', () => {
  it('draws routes with at least two points, in longitude-latitude order, one colour each', () => {
    const lines = routeLines(
      [
        route('a', [
          [37.5, -77.6],
          [37.55, -77.5],
        ]),
        route('b', [[37.52, -77.45]]),
      ],
      ['#111111', '#222222'],
    )
    expect(lines.features).toHaveLength(1)
    expect(lines.features[0].properties).toEqual({ id: 'a', colour: '#111111' })
    expect(lines.features[0].geometry.coordinates).toEqual([
      [-77.6, 37.5],
      [-77.5, 37.55],
    ])
  })
})

describe('trafficTiles', () => {
  it('changes its address once a minute so traffic tiles are fetched fresh', () => {
    expect(trafficTiles(60_000)).toBe(trafficTiles(119_999))
    expect(trafficTiles(120_000)).not.toBe(trafficTiles(119_999))
    expect(trafficTiles(0)).toMatch(/^\/api\/map\/tiles\/traffic\/\{z\}\/\{x\}\/\{y\}\.png\?m=/)
  })
})
