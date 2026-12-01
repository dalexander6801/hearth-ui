import type { HomeState, Light, Room, Track } from '../api/types.ts'

// The demo house: stand-in data so the panel can be designed and shown with no backend running.
// Names are placeholders; nothing here is a real address, account or event.

export const demoPlaylist: Track[] = [
  {
    title: 'Morning Light',
    artist: 'Example Artist',
    album: 'Early Hours',
    artUrl: null,
    durationMs: 214_000,
  },
  {
    title: 'Evening Drive',
    artist: 'Example Artist',
    album: 'Early Hours',
    artUrl: null,
    durationMs: 187_000,
  },
  {
    title: 'Slow River',
    artist: 'The Placeholders',
    album: 'Field Notes',
    artUrl: null,
    durationMs: 243_000,
  },
  {
    title: 'Paper Lanterns',
    artist: 'The Placeholders',
    album: 'Field Notes',
    artUrl: null,
    durationMs: 201_000,
  },
]

function room(
  id: string,
  name: string,
  on: boolean,
  brightness: number,
  scene: string | null,
  lightCount: number,
): Room {
  const scenes = ['Bright', 'Relax', 'Dinner', 'Movie'].map((sceneName) => ({
    id: `${id}-${sceneName.toLowerCase()}`,
    name: sceneName,
  }))
  const lights: Light[] = Array.from({ length: lightCount }, (_, index) => ({
    id: `${id}-${index + 1}`,
    name: `${name} ${index + 1}`,
    on,
    brightness,
    colorTempK: 2700,
    color: null,
  }))
  return {
    id,
    name,
    on,
    brightness,
    activeSceneId: scene ? `${id}-${scene}` : null,
    lights,
    scenes,
  }
}

const WEATHER_CODES: Record<number, string> = {
  0: 'Clear',
  2: 'Partly cloudy',
  3: 'Cloudy',
  61: 'Rain',
}

