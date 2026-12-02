import { motion } from 'motion/react'
import type { CSSProperties, ReactNode } from 'react'
import type { MediaState, Track } from '../api/types.ts'
import { house } from '../state/commands.ts'
import { allows, hueFor } from '../state/media.ts'
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon } from './icons.tsx'

/** The colour family a card belongs to; see the [data-card] rules in design/tokens.css. */
export type CardKind =
  | 'commute'
  | 'calendar'
  | 'tomorrow'
  | 'weather'
  | 'climate'
  | 'plugs'
  | 'door'
  | 'timers'
  | 'system'
  | 'lights'
  | 'music'
  | 'routines'
  | 'traffic'
  | 'trivia'

export function Card(props: {
  kind?: CardKind
  w?: 1 | 2
  h?: 1 | 2
  className?: string
  children: ReactNode
}) {
  const classes = [
    'card',
    props.kind ? '' : 'plain',
    props.w === 2 ? 'w2' : '',
    props.h === 2 ? 'h2' : '',
    props.className ?? '',
  ]
  return (
    <section className={classes.filter(Boolean).join(' ')} data-card={props.kind}>
      {props.children}
    </section>
  )
}

export function Label(props: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="label">
      <span>{props.children}</span>
      {props.aside !== undefined && props.aside !== null && <span>{props.aside}</span>}
    </div>
  )
}

/** Every button on the panel: it shrinks slightly under the finger so a touch always shows. */
export function Press(props: {
  className?: string
  style?: CSSProperties
  label?: string
  current?: boolean
  /** For on/off buttons: announces the state to assistive tech. */
  pressed?: boolean
  /** Shown dimmed and ignores presses. */
  disabled?: boolean
  onPress: () => void
  children?: ReactNode
}) {
  return (
    <motion.button
      type="button"
      className={props.className}
      style={props.style}
      aria-label={props.label}
      aria-current={props.current ? 'page' : undefined}
      aria-pressed={props.pressed}
      disabled={props.disabled}
      whileTap={props.disabled ? undefined : { scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      // Cards that hold a button may also listen for drags; a press on the button is not one.
      onPointerDown={(event) => event.stopPropagation()}
      onClick={props.onPress}
    >
      {props.children}
    </motion.button>
  )
}

export function Toggle(props: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <Press
      className="tog-hit"
      label={props.label}
      pressed={props.on}
      onPress={() => props.onChange(!props.on)}
    >
      <span className={props.on ? 'tog on' : 'tog'} aria-hidden="true" />
    </Press>
  )
}

/** A bar filled to `fraction` (0 to 1). Scales rather than resizes, so it animates cheaply. */
export function Bar(props: { fraction: number; style?: CSSProperties }) {
  const fraction = Math.min(1, Math.max(0, props.fraction))
  return (
    <div className="bar" style={props.style}>
      <i style={{ transform: `scaleX(${fraction})` }} />
    </div>
  )
}

/** Album art, or a stand-in drawn from the track's name when there is none. */
export function Art(props: { track: Track | null; style?: CSSProperties }) {
  const track = props.track
  const hue = hueFor(track ? track.album + track.title : 'nothing')
  const background = track?.artUrl
    ? `url("${track.artUrl}")`
    : track
      ? `conic-gradient(from ${hue}deg at 60% 40%, hsl(${hue} 70% 55%), hsl(${(hue + 70) % 360} 60% 50%), hsl(${(hue + 160) % 360} 45% 42%), hsl(${(hue + 230) % 360} 55% 45%), hsl(${(hue + 300) % 360} 70% 62%), hsl(${hue} 70% 55%))`
      : 'linear-gradient(135deg, #ffffff22, #00000033)'
  return <div className="art" style={{ backgroundImage: background, ...props.style }} />
}

export function Transport(props: { media: MediaState; large?: boolean }) {
  const { media, large } = props
  return (
    <div className="row">
      <Press
        className="round"
        label="Previous track"
        disabled={!allows(media, 'previous')}
        onPress={() => house.media('previous')}
      >
        <PreviousIcon />
      </Press>
      <Press
        className={large ? 'round solid lg' : 'round solid'}
        label={media.isPlaying ? 'Pause' : 'Play'}
        disabled={!allows(media, media.isPlaying ? 'pause' : 'play')}
        onPress={() => house.media(media.isPlaying ? 'pause' : 'play')}
      >
        {media.isPlaying ? <PauseIcon /> : <PlayIcon />}
      </Press>
      <Press
        className="round"
        label="Next track"
        disabled={!allows(media, 'next')}
        onPress={() => house.media('next')}
      >
        <NextIcon />
      </Press>
    </div>
  )
}
