import {
  DEFAULT_DURATIONS,
  DEFAULT_HOTKEYS,
  DEFAULT_HOTKEY_MODIFIER,
  DEFAULT_THEME,
  DEFAULT_TODO_TICKER,
  MAX_TODO_ITEMS,
  STORAGE_KEY
} from './constants'
import type { HotkeyModifier, InitialState, Mode, PersistedState, Theme, TodoTicker } from './types'

function isValidDuration(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isValidHotkeyCode(value: unknown): value is string {
  return typeof value === 'string' && /^Key[A-Z]$/.test(value)
}

function isValidHotkeyModifier(value: unknown): value is HotkeyModifier {
  return value === 'alt' || value === 'ctrl' || value === 'ctrlShift'
}

function isValidTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark' || value === 'gruvbox' || value === 'marathon'
}

function isValidDailyGoal(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 24
}

function isValidTodoTicker(value: unknown): value is TodoTicker {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<TodoTicker> & { items?: unknown }
  if (typeof candidate.enabled !== 'boolean') return false
  if (typeof candidate.affirmation === 'string') return true
  if (Array.isArray(candidate.items) && candidate.items.length <= MAX_TODO_ITEMS) {
    return candidate.items.every((item) => typeof item === 'string')
  }
  return false
}

export function normalizeHotkeyInput(value: string): string {
  const letter = value.trim().toUpperCase().slice(0, 1)
  return /^[A-Z]$/.test(letter) ? `Key${letter}` : ''
}

export function hotkeyLabel(code: string): string {
  return code.replace('Key', '')
}

export function parsePersistedState(raw: string | null): PersistedState | null {
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    if (!parsed || typeof parsed !== 'object') return null

    const mode = parsed.mode
    const completedWorkSessions = parsed.completedWorkSessions
    const autoStartNext = parsed.autoStartNext
    const durations = parsed.durations
    const remainingSeconds = parsed.remainingSeconds
    const isRunning = parsed.isRunning
    const updatedAt = parsed.updatedAt
    const hotkeys = parsed.hotkeys
    const hotkeyModifier = parsed.hotkeyModifier
    const theme = parsed.theme
    const dailyGoal = parsed.dailyGoal
    const rawTodoTicker = parsed.todoTicker

    if (mode !== 'work' && mode !== 'shortBreak' && mode !== 'longBreak') return null
    if (typeof completedWorkSessions !== 'number' || completedWorkSessions < 0) return null
    if (typeof autoStartNext !== 'boolean') return null
    if (!isValidDuration(remainingSeconds)) return null
    if (typeof isRunning !== 'boolean') return null
    if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt <= 0) return null
    if (!hotkeys || typeof hotkeys !== 'object') return null
    if (!isValidHotkeyCode(hotkeys.start) || !isValidHotkeyCode(hotkeys.pause)) return null
    if (!isValidHotkeyModifier(hotkeyModifier)) return null
    if (theme !== undefined && !isValidTheme(theme)) return null
    if (!durations || typeof durations !== 'object') return null
    if (!isValidDuration(durations.work)) return null
    if (!isValidDuration(durations.shortBreak)) return null
    if (!isValidDuration(durations.longBreak)) return null
    if (dailyGoal !== undefined && dailyGoal !== null && !isValidDailyGoal(dailyGoal)) return null
    if (rawTodoTicker !== undefined && !isValidTodoTicker(rawTodoTicker)) return null

    let todoTicker: TodoTicker = DEFAULT_TODO_TICKER
    if (rawTodoTicker && isValidTodoTicker(rawTodoTicker)) {
      const anyTicker = rawTodoTicker as {
        enabled: boolean
        affirmation?: string
        items?: string[]
      }
      if (typeof anyTicker.affirmation === 'string') {
        todoTicker = {
          enabled: anyTicker.enabled,
          affirmation: anyTicker.affirmation
        }
      } else if (Array.isArray(anyTicker.items)) {
        const legacyItems = anyTicker.items ?? []
        todoTicker = {
          enabled: anyTicker.enabled,
          affirmation: legacyItems.join('   •   ')
        }
      }
    }

    return {
      mode,
      completedWorkSessions,
      autoStartNext,
      remainingSeconds,
      isRunning,
      updatedAt,
      hotkeys: {
        start: hotkeys.start,
        pause: hotkeys.pause
      },
      hotkeyModifier,
      theme: theme ?? DEFAULT_THEME,
      dailyGoal: dailyGoal ?? null,
      todoTicker,
      durations: {
        work: durations.work,
        shortBreak: durations.shortBreak,
        longBreak: durations.longBreak
      }
    }
  } catch {
    return null
  }
}

export function getInitialState(): InitialState {
  const persisted = parsePersistedState(window.localStorage.getItem(STORAGE_KEY))
  const durations = persisted?.durations ?? DEFAULT_DURATIONS
  const hotkeys = persisted?.hotkeys ?? DEFAULT_HOTKEYS
  const hotkeyModifier = persisted?.hotkeyModifier ?? DEFAULT_HOTKEY_MODIFIER
  const theme = persisted?.theme ?? DEFAULT_THEME
  const dailyGoal = persisted?.dailyGoal ?? null
  const todoTicker = persisted?.todoTicker ?? DEFAULT_TODO_TICKER
  const mode: Mode = persisted?.mode ?? 'work'

  if (!persisted) {
    return {
      durations,
      mode,
      completedWorkSessions: 0,
      autoStartNext: true,
      remainingSeconds: durations[mode] * 60,
      isRunning: false,
      hotkeys,
      hotkeyModifier,
      theme,
      dailyGoal,
      todoTicker
    }
  }

  if (!persisted.isRunning) {
    return {
      durations,
      mode,
      completedWorkSessions: persisted.completedWorkSessions,
      autoStartNext: persisted.autoStartNext,
      remainingSeconds: persisted.remainingSeconds,
      isRunning: false,
      hotkeys,
      hotkeyModifier,
      theme,
      dailyGoal,
      todoTicker
    }
  }

  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - persisted.updatedAt) / 1000))
  const remainingSeconds = Math.max(0, persisted.remainingSeconds - elapsedSeconds)

  return {
    durations,
    mode,
    completedWorkSessions: persisted.completedWorkSessions,
    autoStartNext: persisted.autoStartNext,
    remainingSeconds,
    isRunning: remainingSeconds > 0,
    hotkeys,
    hotkeyModifier,
    theme,
    dailyGoal,
    todoTicker
  }
}
