import type { Dispatch, SetStateAction } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LONG_BREAK_EVERY, MODE_LABEL, STORAGE_KEY } from '@/pomodoro/constants'
import { getInitialState } from '@/pomodoro/persistedState'
import type {
  Durations,
  Hotkeys,
  HotkeyModifier,
  Mode,
  PersistedState,
  Theme
} from '@/pomodoro/types'

export type UsePomodoroAppResult = {
  durations: Durations
  draftDurations: Durations
  setDraftDurations: Dispatch<SetStateAction<Durations>>
  mode: Mode
  completedWorkSessions: number
  autoStartNext: boolean
  setAutoStartNext: Dispatch<SetStateAction<boolean>>
  remainingSeconds: number
  isRunning: boolean
  hotkeys: Hotkeys
  draftHotkeys: Hotkeys
  setDraftHotkeys: Dispatch<SetStateAction<Hotkeys>>
  hotkeyModifier: HotkeyModifier
  draftHotkeyModifier: HotkeyModifier
  setDraftHotkeyModifier: Dispatch<SetStateAction<HotkeyModifier>>
  theme: Theme
  setTheme: Dispatch<SetStateAction<Theme>>
  dailyGoal: number | null
  todoTickerEnabled: boolean
  todoTickerAffirmation: string
  draftTodoTickerEnabled: boolean
  setDraftTodoTickerEnabled: Dispatch<SetStateAction<boolean>>
  draftTodoTickerAffirmation: string
  setDraftTodoTickerAffirmation: Dispatch<SetStateAction<string>>
  draftDailyGoal: string
  setDraftDailyGoal: Dispatch<SetStateAction<string>>
  hotkeyError: string
  settingsOpen: boolean
  setSettingsOpen: Dispatch<SetStateAction<boolean>>
  statisticsOpen: boolean
  setStatisticsOpen: Dispatch<SetStateAction<boolean>>
  asciiProgressBar: string
  displayTime: string
  statusAsciiBox: { inner: string; horizontal: string }
  statusBorderStyle: { color: string; opacity: number } | undefined
  statusBorderClass: string
  shouldShowTodoTicker: boolean
  todoTickerText: string
  start: () => void
  pause: () => void
  reset: () => void
  switchMode: (nextMode: Mode) => void
  updateDraftDuration: (key: keyof Durations, value: string) => void
  updateDraftDailyGoal: (value: string) => void
  applySettings: () => void
}

