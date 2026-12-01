import type { CommuteRoute, LatLon } from '../api/types.ts'

/** Map tiles come from hearth-services, which holds the TomTom key; the browser never sees it. */
export const BASE_TILES = '/api/map/tiles/base/{z}/{x}/{y}.png'

/** How often the traffic layer asks for fresh tiles; the backend keeps them a minute too. */
export const TRAFFIC_REFRESH_MS = 60_000

/**
 * The traffic tile address for this minute. The query string changes once a minute so the browser
 * (and MapLibre) fetch fresh tiles instead of reusing old ones.
 */
export function trafficTiles(nowMs: number): string {
  return `/api/map/tiles/traffic/{z}/{x}/{y}.png?m=${Math.floor(nowMs / TRAFFIC_REFRESH_MS)}`
}

/** The box around every route outline, as [[west, south], [east, north]], or null when no route has one. */
export function routeBounds(routes: CommuteRoute[]): [[number, number], [number, number]] | null {
  const points = routes.flatMap((route) => route.path)
  if (points.length === 0) return null
  const lons = points.map((p) => p.lon)
  const lats = points.map((p) => p.lat)
  return [
    [Math.min(...lons), Math.min(...lats)],
    [Math.max(...lons), Math.max(...lats)],
  ]
}

/** GeoJSON lines for the routes that have outlines, each tagged with its colour. */
export function routeLines(routes: CommuteRoute[], colours: string[]) {
  return {
    type: 'FeatureCollection' as const,
    features: routes
      .filter((route) => route.path.length > 1)
      .map((route, index) => ({
        type: 'Feature' as const,
        properties: { id: route.id, colour: colours[index % colours.length] },
        geometry: {
          type: 'LineString' as const,
          coordinates: route.path.map((p: LatLon) => [p.lon, p.lat]),
        },
      })),
  }
}
