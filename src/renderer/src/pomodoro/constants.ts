import type { Durations, Hotkeys, Mode, Theme, TodoTicker } from './types'

export const MODE_LABEL: Record<Mode, string> = {
  work: 'Work',
  shortBreak: 'Short break',
  longBreak: 'Long break'
}

export const DEFAULT_DURATIONS: Durations = {
  work: 25,
  shortBreak: 5,
  longBreak: 15
}
export const DEFAULT_HOTKEYS: Hotkeys = {
  start: 'KeyS',
  pause: 'KeyP'
}
export const DEFAULT_HOTKEY_MODIFIER = 'alt' as const
export const DEFAULT_THEME: Theme = 'light'
export const MAX_TODO_ITEMS = 5
export const DEFAULT_TODO_TICKER: TodoTicker = {
  enabled: false,
  affirmation: ''
}

export const LONG_BREAK_EVERY = 4
export const STORAGE_KEY = 'pomodoro-settings-v1'
