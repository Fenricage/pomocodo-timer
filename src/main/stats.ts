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

function nonNegativeInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0
  return Math.floor(value)
}

function coerceDayStats(value: unknown): DayStats {
  if (!value || typeof value !== 'object') return emptyDay()
  const v = value as Record<string, unknown>
  return {
    work: nonNegativeInt(v.work),
    shortBreak: nonNegativeInt(v.shortBreak),
    longBreak: nonNegativeInt(v.longBreak)
  }
}

const ISO_DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

function normalizeByDay(raw: Record<string, unknown>): Record<string, DayStats> {
  const out: Record<string, DayStats> = {}
  for (const [key, val] of Object.entries(raw)) {
    if (!ISO_DATE_KEY.test(key)) continue
    out[key] = coerceDayStats(val)
  }
  return out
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
    return { version: STATS_VERSION, byDay: normalizeByDay(data.byDay as Record<string, unknown>) }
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

/** Локальная календарная дата (как в UI статистики), не UTC из ISO. */
function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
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
