import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'

type DayStats = {
  work: number
  shortBreak: number
  longBreak: number
}

type StatsSummary = {
  totals: DayStats
  recentDays: Array<{ date: string } & DayStats>
}

function formatDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return isoDate
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

type StatisticsDialogBodyProps = {
  open: boolean
  dailyGoal: number | null
}

export function StatisticsDialogBody({
  open,
  dailyGoal
}: StatisticsDialogBodyProps): React.JSX.Element {
  const [data, setData] = useState<StatsSummary | null>(null)
  const [error, setError] = useState<string>('')
  const [resetConfirmVisible, setResetConfirmVisible] = useState(false)
  const [resetInput, setResetInput] = useState('')

  const load = useCallback(async (): Promise<void> => {
    setError('')
    try {
      const summary = await window.api.getStatistics()
      setData(summary)
      setResetConfirmVisible(false)
      setResetInput('')
    } catch {
      setError('Не удалось загрузить статистику.')
    }
  }, [])

  const handleReset = useCallback(async (): Promise<void> => {
    if (resetInput.trim().toLowerCase() !== 'delete') return
    try {
      await window.api.resetStatistics()
      await load()
    } catch {
      setError('Не удалось сбросить статистику.')
    }
  }, [load, resetInput])

  useEffect(() => {
    if (!open) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- загрузка при открытии диалога (async IPC)
    void load()
  }, [open, load])

  const todayGoalState = useMemo(() => {
    if (!data || !dailyGoal || dailyGoal <= 0) return null

    const now = new Date()
    const yyyy = now.getFullYear()
    const mm = String(now.getMonth() + 1).padStart(2, '0')
    const dd = String(now.getDate()).padStart(2, '0')
    const todayIso = `${yyyy}-${mm}-${dd}`

    const todayRow = data.recentDays.find((row) => row.date === todayIso)
    const completed = todayRow?.work ?? 0
    const filled = Math.min(completed, dailyGoal)

    return {
      completed,
      goal: dailyGoal,
      filled,
      slots: Array.from({ length: dailyGoal }, (_, index) => index < filled)
    }
  }, [data, dailyGoal])

  return (
    <div className="min-h-0 space-y-3 overflow-y-auto pr-1">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            Обновить
          </Button>
        </div>
        <div className="flex items-center gap-2">
          {!resetConfirmVisible ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setResetConfirmVisible(true)
                setResetInput('')
              }}
            >
              Сбросить статистику
            </Button>
          ) : (
            <div className="flex items-center gap-1 text-xs">
              <input
                autoFocus
                className="h-7 rounded-md border border-border bg-background px-2 text-xs outline-none"
                placeholder='Введите "delete"'
                value={resetInput}
                onChange={(event) => setResetInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    void handleReset()
                  }
                  if (event.key === 'Escape') {
                    setResetConfirmVisible(false)
                    setResetInput('')
                  }
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => {
                  setResetConfirmVisible(false)
                  setResetInput('')
                }}
                aria-label="Отменить сброс статистики"
              >
                ✕
              </Button>
            </div>
          )}
        </div>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {data ? (
        <div className="flex flex-col gap-4 text-sm">
          <section className="space-y-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Всего
                </h2>
                <ul className="space-y-1 font-mono text-xs">
                  <li>
                    Завершённых работ (помодоро):{' '}
                    <span className="text-foreground tabular-nums">{data.totals.work}</span>
                  </li>
                  <li>
                    Коротких перерывов:{' '}
                    <span className="text-foreground tabular-nums">{data.totals.shortBreak}</span>
                  </li>
                  <li>
                    Длинных перерывов:{' '}
                    <span className="text-foreground tabular-nums">{data.totals.longBreak}</span>
                  </li>
                </ul>
              </div>
              {todayGoalState ? (
                <div className="text-right text-xs">
                  <p className="mb-1 font-medium uppercase tracking-wide text-muted-foreground">
                    Цель на день
                  </p>
                  <p className="font-mono text-[11px] leading-none">
                    [
                    {todayGoalState.slots.map((filled, index) => (
                      <span
                        key={index}
                        className={
                          filled
                            ? 'text-accent-foreground bg-accent px-[1px] rounded-[2px]'
                            : 'text-muted-foreground'
                        }
                      >
                        /
                      </span>
                    ))}
                    ]
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    <span className="tabular-nums text-foreground">{todayGoalState.completed}</span>
                    <span> / {todayGoalState.goal}</span>
                  </p>
                </div>
              ) : null}
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              По дням (до 30 записей)
            </h2>
            {data.recentDays.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Пока нет данных — завершите интервал по таймеру, чтобы запись появилась здесь.
              </p>
            ) : (
              <div className="pr-1">
                <table className="w-full border-collapse text-left font-mono text-[11px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-1.5 pr-2 font-normal">Дата</th>
                      <th className="py-1.5 pr-2 text-right font-normal tabular-nums">Работа</th>
                      <th className="py-1.5 pr-2 text-right font-normal tabular-nums">Короткий</th>
                      <th className="py-1.5 text-right font-normal tabular-nums">Длинный</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentDays.map((row) => (
                      <tr key={row.date} className="border-b border-border/60">
                        <td className="py-1.5 pr-2 text-muted-foreground">
                          {formatDayLabel(row.date)}
                        </td>
                        <td className="py-1.5 pr-2 text-right tabular-nums">{row.work}</td>
                        <td className="py-1.5 pr-2 text-right tabular-nums">{row.shortBreak}</td>
                        <td className="py-1.5 text-right tabular-nums">{row.longBreak}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : !error && open ? (
        <p className="text-xs text-muted-foreground">Загрузка…</p>
      ) : null}
    </div>
  )
}
