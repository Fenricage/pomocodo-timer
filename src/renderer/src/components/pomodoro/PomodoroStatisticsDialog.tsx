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
import { StatisticsDialogBody } from '@/StatisticsDialogBody'

type PomodoroStatisticsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  dailyGoal: number | null
}

export function PomodoroStatisticsDialog({
  open,
  onOpenChange,
  dailyGoal
}: PomodoroStatisticsDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
        <StatisticsDialogBody open={open} dailyGoal={dailyGoal} />
        <DialogFooter className="shrink-0 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Закрыть
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
