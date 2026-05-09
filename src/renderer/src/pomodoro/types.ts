export type Mode = 'work' | 'shortBreak' | 'longBreak'

export type Durations = {
  work: number
  shortBreak: number
  longBreak: number
}

export type Hotkeys = {
  start: string
  pause: string
}

export type HotkeyModifier = 'alt' | 'ctrl' | 'ctrlShift'
export type Theme = 'light' | 'dark' | 'gruvbox' | 'marathon'
export type TodoTicker = {
  enabled: boolean
  affirmation: string
}

export type PersistedState = {
  durations: Durations
  mode: Mode
  completedWorkSessions: number
  autoStartNext: boolean
  remainingSeconds: number
  isRunning: boolean
  updatedAt: number
  hotkeys: Hotkeys
  hotkeyModifier: HotkeyModifier
  theme: Theme
  dailyGoal: number | null
  todoTicker: TodoTicker
}

export type InitialState = {
  durations: Durations
  mode: Mode
  completedWorkSessions: number
  autoStartNext: boolean
  remainingSeconds: number
  isRunning: boolean
  hotkeys: Hotkeys
  hotkeyModifier: HotkeyModifier
  theme: Theme
  dailyGoal: number | null
  todoTicker: TodoTicker
}
