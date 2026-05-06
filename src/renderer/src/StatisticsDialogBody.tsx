import { useCallback, useEffect, useState } from 'react'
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
}

export function StatisticsDialogBody({ open }: StatisticsDialogBodyProps): React.JSX.Element {
  const [data, setData] = useState<StatsSummary | null>(null)
  const [error, setError] = useState<string>('')

  const load = useCallback(async (): Promise<void> => {
    setError('')
    try {
      const summary = await window.api.getStatistics()
      setData(summary)
    } catch {
      setError('Не удалось загрузить статистику.')
    }
  }, [])

  useEffect(() => {
    if (!open) return
    void load()
  }, [open, load])

  return (
    <div className="min-h-0 space-y-3 overflow-y-auto pr-1">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
          Обновить
        </Button>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {data ? (
        <div className="flex flex-col gap-4 text-sm">
          <section className="space-y-2">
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
