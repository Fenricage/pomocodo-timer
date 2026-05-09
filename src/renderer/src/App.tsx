import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { StatisticsDialogBody } from '@/StatisticsDialogBody'

type Mode = 'work' | 'shortBreak' | 'longBreak'

type Durations = {
  work: number
  shortBreak: number
  longBreak: number
}

type Hotkeys = {
  start: string
  pause: string
}

type HotkeyModifier = 'alt' | 'ctrl' | 'ctrlShift'
type Theme = 'light' | 'dark' | 'gruvbox' | 'marathon'
type TodoTicker = {
  enabled: boolean
  affirmation: string
}

const MODE_LABEL: Record<Mode, string> = {
  work: 'Work',
  shortBreak: 'Short break',
  longBreak: 'Long break'
}

const DEFAULT_DURATIONS: Durations = {
  work: 25,
  shortBreak: 5,
  longBreak: 15
}
const DEFAULT_HOTKEYS: Hotkeys = {
  start: 'KeyS',
  pause: 'KeyP'
}
const DEFAULT_HOTKEY_MODIFIER: HotkeyModifier = 'alt'
const DEFAULT_THEME: Theme = 'light'
const MAX_TODO_ITEMS = 5
const DEFAULT_TODO_TICKER: TodoTicker = {
  enabled: false,
  affirmation: ''
}

const LONG_BREAK_EVERY = 4
const STORAGE_KEY = 'pomodoro-settings-v1'

