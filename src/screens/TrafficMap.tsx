import {
  Map as MapLibreMap,
  setWorkerUrl,
  type GeoJSONSource,
  type RasterTileSource,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// MapLibre looks for its worker beside its own code, which Vite moves; bundle the worker and say where it is.
import maplibreWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useRef, type CSSProperties } from 'react'
import type { CommuteRoute, LatLon } from '../api/types.ts'
import {
  BASE_TILES,
  TRAFFIC_REFRESH_MS,
  routeBounds,
  routeLines,
  trafficTiles,
} from '../state/map.ts'

setWorkerUrl(maplibreWorker)

/** The route colours, from the theme tokens. */
function routeColours(): string[] {
  const style = getComputedStyle(document.documentElement)
  return [style.getPropertyValue('--route-1').trim(), style.getPropertyValue('--route-2').trim()]
}

/**
 * TomTom's night map with live traffic flow, and the commute routes drawn over it. It doesn't move
 * under a finger: it frames the routes (or the city when there are none) and refreshes the traffic
 * once a minute. Loaded only when the Traffic screen opens, since the map library is large.
 */
export default function TrafficMap({ routes, center }: { routes: CommuteRoute[]; center: LatLon }) {
  const element = useRef<HTMLDivElement>(null)
  const map = useRef<MapLibreMap | null>(null)

  useEffect(() => {
    if (!element.current) return
    const created = new MapLibreMap({
      container: element.current,
      style: {
        version: 8,
        sources: {
          base: { type: 'raster', tiles: [BASE_TILES], tileSize: 512, maxzoom: 18 },
          traffic: {
            type: 'raster',
            tiles: [trafficTiles(Date.now())],
            tileSize: 512,
            maxzoom: 18,
          },
          routes: { type: 'geojson', data: routeLines([], []) },
        },
        layers: [
          { id: 'base', type: 'raster', source: 'base' },
          { id: 'traffic', type: 'raster', source: 'traffic' },
          {
            id: 'route-casing',
            type: 'line',
            source: 'routes',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': '#000000', 'line-opacity': 0.55, 'line-width': 11 },
          },
          {
            id: 'route',
            type: 'line',
            source: 'routes',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': ['get', 'colour'], 'line-width': 6 },
          },
        ],
      },
      center: [center.lon, center.lat],
      zoom: 11,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
    })
    map.current = created
    const refresh = setInterval(() => {
      const traffic = created.getSource<RasterTileSource>('traffic')
      traffic?.setTiles([trafficTiles(Date.now())])
    }, TRAFFIC_REFRESH_MS)
    return () => {
      clearInterval(refresh)
      created.remove()
      map.current = null
    }
  }, [center.lat, center.lon])

  useEffect(() => {
    const current = map.current
    if (!current) return
    const draw = () => {
      current.getSource<GeoJSONSource>('routes')?.setData(routeLines(routes, routeColours()))
      const bounds = routeBounds(routes)
      if (bounds) {
        current.fitBounds(bounds, { padding: 80, duration: 0, maxZoom: 14 })
        // Raster tiles are only sharp at whole zoom levels; rounding down keeps every route in view.
        current.jumpTo({ zoom: Math.floor(current.getZoom()) })
      }
    }
    if (current.isStyleLoaded()) draw()
    else current.once('load', draw)
  }, [routes])

  return (
    <div className="traffic-map">
      <div ref={element} className="traffic-map-canvas" />
      {routes.some((route) => route.path.length > 1) && (
        <div className="traffic-map-legend">
          {routes
            .filter((route) => route.path.length > 1)
            .map((route, index) => (
              <span
                key={route.id}
                style={{ '--swatch': `var(--route-${(index % 2) + 1})` } as CSSProperties}
              >
                {route.name}
              </span>
            ))}
        </div>
      )}
      <div className="traffic-map-credit">© TomTom</div>
    </div>
  )
}