/** The demo house as it would look at `now`. */
export function createDemoState(now: Date): HomeState {
  const hour = now.getHours()
  const evening = hour >= 17 || hour < 5
  const at = (hours: number, minutes = 0, dayOffset = 0) => {
    const date = new Date(now)
    date.setDate(date.getDate() + dayOffset)
    date.setHours(hours, minutes, 0, 0)
    return date
  }
  const event = (id: string, title: string, start: Date, minutes: number, note: string | null) => ({
    id,
    title,
    start: start.toISOString(),
    end: new Date(start.getTime() + minutes * 60000).toISOString(),
    allDay: false,
    note,
  })

  const nextHour = new Date(now)
  nextHour.setMinutes(0, 0, 0)
  nextHour.setHours(nextHour.getHours() + 1)
  const hourly = Array.from({ length: 24 }, (_, index) => {
    const time = new Date(nextHour.getTime() + index * 3600_000)
    const h = time.getHours()
    // A plausible late-autumn day: coldest before dawn, warmest mid-afternoon, rain from 4 pm.
    const tempF = Math.round(43 + 6 * Math.sin(((h - 9) / 24) * 2 * Math.PI))
    const wet = h >= 16 && h <= 19
    return { time: time.toISOString(), tempF, precipChance: wet ? 70 : 10, code: wet ? 61 : 2 }
  })
  const daily = [
    { highF: 48, lowF: 38, code: 61 },
    { highF: 52, lowF: 38, code: 0 },
    { highF: 55, lowF: 41, code: 2 },
    { highF: 49, lowF: 36, code: 3 },
    { highF: 46, lowF: 33, code: 0 },
    { highF: 50, lowF: 35, code: 2 },
    { highF: 53, lowF: 40, code: 61 },
  ].map((day, index) => ({
    ...day,
    date: at(12, 0, index).toISOString().slice(0, 10),
    condition: WEATHER_CODES[day.code],
  }))

  return {
    lights: {
      rooms: [
        room('living', 'Living room', true, evening ? 60 : 80, 'relax', 4),
        room('kitchen', 'Kitchen', true, evening ? 80 : 55, 'bright', 3),
        room('dining', 'Dining', evening, 45, evening ? 'dinner' : null, 2),
        room('porch', 'Porch', true, 70, null, 1),
        room('bedroom', 'Bedroom', false, 40, null, 2),
        room('office', 'Office', false, 75, null, 2),
      ],
    },
    plugs: {
      plugs: [
        { id: 'coffee', name: 'Coffee maker', on: !evening, watts: evening ? 0 : 940 },
        { id: 'lamp', name: 'Reading lamp', on: evening, watts: null },
      ],
    },
    media: {
      isPlaying: true,
      track: demoPlaylist[evening ? 1 : 0],
      progressMs: 78_000,
      progressAt: new Date().toISOString(),
      volume: 35,
      shuffle: false,
      repeat: 'off',
      devices: [
        { id: 'sonos-living', name: 'Living room', kind: 'speaker', active: true },
        { id: 'bedroom', name: 'Bedroom', kind: 'speaker', active: false },
        { id: 'phone', name: 'Phone', kind: 'phone', active: false },
      ],
      disallowed: [],
    },
    weather: {
      current: {
        tempF: evening ? 44 : 41,
        condition: evening ? 'Clearing' : 'Partly cloudy',
        code: 2,
      },
      hourly,
      daily,
      sunrise: at(7, 6).toISOString(),
      sunset: at(16, 53).toISOString(),
      headline: evening
        ? '44° and clearing. Sunrise tomorrow 7:06 am.'
        : 'Rain starts around 4 pm.',
    },
    commute: {
      active: hour >= 6 && hour < 9,
      routes: [
        {
          id: 'downtown',
          name: 'Downtown',
          minutes: 24,
          typicalMinutes: 19,
          delayMinutes: 5,
          note: 'Slow on the expressway',
          path: [],
        },
        {
          id: 'boulders',
          name: 'Boulders',
          minutes: 17,
          typicalMinutes: 17,
          delayMinutes: 0,
          note: 'Usual traffic',
          path: [],
        },
      ],
      leaveBy: '8:05',
      updatedAt: new Date().toISOString(),
    },
    calendar: {
      events: [
        event('1', 'Team standup', at(9), 30, '30 min'),
        event('2', 'Dentist', at(11, 30), 45, 'Leave by 11:05'),
        event('3', 'School pickup', at(15, 15), 30, 'Bring umbrella'),
        event('4', 'Dinner with Sam', at(18, 30), 90, 'Home'),
        event('5', 'Team standup', at(9, 0, 1), 30, '30 min'),
        { ...event('6', 'Trash and recycling', at(0, 0, 1), 24 * 60, null), allDay: true },
      ],
    },
    climate: { currentF: 68, targetF: 70, mode: 'heat', action: 'heating' },
    door: {
      lastEventKind: 'person',
      lastEventAt: new Date(Date.now() - 12 * 60000).toISOString(),
      snapshotUrl: null,
    },
    timers: {
      timers: [
        {
          id: 'demo-coffee',
          label: 'Coffee',
          durationSec: 320,
          endsAt: new Date(Date.now() + 200_000).toISOString(),
        },
      ],
    },
    routines: {
      routines: [
        { id: 'good-morning', name: 'Good morning' },
        { id: 'leaving', name: 'Leaving' },
        { id: 'dinner', name: 'Dinner' },
        { id: 'movie', name: 'Movie' },
        { id: 'relax', name: 'Relax' },
        { id: 'all-off', name: 'All off' },
        { id: 'goodnight', name: 'Goodnight' },
      ],
    },
    system: {
      version: 'demo',
      integrations: [
        { id: 'hue', name: 'Philips Hue', status: 'simulated', detail: null },
        { id: 'spotify', name: 'Spotify', status: 'simulated', detail: null },
        { id: 'weather', name: 'Weather', status: 'simulated', detail: null },
        { id: 'traffic', name: 'Traffic', status: 'simulated', detail: null },
        { id: 'calendar', name: 'Calendar', status: 'simulated', detail: null },
        { id: 'climate', name: 'Thermostat', status: 'simulated', detail: null },
        { id: 'door', name: 'Front door', status: 'simulated', detail: null },
      ],
    },
  }
}
