import type { ReactNode } from 'react'

const line = (children: ReactNode) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
)
const solid = (d: string) => (
  <svg className="icon solid" viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
)

export const HomeIcon = () => line(<path d="M3 11l9-7 9 7v9H3z" />)
export const LightIcon = () =>
  line(
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.800 1-2.500A6 6 0 0 0 12 3z" />,
  )
export const MusicIcon = () =>
  line(
    <>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </>,
  )
export const TrafficIcon = () =>
  line(
    <>
      <path d="M12 21s-7-6.500-7-11.500a7 7 0 0 1 14 0C19 14.500 12 21 12 21z" />
      <circle cx="12" cy="9.500" r="2.500" />
    </>,
  )
export const MoreIcon = () =>
  line(
    <>
      <circle cx="5" cy="12" r="1.500" />
      <circle cx="12" cy="12" r="1.500" />
      <circle cx="19" cy="12" r="1.500" />
    </>,
  )

export const PlayIcon = () => solid('M7 4v16l13-8z')
export const PauseIcon = () => solid('M7 5h4v14H7zM13 5h4v14h-4z')
export const PreviousIcon = () => solid('M6 5h2v14H6zM20 5v14L9 12z')
export const NextIcon = () => solid('M16 5h2v14h-2zM4 5v14l11-7z')

export const WeatherIcon = () =>
  line(
    <>
      <circle cx="9" cy="8" r="3.500" />
      <path d="M9 1.500v1.500M2.500 8H4M4.400 3.400l1 1M13.600 3.400l-1 1" />
      <path d="M8 20h10a3.500 3.500 0 0 0 .500-6.960A5 5 0 0 0 9 14.500 3 3 0 0 0 8 20z" />
    </>,
  )
export const TriviaIcon = () =>
  line(
    <>
      <path d="M12 3l2.600 5.400 5.900.800-4.300 4.100 1 5.800L12 16.300l-5.200 2.800 1-5.800L3.500 9.200l5.900-.800z" />
    </>,
  )
