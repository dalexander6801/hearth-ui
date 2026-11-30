import type { HomeState, Room } from '../api/types.ts'
import { Card, Label, Press, Toggle } from '../components/ui.tsx'
import { useSlide } from '../components/useSlide.ts'
import { house } from '../state/commands.ts'
import { roomsOn } from '../state/reducers.ts'

/** Tap toggles the room; sliding a finger across the tile sets its brightness. */
function RoomTile({ room }: { room: Room }) {
  const { handlers, preview } = useSlide({
    onTap: () => house.room(room.id, { on: !room.on }),
    onSet: (fraction) =>
      house.room(room.id, { brightness: Math.max(1, Math.round(fraction * 100)) }),
  })
  const sliding = preview !== null
  const brightness = sliding ? Math.max(1, Math.round(preview * 100)) : room.brightness
  const lit = room.on || sliding
  const scene = room.scenes.find((candidate) => candidate.id === room.activeSceneId)
  return (
    <section
      className={lit ? 'card room-tile' : 'card room-tile off'}
      data-card="lights"
      {...handlers}
    >
      {lit && <div className="fill" style={{ transform: `scaleX(${brightness / 100})` }} />}
      <div>
        <div className="t" style={{ fontSize: 32 }}>
          {room.name}
        </div>
        <div className="s">
          {room.lights.length} {room.lights.length === 1 ? 'light' : 'lights'}
          {room.on && scene ? ` · ${scene.name}` : ''}
        </div>
      </div>
      <div className="big">{lit ? `${brightness}%` : 'Off'}</div>
      <div className="row" style={{ gap: 10 }}>
        {room.scenes.slice(0, 3).map((candidate) => (
          <Press
            key={candidate.id}
            className={room.on && candidate.id === room.activeSceneId ? 'pill on' : 'pill'}
            onPress={() => house.room(room.id, { sceneId: candidate.id })}
          >
            {candidate.name}
          </Press>
        ))}
      </div>
    </section>
  )
}

export function LightsScreen({ home }: { home: HomeState }) {
  const anyOn = roomsOn(home) > 0
  return (
    <>
      <div className="screen-head">
        <h1>Lights</h1>
        <div className="row">
          <span className="s">Tap to toggle · slide across a room to dim</span>
          <Press className="pill primary" onPress={() => house.allLights(!anyOn)}>
            {anyOn ? 'All off' : 'All on'}
          </Press>
        </div>
      </div>
      <div
        className="grid"
        style={{
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gridTemplateRows: 'repeat(2, minmax(0, 1fr))',
        }}
      >
        {home.lights.rooms.slice(0, 7).map((room) => (
          <RoomTile key={room.id} room={room} />
        ))}
        <Card kind="plugs">
          <Label aside={`${home.plugs.plugs.filter((plug) => plug.on).length} on`}>Plugs</Label>
          <div className="list grow" style={{ marginTop: 12 }}>
            {home.plugs.plugs.map((plug) => (
              <div className="row between" key={plug.id} style={{ padding: '8px 0' }}>
                <div className="stack">
                  <div className="t">{plug.name}</div>
                  <div className="s">
                    {plug.on ? (plug.watts === null ? 'On' : `${Math.round(plug.watts)} W`) : 'Off'}
                  </div>
                </div>
                <Toggle on={plug.on} label={plug.name} onChange={(on) => house.plug(plug.id, on)} />
              </div>
            ))}
            {home.plugs.plugs.length === 0 && (
              <div className="s" style={{ padding: '14px 0' }}>
                No plugs yet
              </div>
            )}
          </div>
        </Card>
      </div>
    </>
  )
}
