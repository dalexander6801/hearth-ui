// The contract with hearth-services. The backend's records in Hearth.Domain mirror these shapes
// one for one (camelCase JSON, enums as camelCase strings, times as ISO 8601 UTC strings).
// Change both sides together.

export type IntegrationStatus = 'ok' | 'simulated' | 'degraded' | 'offline' | 'notConfigured'

export interface LightScene {
  id: string
  name: string
}

export interface Light {
  id: string
  name: string
  on: boolean
  /** 0 to 100. */
  brightness: number
  /** Colour temperature in kelvin, when the light is in white mode. */
  colorTempK: number | null
  /** `#rrggbb`, when the light is in colour mode. */
  color: string | null
}

export interface Room {
  id: string
  name: string
  on: boolean
  /** 0 to 100, the average of the lights that are on. */
  brightness: number
  activeSceneId: string | null
  lights: Light[]
  scenes: LightScene[]
}

export interface LightsState {
  rooms: Room[]
}

export interface Plug {
  id: string
  name: string
  on: boolean
  watts: number | null
}

export interface PlugsState {
  plugs: Plug[]
}

export interface Track {
  title: string
  artist: string
  album: string
  artUrl: string | null
  durationMs: number
}

export interface MediaDevice {
  id: string
  name: string
  kind: 'speaker' | 'computer' | 'phone' | 'tv' | 'other'
  active: boolean
}

export interface MediaState {
  isPlaying: boolean
  track: Track | null
  /** Position when `progressAt` was sampled; the UI advances it locally while playing. */
  progressMs: number
  progressAt: string
  /** 0 to 100. */
  volume: number
  shuffle: boolean
  repeat: 'off' | 'all' | 'one'
  devices: MediaDevice[]
  /** Controls the player won't take right now, e.g. going back within a podcast episode. */
  disallowed: MediaAction[]
}

/** WMO weather interpretation code, as Open-Meteo reports it. */
export type WeatherCode = number

export interface WeatherState {
  current: { tempF: number; condition: string; code: WeatherCode }
  hourly: { time: string; tempF: number; precipChance: number; code: WeatherCode }[]
  daily: { date: string; highF: number; lowF: number; condition: string; code: WeatherCode }[]
  sunrise: string
  sunset: string
  /** One sentence for the hero area, e.g. "Rain starts around 4 pm." */
  headline: string
}

export interface LatLon {
  lat: number
  lon: number
}

export interface CommuteRoute {
  id: string
  name: string
  minutes: number
  typicalMinutes: number
  delayMinutes: number
  /** Short reason or status, e.g. "Usual traffic". */
  note: string
  /** The route's outline for the map, simplified to a few dozen points; empty when unknown. */
  path: LatLon[]
}

/** Answer to GET /api/map: whether map tiles are available, and where to centre the map when no route is shown. */
export interface MapInfo {
  available: boolean
  center: LatLon
}

export interface CommuteState {
  /** True inside the configured commute window; the Home board only shows the card then. */
  active: boolean
  routes: CommuteRoute[]
  /** Local wall-clock time such as "8:05", or null when nothing is scheduled. */
  leaveBy: string | null
  updatedAt: string
}

export interface CalendarEvent {
  id: string
  title: string
  start: string
  end: string
  allDay: boolean
  note: string | null
}

export interface CalendarState {
  events: CalendarEvent[]
}

export interface ClimateState {
  currentF: number
  targetF: number
  mode: 'heat' | 'cool' | 'off'
  action: 'heating' | 'cooling' | 'idle'
}

export interface DoorState {
  lastEventKind: 'person' | 'motion' | 'ring' | null
  lastEventAt: string | null
  snapshotUrl: string | null
}

export interface Timer {
  id: string
  label: string
  durationSec: number
  endsAt: string
}

export interface TimersState {
  timers: Timer[]
}

export interface Routine {
  id: string
  name: string
}

export interface RoutinesState {
  routines: Routine[]
}

export interface Integration {
  id: string
  name: string
  status: IntegrationStatus
  detail: string | null
}

export interface SystemState {
  version: string
  integrations: Integration[]
}

export interface HomeState {
  lights: LightsState
  plugs: PlugsState
  media: MediaState
  weather: WeatherState
  commute: CommuteState
  calendar: CalendarState
  climate: ClimateState
  door: DoorState
  timers: TimersState
  routines: RoutinesState
  system: SystemState
}

export type SliceName = keyof HomeState

// Realtime: SignalR hub at /hub/home.
//   client -> server  invoke('GetState'): HomeState
//   server -> client  on('sliceChanged', (name: SliceName, value: HomeState[SliceName]) => void)
//
// Commands (REST, all return 204; the result arrives as a sliceChanged push):
//   POST   /api/lights/rooms/{id}      RoomCommand
//   POST   /api/lights/all             { on: boolean }
//   POST   /api/plugs/{id}             { on: boolean }
//   POST   /api/media/{action}         action: play | pause | next | previous
//   POST   /api/media/volume           { volume: number }
//   POST   /api/media/device           { deviceId: string }
//   POST   /api/climate                { targetF: number }
//   POST   /api/timers                 { label: string; durationSec: number }
//   DELETE /api/timers/{id}
//   POST   /api/routines/{id}/run
//   GET    /api/state                  HomeState
//   GET    /api/map                    MapInfo
//   GET    /api/map/tiles/{base|traffic}/{z}/{x}/{y}.png   512 px map tiles, fetched by the backend so the key stays there

/** Any subset; omitted fields are left alone. A brightness with a scene recalls the scene at that brightness. */
export interface RoomCommand {
  on?: boolean
  brightness?: number
  sceneId?: string
}

export type MediaAction = 'play' | 'pause' | 'next' | 'previous'