export function usePomodoroApp(): UsePomodoroAppResult {
  const [initialState] = useState(() => getInitialState())
  const [durations, setDurations] = useState(initialState.durations)
  const [draftDurations, setDraftDurations] = useState(initialState.durations)
  const [mode, setMode] = useState<Mode>(initialState.mode)
  const [completedWorkSessions, setCompletedWorkSessions] = useState(
    initialState.completedWorkSessions
  )
  const [autoStartNext, setAutoStartNext] = useState(initialState.autoStartNext)
  const [remainingSeconds, setRemainingSeconds] = useState(initialState.remainingSeconds)
  const [isRunning, setIsRunning] = useState(initialState.isRunning)
  const [hotkeys, setHotkeys] = useState(initialState.hotkeys)
  const [draftHotkeys, setDraftHotkeys] = useState(initialState.hotkeys)
  const [hotkeyModifier, setHotkeyModifier] = useState(initialState.hotkeyModifier)
  const [draftHotkeyModifier, setDraftHotkeyModifier] = useState(initialState.hotkeyModifier)
  const [theme, setTheme] = useState<Theme>(initialState.theme)
  const [dailyGoal, setDailyGoal] = useState<number | null>(initialState.dailyGoal)
  const [todoTickerEnabled, setTodoTickerEnabled] = useState(initialState.todoTicker.enabled)
  const [todoTickerAffirmation, setTodoTickerAffirmation] = useState(
    initialState.todoTicker.affirmation
  )
  const [draftTodoTickerEnabled, setDraftTodoTickerEnabled] = useState(
    initialState.todoTicker.enabled
  )
  const [draftTodoTickerAffirmation, setDraftTodoTickerAffirmation] = useState(
    initialState.todoTicker.affirmation
  )
  const [draftDailyGoal, setDraftDailyGoal] = useState(
    initialState.dailyGoal ? String(initialState.dailyGoal) : ''
  )
  const [hotkeyError, setHotkeyError] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [statisticsOpen, setStatisticsOpen] = useState(false)
  const sessionEndHandledRef = useRef(false)
  const remainingSecondsRef = useRef(remainingSeconds)
  const prevSettingsOpenRef = useRef(false)

  useEffect(() => {
    remainingSecondsRef.current = remainingSeconds
  }, [remainingSeconds])

  const handleSessionEnd = useCallback((): void => {
    void window.api.recordCompletedSession(mode)

    if (mode === 'work') {
      const nextCompleted = completedWorkSessions + 1
      const nextMode = nextCompleted % LONG_BREAK_EVERY === 0 ? 'longBreak' : 'shortBreak'
      setCompletedWorkSessions(nextCompleted)
      setMode(nextMode)
      setRemainingSeconds(durations[nextMode] * 60)
      if (autoStartNext) setIsRunning(true)
      void window.api.notify(
        'Pomodoro',
        `Work session complete. Time for ${MODE_LABEL[nextMode].toLowerCase()}.`
      )
      return
    }

    setMode('work')
    setRemainingSeconds(durations.work * 60)
    if (autoStartNext) setIsRunning(true)
    void window.api.notify('Pomodoro', 'Break complete. Back to work.')
  }, [autoStartNext, completedWorkSessions, durations, mode])

  // Зависит от mode: при auto-start после work → break isRunning часто остаётся true,
  // иначе интервал не пересоздаётся и старый deadline в прошлом снова обнуляет счётчик.
  useEffect(() => {
    if (!isRunning) return

    const deadlineMs = Date.now() + remainingSecondsRef.current * 1000
    const tick = (): void => {
      const next = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))
      setRemainingSeconds(next)
    }

    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [isRunning, mode])

  useEffect(() => {
    if (remainingSeconds > 0) {
      sessionEndHandledRef.current = false
      return
    }
    if (!isRunning) return
    if (sessionEndHandledRef.current) return

    sessionEndHandledRef.current = true
    setIsRunning(false)
    handleSessionEnd()
  }, [handleSessionEnd, isRunning, remainingSeconds])

  useEffect(() => {
    const handleHotkeys = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable

      if (isEditable) return

      const modifierMatch =
        (hotkeyModifier === 'alt' && event.altKey && !event.ctrlKey && !event.shiftKey) ||
        (hotkeyModifier === 'ctrl' && event.ctrlKey && !event.altKey && !event.shiftKey) ||
        (hotkeyModifier === 'ctrlShift' && event.ctrlKey && event.shiftKey && !event.altKey)

      if (!modifierMatch) return

      if (event.code === hotkeys.start) {
        event.preventDefault()
        if (!isRunning && remainingSeconds > 0) setIsRunning(true)
      }

      if (event.code === hotkeys.pause) {
        event.preventDefault()
        if (isRunning) setIsRunning(false)
      }
    }

    window.addEventListener('keydown', handleHotkeys)
    return () => window.removeEventListener('keydown', handleHotkeys)
  }, [hotkeyModifier, hotkeys, isRunning, remainingSeconds])

  const asciiProgressBar = useMemo(() => {
    const total = Math.max(1, durations[mode] * 60)
    const progressPercent = Math.max(0, Math.min(100, ((total - remainingSeconds) / total) * 100))
    const barWidth = 48
    const filled = Math.round((progressPercent / 100) * barWidth)
    const empty = barWidth - filled
    return `[${'#'.repeat(filled)}${'.'.repeat(empty)}] ${Math.round(progressPercent)}%`
  }, [durations, mode, remainingSeconds])

  const displayTime = useMemo(() => {
    const minutes = Math.floor(remainingSeconds / 60)
    const seconds = remainingSeconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }, [remainingSeconds])

  const statusAsciiBox = useMemo(() => {
    const cycle = `${completedWorkSessions % LONG_BREAK_EVERY}/${LONG_BREAK_EVERY}`
    const inner = `Режим: ${MODE_LABEL[mode]} · Цикл: ${cycle}`
    const horizontal = '-'.repeat(inner.length + 2)
    return { inner, horizontal }
  }, [mode, completedWorkSessions])
  const statusBorderStyle = isRunning ? { color: 'var(--primary)', opacity: 1 } : undefined
  const statusBorderClass = isRunning ? '' : 'text-muted-foreground'
  const shouldShowTodoTicker =
    todoTickerEnabled && todoTickerAffirmation.trim().length > 0 && mode === 'work' && isRunning
  const todoTickerText = useMemo(() => todoTickerAffirmation.trim(), [todoTickerAffirmation])

  const start = (): void => setIsRunning(true)
  const pause = (): void => setIsRunning(false)
  const reset = (): void => {
    setIsRunning(false)
    setRemainingSeconds(durations[mode] * 60)
  }
  const switchMode = (nextMode: Mode): void => {
    setMode(nextMode)
    setRemainingSeconds(durations[nextMode] * 60)
    setIsRunning(false)
  }
  const updateDraftDuration = (key: keyof Durations, value: string): void => {
    const parsed = Number.parseInt(value, 10)
    const safeValue = Number.isFinite(parsed) && parsed > 0 ? parsed : 1
    setDraftDurations((prev) => ({ ...prev, [key]: safeValue }))
  }
  const updateDraftDailyGoal = (value: string): void => {
    const trimmed = value.trim()
    if (!trimmed) {
      setDraftDailyGoal('')
      return
    }
    const parsed = Number.parseInt(trimmed, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setDraftDailyGoal('')
      return
    }
    const clamped = Math.min(parsed, 24)
    setDraftDailyGoal(String(clamped))
  }
  const applySettings = (): void => {
    if (draftHotkeys.start === draftHotkeys.pause) {
      setHotkeyError('Hotkeys for start and pause must be different.')
      return
    }

    setDurations(draftDurations)
    setHotkeys(draftHotkeys)
    setHotkeyModifier(draftHotkeyModifier)
    setDailyGoal(draftDailyGoal ? Number.parseInt(draftDailyGoal, 10) : null)
    setTodoTickerEnabled(draftTodoTickerEnabled)
    setTodoTickerAffirmation(draftTodoTickerAffirmation.trim())
    setHotkeyError('')
    setRemainingSeconds(draftDurations[mode] * 60)
    setIsRunning(false)
    setSettingsOpen(false)
  }

  useEffect(() => {
    const wasOpen = prevSettingsOpenRef.current
    prevSettingsOpenRef.current = settingsOpen
    if (!settingsOpen || wasOpen) return

    setDraftDurations(durations)
    setDraftHotkeys(hotkeys)
    setDraftHotkeyModifier(hotkeyModifier)
    setDraftDailyGoal(dailyGoal !== null ? String(dailyGoal) : '')
    setDraftTodoTickerEnabled(todoTickerEnabled)
    setDraftTodoTickerAffirmation(todoTickerAffirmation)
    setHotkeyError('')
  }, [
    settingsOpen,
    durations,
    hotkeys,
    hotkeyModifier,
    dailyGoal,
    todoTickerEnabled,
    todoTickerAffirmation
  ])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    const payload: PersistedState = {
      durations,
      mode,
      completedWorkSessions,
      autoStartNext,
      remainingSeconds,
      isRunning,
      updatedAt: Date.now(),
      hotkeys,
      hotkeyModifier,
      theme,
      dailyGoal,
      todoTicker: {
        enabled: todoTickerEnabled,
        affirmation: todoTickerAffirmation
      }
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  }, [
    autoStartNext,
    completedWorkSessions,
    durations,
    hotkeyModifier,
    hotkeys,
    isRunning,
    mode,
    remainingSeconds,
    theme,
    dailyGoal,
    todoTickerEnabled,
    todoTickerAffirmation
  ])

  return {
    durations,
    draftDurations,
    setDraftDurations,
    mode,
    completedWorkSessions,
    autoStartNext,
    setAutoStartNext,
    remainingSeconds,
    isRunning,
    hotkeys,
    draftHotkeys,
    setDraftHotkeys,
    hotkeyModifier,
    draftHotkeyModifier,
    setDraftHotkeyModifier,
    theme,
    setTheme,
    dailyGoal,
    todoTickerEnabled,
    todoTickerAffirmation,
    draftTodoTickerEnabled,
    setDraftTodoTickerEnabled,
    draftTodoTickerAffirmation,
    setDraftTodoTickerAffirmation,
    draftDailyGoal,
    setDraftDailyGoal,
    hotkeyError,
    settingsOpen,
    setSettingsOpen,
    statisticsOpen,
    setStatisticsOpen,
    asciiProgressBar,
    displayTime,
    statusAsciiBox,
    statusBorderStyle,
    statusBorderClass,
    shouldShowTodoTicker,
    todoTickerText,
    start,
    pause,
    reset,
    switchMode,
    updateDraftDuration,
    updateDraftDailyGoal,
    applySettings
  }
}
