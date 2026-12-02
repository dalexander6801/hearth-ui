import { create } from 'zustand'
import type { HomeState, SliceName } from '../api/types.ts'

export type ConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'demo'
export type ThemeName = 'dusk' | 'loam'
export type ScreenName = 'home' | 'lights' | 'music' | 'weather' | 'traffic' | 'trivia' | 'more'

interface Store {
  /** Null until the first snapshot arrives. */
  home: HomeState | null
  connection: ConnectionStatus
  theme: ThemeName
  screen: ScreenName
  setHome: (home: HomeState) => void
  setSlice: <K extends SliceName>(name: K, value: HomeState[K]) => void
  setConnection: (connection: ConnectionStatus) => void
  setTheme: (theme: ThemeName) => void
  setScreen: (screen: ScreenName) => void
}

const THEME_KEY = 'hearth.theme'

// The theme is a per-panel convenience, so the browser's own storage is the right home for it.
// Storage can be unavailable (private windows, blocked site data); the panel must still work.
function savedTheme(): ThemeName {
  const asked = urlParam('theme')
  if (asked === 'dusk' || asked === 'loam') return asked
  try {
    return localStorage.getItem(THEME_KEY) === 'loam' ? 'loam' : 'dusk'
  } catch {
    return 'dusk'
  }
}

const SCREENS: ScreenName[] = ['home', 'lights', 'music', 'weather', 'traffic', 'trivia', 'more']

/** `?screen=` and `?theme=` open the panel on a given screen or theme, for previews and screenshots. */
function urlParam(name: string): string | null {
  return typeof location === 'undefined' ? null : new URLSearchParams(location.search).get(name)
}

function firstScreen(): ScreenName {
  const asked = urlParam('screen') as ScreenName | null
  return asked && SCREENS.includes(asked) ? asked : 'home'
}

export const useStore = create<Store>((set) => ({
  home: null,
  connection: 'connecting',
  theme: savedTheme(),
  screen: firstScreen(),
  setHome: (home) => set({ home }),
  setSlice: (name, value) =>
    set((store) => (store.home ? { home: { ...store.home, [name]: value } } : {})),
  setConnection: (connection) => set({ connection }),
  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Not saved; the choice still applies until the page reloads.
    }
    set({ theme })
  },
  setScreen: (screen) => set({ screen }),
}))
