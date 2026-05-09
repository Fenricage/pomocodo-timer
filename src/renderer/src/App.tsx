import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { PomodoroSettingsDialog } from '@/components/pomodoro/PomodoroSettingsDialog'
import { PomodoroStatisticsDialog } from '@/components/pomodoro/PomodoroStatisticsDialog'
import { usePomodoroApp } from '@/hooks/usePomodoroApp'
import { LONG_BREAK_EVERY, MODE_LABEL } from '@/pomodoro/constants'

function App(): React.JSX.Element {
  const {
    draftDurations,
    mode,
    completedWorkSessions,
    autoStartNext,
    setAutoStartNext,
    remainingSeconds,
    isRunning,
    draftHotkeys,
    setDraftHotkeys,
    draftHotkeyModifier,
    setDraftHotkeyModifier,
    theme,
    setTheme,
    dailyGoal,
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
  } = usePomodoroApp()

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
              <div className="w-full text-center text-sm tracking-tight">{asciiProgressBar}</div>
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
            <PomodoroSettingsDialog
              open={settingsOpen}
              onOpenChange={setSettingsOpen}
              autoStartNext={autoStartNext}
              onAutoStartNextToggle={() => setAutoStartNext((prev) => !prev)}
              draftDurations={draftDurations}
              onDraftDurationChange={updateDraftDuration}
              draftHotkeys={draftHotkeys}
              onDraftHotkeysChange={setDraftHotkeys}
              draftHotkeyModifier={draftHotkeyModifier}
              onDraftHotkeyModifierChange={setDraftHotkeyModifier}
              hotkeyError={hotkeyError}
              draftDailyGoal={draftDailyGoal}
              onDraftDailyGoalChange={updateDraftDailyGoal}
              onClearDailyGoal={() => setDraftDailyGoal('')}
              theme={theme}
              onThemeChange={setTheme}
              draftTodoTickerEnabled={draftTodoTickerEnabled}
              onDraftTodoTickerEnabledToggle={() => setDraftTodoTickerEnabled((prev) => !prev)}
              draftTodoTickerAffirmation={draftTodoTickerAffirmation}
              onDraftTodoTickerAffirmationChange={setDraftTodoTickerAffirmation}
              onSave={applySettings}
            />
            <PomodoroStatisticsDialog
              open={statisticsOpen}
              onOpenChange={setStatisticsOpen}
              dailyGoal={dailyGoal}
            />
          </CardFooter>
        </Card>
      </main>
    </>
  )
}

export default App
