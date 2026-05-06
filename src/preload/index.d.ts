import { ElectronAPI } from '@electron-toolkit/preload'

type StatsDayRow = {
  date: string
  work: number
  shortBreak: number
  longBreak: number
}

type StatsSummary = {
  totals: { work: number; shortBreak: number; longBreak: number }
  recentDays: StatsDayRow[]
}

interface AppAPI {
  notify: (title: string, body: string) => Promise<void>
  recordCompletedSession: (mode: 'work' | 'shortBreak' | 'longBreak') => Promise<boolean>
  getStatistics: () => Promise<StatsSummary>
  resetStatistics: () => Promise<boolean>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: AppAPI
  }
}
