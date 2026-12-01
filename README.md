# hearth-ui

The touch UI for Hearth, a wall-mounted smart home panel (Raspberry Pi 5, 15.6" 1920×1080 touchscreen). It shows the house and controls it through [hearth-services](../hearth-services).

The plan, feature list and decisions are in [hearth-services/docs/phase-1-report.md](../hearth-services/docs/phase-1-report.md).

## Running it

```powershell
npm install
npm run dev
```

Open http://localhost:5177. The panel is drawn at 1920×1080 and scaled to fit the window.

- **With the backend:** start hearth-services on http://localhost:5210. The dev server proxies `/api` and `/hub` to it (set `HEARTH_API_URL` to point somewhere else, such as the Pi).
- **Without the backend:** add `?mock` to the URL, or set `VITE_MOCK=1`. The panel runs on a simulated house in the browser: every control works, music advances, timers count down. If the backend can't be reached within three seconds the panel falls back to this on its own, shows a "Demo data" badge, and keeps trying to connect.
- **Another time of day:** add `?time=HH:MM`, for example http://localhost:5177/?mock&time=19:42. The Home board changes through the day, so this is how to see the evening board at noon.
- **A particular screen or theme:** add `?screen=lights` (or `music`, `traffic`, `more`) and `?theme=loam`. Handy for screenshots.
- **The idle screen:** add `?idle` to open on it. Otherwise it appears after two minutes without a touch.

## What's here

| Screen  | What it does                                                                                                                                                                                                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home    | A 5×3 board of mixed cards that reshuffles through the day. Mornings lead with the commute, weather and calendar; evenings with music, the rooms and routines. The commute card only appears inside the commute window.                                  |
| Lights  | Every room. Tap a room to toggle it, slide a finger across it to dim, tap a scene to recall it. Plugs are here too.                                                                                                                                      |
| Music   | Now playing, transport, volume, and which speaker to play on.                                                                                                                                                                                            |
| Traffic | Commute times. The live map comes next.                                                                                                                                                                                                                  |
| More    | Timers, upcoming events, integration status, theme (Dusk or Loam), and a screen-clean mode that ignores touch for 30 seconds.                                                                                                                            |
| Idle    | After two minutes without a touch: a large clock, the weather, the next event, a running timer and what is playing. It shifts a few pixels each minute against burn-in and dims at night. The touch that wakes it returns to Home and does nothing else. |

## Structure

```
src/
  api/types.ts     the contract with hearth-services (mirrors Hearth.Domain)
  app/             the stage, the rail, screen switching
  components/      Card, Press, Toggle, Bar, Art, icons, useSlide
  design/          tokens.css (the two themes), app.css (everything else)
  screens/
    home/          layout.ts decides which cards Home shows; cards.tsx draws them
    ...            Lights, Music, Traffic, More
  state/
    store.ts       the house's state and the panel's own (zustand)
    connection.ts  SignalR: snapshot on connect, pushes after; falls back to the demo
    commands.ts    REST commands, applied to the screen at once and confirmed by the push
    reducers.ts    what each command does to the state (shared by the above and the demo)
    mock.ts        the demo house
    clock.ts       time helpers and the ?time= preview
    media.ts       playback position between samples
tests/             Vitest: layout, playback position, command reducers
docs/mockups/      the design mockups and screenshots of the app
```

## Design rules

- Two themes, both dark and textured. **Dusk** gives each kind of card its own colour; **Loam** keeps one material and puts the colour in the numerals. A theme is a block of custom properties in `src/design/tokens.css`.
- Touch targets are at least 64px and no text is under 18px, measured on the 1920×1080 stage.
- Only `transform` and `opacity` are animated, so the Pi's GPU can hold 60fps.

## Checks

```powershell
npm run lint
npm test
npm run build
```
