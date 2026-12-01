import type { HomeState } from '../api/types.ts'
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon } from '../components/icons.tsx'
import { Art, Bar, Card, Label, Press } from '../components/ui.tsx'
import { useSlide } from '../components/useSlide.ts'
import { formatDuration, useTick } from '../state/clock.ts'
import { house } from '../state/commands.ts'
import { allows, progressFraction, progressNow } from '../state/media.ts'

function Volume({ volume }: { volume: number }) {
  const { handlers, preview } = useSlide({
    onSet: (fraction) => house.volume(Math.round(fraction * 100)),
  })
  const shown = preview === null ? volume : Math.round(preview * 100)
  return (
    <div className="row" style={{ gap: 18 }}>
      <Press className="round" label="Quieter" onPress={() => house.volume(volume - 5)}>
        −
      </Press>
      {/* A tall, invisible strip around the thin bar gives the finger something to land on. */}
      <div className="center" style={{ flex: 1, height: 64, cursor: 'ew-resize' }} {...handlers}>
        <Bar fraction={shown / 100} style={{ width: '100%', height: 12 }} />
      </div>
      <Press className="round" label="Louder" onPress={() => house.volume(volume + 5)}>
        +
      </Press>
      <div className="t" style={{ width: 70, textAlign: 'right' }}>
        {shown}
      </div>
    </div>
  )
}

export function MusicScreen({ home }: { home: HomeState }) {
  const nowMs = useTick(500)
  const { media } = home
  const track = media.track
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)' }}>
      <Card kind="music">
        <Label aside={media.devices.find((device) => device.active)?.name}>Now playing</Label>
        <div className="row grow" style={{ gap: 44, marginTop: 20, alignItems: 'stretch' }}>
          <Art track={track} style={{ width: '46%', alignSelf: 'center' }} />
          <div className="stack" style={{ flex: 1, justifyContent: 'center', gap: 26 }}>
            <div>
              <div className="big wrap" style={{ fontSize: 64, lineHeight: 1.05 }}>
                {track?.title ?? 'Nothing playing'}
              </div>
              <div
                className="t"
                style={{ marginTop: 14, fontWeight: 500, opacity: 0.8, fontSize: 30 }}
              >
                {track?.artist ?? 'Start something from your phone or a speaker'}
              </div>
              {track && (
                <div className="s" style={{ marginTop: 4 }}>
                  {track.album}
                </div>
              )}
            </div>
            <div>
              <Bar fraction={progressFraction(media, nowMs)} />
              <div className="row between s" style={{ marginTop: 8 }}>
                <span>{formatDuration(progressNow(media, nowMs) / 1000)}</span>
                <span>{track ? formatDuration(track.durationMs / 1000) : ''}</span>
              </div>
            </div>
            <div className="row" style={{ gap: 22 }}>
              <Press
                className="round lg"
                label="Previous track"
                disabled={!allows(media, 'previous')}
                onPress={() => house.media('previous')}
              >
                <PreviousIcon />
              </Press>
              <Press
                className="round solid xl"
                label={media.isPlaying ? 'Pause' : 'Play'}
                disabled={!allows(media, media.isPlaying ? 'pause' : 'play')}
                onPress={() => house.media(media.isPlaying ? 'pause' : 'play')}
              >
                {media.isPlaying ? <PauseIcon /> : <PlayIcon />}
              </Press>
              <Press
                className="round lg"
                label="Next track"
                disabled={!allows(media, 'next')}
                onPress={() => house.media('next')}
              >
                <NextIcon />
              </Press>
            </div>
            <Volume volume={media.volume} />
          </div>
        </div>
      </Card>
      <Card kind="routines">
        <Label aside={media.devices.length}>Play on</Label>
        <div className="grow stack" style={{ gap: 12, marginTop: 18 }}>
          {media.devices.map((device) => (
            <Press
              key={device.id}
              className={device.active ? 'pill dotted on' : 'pill dotted'}
              style={{ justifyContent: 'flex-start', minHeight: 84, fontSize: 26 }}
              onPress={() => house.device(device.id)}
            >
              {device.name}
            </Press>
          ))}
          {media.devices.length === 0 && <div className="s">No speakers found</div>}
        </div>
        <div className="s wrap">Your playlists come in a later update.</div>
      </Card>
    </div>
  )
}
