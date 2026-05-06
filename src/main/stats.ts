import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'

export const STATS_VERSION = 1 as const

export type SessionMode = 'work' | 'shortBreak' | 'longBreak'

export type DayStats = {
  work: number
  shortBreak: number
  longBreak: number
}

export type StatsFile = {
  version: typeof STATS_VERSION
  byDay: Record<string, DayStats>
}

export type StatsSummary = {
  totals: DayStats
  recentDays: Array<{ date: string } & DayStats>
}

function statsFilePath(): string {
  return join(app.getPath('userData'), 'pomodoro-stats.json')
}

function emptyDay(): DayStats {
  return { work: 0, shortBreak: 0, longBreak: 0 }
}

export function loadStats(): StatsFile {
  const path = statsFilePath()
  if (!existsSync(path)) {
    return { version: STATS_VERSION, byDay: {} }
  }
  try {
    const raw = readFileSync(path, 'utf-8')
    const data = JSON.parse(raw) as Partial<StatsFile>
    if (data?.version !== STATS_VERSION || typeof data.byDay !== 'object' || data.byDay === null) {
      return { version: STATS_VERSION, byDay: {} }
    }
    return { version: STATS_VERSION, byDay: data.byDay }
  } catch {
    return { version: STATS_VERSION, byDay: {} }
  }
}

function saveStats(data: StatsFile): void {
  writeFileSync(statsFilePath(), JSON.stringify(data), 'utf-8')
}

export function resetStats(): void {
  saveStats({ version: STATS_VERSION, byDay: {} })
}

function todayKey(d = new Date()): string {
  return d.toISOString().slice(0, 10)
}

export function recordCompletedSession(mode: SessionMode): void {
  const stats = loadStats()
  const key = todayKey()
  if (!stats.byDay[key]) {
    stats.byDay[key] = emptyDay()
  }
  stats.byDay[key][mode]++
  saveStats(stats)
}

export function getStatsSummary(): StatsSummary {
  const stats = loadStats()
  const totals = emptyDay()
  for (const d of Object.values(stats.byDay)) {
    totals.work += d.work
    totals.shortBreak += d.shortBreak
    totals.longBreak += d.longBreak
  }
  const recentDays = Object.entries(stats.byDay)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 30)
    .map(([date, v]) => ({
      date,
      work: v.work,
      shortBreak: v.shortBreak,
      longBreak: v.longBreak
    }))
  return { totals, recentDays }
}

function isSessionMode(value: unknown): value is SessionMode {
  return value === 'work' || value === 'shortBreak' || value === 'longBreak'
}

export function tryRecordCompletedSession(mode: unknown): boolean {
  if (!isSessionMode(mode)) return false
  recordCompletedSession(mode)
  return true
}
