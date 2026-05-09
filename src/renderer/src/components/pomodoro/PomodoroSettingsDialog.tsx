import type { Dispatch, SetStateAction } from 'react'
import { Button } from '@/components/ui/button'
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
import { hotkeyLabel, normalizeHotkeyInput } from '@/pomodoro/persistedState'
import type { Durations, HotkeyModifier, Hotkeys, Theme } from '@/pomodoro/types'

type PomodoroSettingsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  autoStartNext: boolean
  onAutoStartNextToggle: () => void
  draftDurations: Durations
  onDraftDurationChange: (key: keyof Durations, value: string) => void
  draftHotkeys: Hotkeys
  onDraftHotkeysChange: Dispatch<SetStateAction<Hotkeys>>
  draftHotkeyModifier: HotkeyModifier
  onDraftHotkeyModifierChange: (modifier: HotkeyModifier) => void
  hotkeyError: string
  draftDailyGoal: string
  onDraftDailyGoalChange: (value: string) => void
  onClearDailyGoal: () => void
  theme: Theme
  onThemeChange: (theme: Theme) => void
  draftTodoTickerEnabled: boolean
  onDraftTodoTickerEnabledToggle: () => void
  draftTodoTickerAffirmation: string
  onDraftTodoTickerAffirmationChange: (value: string) => void
  onSave: () => void
}

export function PomodoroSettingsDialog({
  open,
  onOpenChange,
  autoStartNext,
  onAutoStartNextToggle,
  draftDurations,
  onDraftDurationChange,
  draftHotkeys,
  onDraftHotkeysChange,
  draftHotkeyModifier,
  onDraftHotkeyModifierChange,
  hotkeyError,
  draftDailyGoal,
  onDraftDailyGoalChange,
  onClearDailyGoal,
  theme,
  onThemeChange,
  draftTodoTickerEnabled,
  onDraftTodoTickerEnabledToggle,
  draftTodoTickerAffirmation,
  onDraftTodoTickerAffirmationChange,
  onSave
}: PomodoroSettingsDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost">Настроить</Button>
      </DialogTrigger>
      <DialogContent className="grid h-screen w-screen max-h-none max-w-none grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-none p-4 sm:max-w-none">
        <DialogHeader>
          <DialogTitle>Длительности</DialogTitle>
          <DialogDescription>Настрой рабочую и перерывные сессии в минутах.</DialogDescription>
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
                onChange={(event) => onDraftDurationChange('work', event.target.value)}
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
                onChange={(event) => onDraftDurationChange('shortBreak', event.target.value)}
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
                onChange={(event) => onDraftDurationChange('longBreak', event.target.value)}
                placeholder="15"
              />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-md border p-3">
            <p className="text-sm text-muted-foreground">Автозапуск следующего интервала</p>
            <Button
              type="button"
              variant={autoStartNext ? 'default' : 'outline'}
              onClick={onAutoStartNextToggle}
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
                onClick={() => onDraftHotkeyModifierChange('alt')}
              >
                Alt
              </Button>
              <Button
                type="button"
                variant={draftHotkeyModifier === 'ctrl' ? 'default' : 'outline'}
                onClick={() => onDraftHotkeyModifierChange('ctrl')}
              >
                Ctrl
              </Button>
              <Button
                type="button"
                variant={draftHotkeyModifier === 'ctrlShift' ? 'default' : 'outline'}
                onClick={() => onDraftHotkeyModifierChange('ctrlShift')}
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
                    onDraftHotkeysChange((prev) => ({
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
                    onDraftHotkeysChange((prev) => ({
                      ...prev,
                      pause: normalizeHotkeyInput(event.target.value) || prev.pause
                    }))
                  }
                  placeholder="P"
                  maxLength={1}
                />
              </div>
            </div>
            {hotkeyError ? <p className="mt-2 text-xs text-destructive">{hotkeyError}</p> : null}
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
                onChange={(event) => onDraftDailyGoalChange(event.target.value)}
                placeholder="Например, 8"
              />
              <Button type="button" variant="outline" onClick={onClearDailyGoal}>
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
                onClick={() => onThemeChange('light')}
              >
                Light
              </Button>
              <Button
                type="button"
                size="sm"
                variant={theme === 'dark' ? 'default' : 'outline'}
                onClick={() => onThemeChange('dark')}
              >
                Dark
              </Button>
              <Button
                type="button"
                size="sm"
                variant={theme === 'gruvbox' ? 'default' : 'outline'}
                onClick={() => onThemeChange('gruvbox')}
              >
                Gruvbox
              </Button>
              <Button
                type="button"
                size="sm"
                variant={theme === 'marathon' ? 'default' : 'outline'}
                onClick={() => onThemeChange('marathon')}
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
                onClick={onDraftTodoTickerEnabledToggle}
              >
                {draftTodoTickerEnabled ? 'On' : 'Off'}
              </Button>
            </div>
            <Input
              value={draftTodoTickerAffirmation}
              onChange={(event) => onDraftTodoTickerAffirmationChange(event.target.value)}
              placeholder="Например: Я двигаюсь к своим целям спокойно и уверенно"
              maxLength={240}
            />
          </div>
        </div>
        <DialogFooter className="shrink-0 pt-2">
          <Button onClick={onSave}>Сохранить</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