type PersistedState = {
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

type InitialState = {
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
  return (
    value === 'light' ||
    value === 'dark' ||
    value === 'gruvbox' ||
    value === 'marathon'
  )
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

function normalizeHotkeyInput(value: string): string {
  const letter = value.trim().toUpperCase().slice(0, 1)
  return /^[A-Z]$/.test(letter) ? `Key${letter}` : ''
}

function hotkeyLabel(code: string): string {
  return code.replace('Key', '')
}

function parsePersistedState(raw: string | null): PersistedState | null {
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
      const anyTicker = rawTodoTicker as { enabled: boolean; affirmation?: string; items?: string[] }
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

function getInitialState(): InitialState {
  const persisted = parsePersistedState(window.localStorage.getItem(STORAGE_KEY))
  const durations = persisted?.durations ?? DEFAULT_DURATIONS
  const hotkeys = persisted?.hotkeys ?? DEFAULT_HOTKEYS
  const hotkeyModifier = persisted?.hotkeyModifier ?? DEFAULT_HOTKEY_MODIFIER
  const theme = persisted?.theme ?? DEFAULT_THEME
  const dailyGoal = persisted?.dailyGoal ?? null
  const todoTicker = persisted?.todoTicker ?? DEFAULT_TODO_TICKER
  const mode = persisted?.mode ?? 'work'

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

function App(): React.JSX.Element {
  const [initialState] = useState<InitialState>(() => getInitialState())
  const [durations, setDurations] = useState<Durations>(initialState.durations)
  const [draftDurations, setDraftDurations] = useState<Durations>(initialState.durations)
  const [mode, setMode] = useState<Mode>(initialState.mode)
  const [completedWorkSessions, setCompletedWorkSessions] = useState<number>(
    initialState.completedWorkSessions
  )
  const [autoStartNext, setAutoStartNext] = useState<boolean>(initialState.autoStartNext)
  const [remainingSeconds, setRemainingSeconds] = useState<number>(initialState.remainingSeconds)
  const [isRunning, setIsRunning] = useState<boolean>(initialState.isRunning)
  const [hotkeys, setHotkeys] = useState<Hotkeys>(initialState.hotkeys)
  const [draftHotkeys, setDraftHotkeys] = useState<Hotkeys>(initialState.hotkeys)
  const [hotkeyModifier, setHotkeyModifier] = useState<HotkeyModifier>(initialState.hotkeyModifier)
  const [draftHotkeyModifier, setDraftHotkeyModifier] = useState<HotkeyModifier>(
    initialState.hotkeyModifier
  )
  const [theme, setTheme] = useState<Theme>(initialState.theme)
  const [dailyGoal, setDailyGoal] = useState<number | null>(initialState.dailyGoal)
  const [todoTickerEnabled, setTodoTickerEnabled] = useState<boolean>(initialState.todoTicker.enabled)
  const [todoTickerAffirmation, setTodoTickerAffirmation] = useState<string>(
    initialState.todoTicker.affirmation
  )
  const [draftTodoTickerEnabled, setDraftTodoTickerEnabled] = useState<boolean>(
    initialState.todoTicker.enabled
  )
  const [draftTodoTickerAffirmation, setDraftTodoTickerAffirmation] = useState<string>(
    initialState.todoTicker.affirmation
  )
  const [draftDailyGoal, setDraftDailyGoal] = useState<string>(
    initialState.dailyGoal ? String(initialState.dailyGoal) : ''
  )
  const [hotkeyError, setHotkeyError] = useState<string>('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [statisticsOpen, setStatisticsOpen] = useState(false)
  const sessionEndHandledRef = useRef(false)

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

  useEffect(() => {
    if (!isRunning) return

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        const nextValue = prev - 1
        return nextValue > 0 ? nextValue : 0
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isRunning])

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

  const progressPercent = useMemo(() => {
    const total = Math.max(1, durations[mode] * 60)
    return Math.max(0, Math.min(100, ((total - remainingSeconds) / total) * 100))
  }, [durations, mode, remainingSeconds])

  const asciiProgressBar = useMemo(() => {
    const barWidth = 48
    const filled = Math.round((progressPercent / 100) * barWidth)
    const empty = barWidth - filled
    return `[${'#'.repeat(filled)}${'.'.repeat(empty)}] ${Math.round(progressPercent)}%`
  }, [progressPercent])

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
  const todoTickerText = useMemo(
    () => todoTickerAffirmation.trim(),
    [todoTickerAffirmation]
  )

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
  const applyDuration = (): void => {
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

  return (
    <>
      {shouldShowTodoTicker ? (
        <div className="ticker-strip fixed inset-x-0 top-0 z-50 bg-accent py-1 text-xs text-accent-foreground">
          <div className="ticker-track" aria-label="Список дел">
            <span>{todoTickerText}</span>
            <span aria-hidden>{todoTickerText}</span>
          </div>
        </div>
      ) : null}
      <main className="flex h-screen min-h-0 items-stretch justify-center bg-background p-4">
        <Card
        data-has-ticker={shouldShowTodoTicker ? 'true' : 'false'}
        className={`h-full min-h-0 w-full [&>[data-corner-plus]]:transition-transform [&>[data-corner-plus]]:duration-1000 ${
          isRunning
            ? '[&>[data-corner-plus]]:text-primary [&>[data-corner-plus]]:opacity-100 [&>[data-corner-plus]]:rotate-[135deg]'
            : '[&>[data-corner-plus]]:rotate-0'
        }`}
      >
        <CardHeader className="shrink-0 flex flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <CardTitle
            aria-label="Pomodoro Timer"
            className="min-w-0 text-xs font-normal text-muted-foreground"
          >
            <span aria-hidden className="select-none">
              {'/* '}
            </span>
            Pomodoro Timer
            <span aria-hidden className="select-none">
              {' */'}
            </span>
          </CardTitle>
          <div
            className="shrink-0 text-muted-foreground select-none"
            role="status"
            aria-label={`Режим ${MODE_LABEL[mode]}, цикл ${completedWorkSessions % LONG_BREAK_EVERY} из ${LONG_BREAK_EVERY}`}
          >
            <pre className="m-0 font-mono text-[10px] leading-[1.15] tracking-normal sm:text-xs">
              <span className={statusBorderClass} style={statusBorderStyle}>
                +
              </span>
              <span className={statusBorderClass} style={statusBorderStyle}>
                {statusAsciiBox.horizontal}
              </span>
              <span className={statusBorderClass} style={statusBorderStyle}>
                +
              </span>
              {'\n'}
              <span className={statusBorderClass} style={statusBorderStyle}>
                |
              </span>{' '}
              <span className="text-muted-foreground">{statusAsciiBox.inner}</span>{' '}
              <span className={statusBorderClass} style={statusBorderStyle}>
                |
              </span>
              {'\n'}
              <span className={statusBorderClass} style={statusBorderStyle}>
                +
              </span>
              <span className={statusBorderClass} style={statusBorderStyle}>
                {statusAsciiBox.horizontal}
              </span>
              <span className={statusBorderClass} style={statusBorderStyle}>
                +
              </span>
            </pre>
          </div>
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col gap-5">
          <div className="grid shrink-0 grid-cols-3 gap-2">
            <Button
              variant={mode === 'work' ? 'default' : 'outline'}
              onClick={() => switchMode('work')}
            >
              Work
            </Button>
            <Button
              variant={mode === 'shortBreak' ? 'default' : 'outline'}
              onClick={() => switchMode('shortBreak')}
            >
              Short
            </Button>
            <Button
              variant={mode === 'longBreak' ? 'default' : 'outline'}
              onClick={() => switchMode('longBreak')}
            >
              Long
            </Button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4">
            <div className="font-timer text-center text-7xl leading-none font-normal tracking-wide">
              {displayTime}
            </div>
            <div className="w-full text-center text-sm tracking-tight">
              {asciiProgressBar}
            </div>
          </div>
          <div className="grid shrink-0 grid-cols-3 gap-2">
            <Button onClick={start} disabled={isRunning || remainingSeconds === 0}>
              Start
            </Button>
            <Button variant="secondary" onClick={pause} disabled={!isRunning}>
              Pause
            </Button>
            <Button variant="outline" onClick={reset}>
              Reset
            </Button>
          </div>
        </CardContent>
        <CardFooter className="mt-auto shrink-0 flex flex-wrap items-center gap-2">
          <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost">Настроить</Button>
            </DialogTrigger>
            <DialogContent className="grid h-screen w-screen max-h-none max-w-none grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-none p-4 sm:max-w-none">
              <DialogHeader>
                <DialogTitle>Длительности</DialogTitle>
                <DialogDescription>
                  Настрой рабочую и перерывные сессии в минутах.
                </DialogDescription>
              </DialogHeader>
              <div className="min-h-0 space-y-3 overflow-y-auto pr-1">
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Work</p>
                    <Input
                      type="number"
                      min={1}
                      step={1}
                      value={String(draftDurations.work)}
                      onChange={(event) => updateDraftDuration('work', event.target.value)}
                      placeholder="25"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Short break</p>
                    <Input
                      type="number"
                      min={1}
                      step={1}
                      value={String(draftDurations.shortBreak)}
                      onChange={(event) => updateDraftDuration('shortBreak', event.target.value)}
                      placeholder="5"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Long break</p>
                    <Input
                      type="number"
                      min={1}
                      step={1}
                      value={String(draftDurations.longBreak)}
                      onChange={(event) => updateDraftDuration('longBreak', event.target.value)}
                      placeholder="15"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-md border p-3">
                  <p className="text-sm text-muted-foreground">Автозапуск следующего интервала</p>
                  <Button
                    type="button"
                    variant={autoStartNext ? 'default' : 'outline'}
                    onClick={() => setAutoStartNext((prev) => !prev)}
                  >
                    {autoStartNext ? 'On' : 'Off'}
                  </Button>
                </div>
                <div className="rounded-md border p-3">
                  <p className="mb-2 text-sm text-muted-foreground">
                    Горячие клавиши (модификатор + буква)
                  </p>
                  <div className="mb-3 grid grid-cols-3 gap-2">
                    <Button
                      type="button"
                      variant={draftHotkeyModifier === 'alt' ? 'default' : 'outline'}
                      onClick={() => setDraftHotkeyModifier('alt')}
                    >
                      Alt
                    </Button>
                    <Button
                      type="button"
                      variant={draftHotkeyModifier === 'ctrl' ? 'default' : 'outline'}
                      onClick={() => setDraftHotkeyModifier('ctrl')}
                    >
                      Ctrl
                    </Button>
                    <Button
                      type="button"
                      variant={draftHotkeyModifier === 'ctrlShift' ? 'default' : 'outline'}
                      onClick={() => setDraftHotkeyModifier('ctrlShift')}
                    >
                      Ctrl+Shift
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Start</p>
                      <Input
                        value={hotkeyLabel(draftHotkeys.start)}
                        onChange={(event) =>
                          setDraftHotkeys((prev) => ({
                            ...prev,
                            start: normalizeHotkeyInput(event.target.value) || prev.start
                          }))
                        }
                        placeholder="S"
                        maxLength={1}
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Pause</p>
                      <Input
                        value={hotkeyLabel(draftHotkeys.pause)}
                        onChange={(event) =>
                          setDraftHotkeys((prev) => ({
                            ...prev,
                            pause: normalizeHotkeyInput(event.target.value) || prev.pause
                          }))
                        }
                        placeholder="P"
                        maxLength={1}
                      />
                    </div>
                  </div>
                  {hotkeyError ? (
                    <p className="mt-2 text-xs text-destructive">{hotkeyError}</p>
                  ) : null}
                </div>
                <div className="rounded-md border p-3">
                  <p className="mb-2 text-sm text-muted-foreground">Цель на день (помидоров)</p>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      max={24}
                      step={1}
                      value={draftDailyGoal}
                      onChange={(event) => updateDraftDailyGoal(event.target.value)}
                      placeholder="Например, 8"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setDraftDailyGoal('')
                      }}
                    >
                      Без цели
                    </Button>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Если цель не указана, трекер в статистике скрыт.
                  </p>
                </div>
                <div className="rounded-md border p-3">
                  <p className="mb-2 text-sm text-muted-foreground">Тема</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Button
                      type="button"
                      size="sm"
                      variant={theme === 'light' ? 'default' : 'outline'}
                      onClick={() => setTheme('light')}
                    >
                      Light
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={theme === 'dark' ? 'default' : 'outline'}
                      onClick={() => setTheme('dark')}
                    >
                      Dark
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={theme === 'gruvbox' ? 'default' : 'outline'}
                      onClick={() => setTheme('gruvbox')}
                    >
                      Gruvbox
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={theme === 'marathon' ? 'default' : 'outline'}
                      onClick={() => setTheme('marathon')}
                    >
                      Marathon
                    </Button>
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <p className="mb-2 text-sm text-muted-foreground">Бегущая строка — аффирмация</p>
                  <div className="flex items-center justify-between gap-2 pb-3">
                    <p className="text-sm text-muted-foreground">Включить</p>
                    <Button
                      type="button"
                      variant={draftTodoTickerEnabled ? 'default' : 'outline'}
                      onClick={() => setDraftTodoTickerEnabled((prev) => !prev)}
                    >
                      {draftTodoTickerEnabled ? 'On' : 'Off'}
                    </Button>
                  </div>
                  <Input
                    value={draftTodoTickerAffirmation}
                    onChange={(event) => setDraftTodoTickerAffirmation(event.target.value)}
                    placeholder="Например: Я двигаюсь к своим целям спокойно и уверенно"
                    maxLength={240}
                  />
                </div>
              </div>
              <DialogFooter className="shrink-0 pt-2">
                <Button onClick={applyDuration}>Сохранить</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={statisticsOpen} onOpenChange={setStatisticsOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost">Статистика</Button>
            </DialogTrigger>
            <DialogContent className="grid h-screen w-screen max-h-none max-w-none grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-none p-4 sm:max-w-none">
              <DialogHeader>
                <DialogTitle>Статистика</DialogTitle>
                <DialogDescription>
                  Завершённые интервалы по таймеру, сгруппированные по дням.
                </DialogDescription>
              </DialogHeader>
              <StatisticsDialogBody open={statisticsOpen} dailyGoal={dailyGoal} />
              <DialogFooter className="shrink-0 pt-2">
                <Button type="button" variant="outline" onClick={() => setStatisticsOpen(false)}>
                  Закрыть
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardFooter>
      </Card>
    </main>
    </>
  )
}

export default App
