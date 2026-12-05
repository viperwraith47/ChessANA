import type { ChessComGame } from '../analysis/types'

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export function formatClock(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${minutes}m ${remainder.toString().padStart(2, '0')}s`
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`
  return formatClock(ms)
}

export function formatDate(value?: string): string | null {
  if (!value) return null
  const normalized = value.replace(/\./g, '-')
  const parts = normalized.split('-')
  if (parts.length < 3) return value
  const [year, month, day] = parts
  if (!year || year.includes('?')) return null
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  if (!month || month.includes('?')) return year
  const monthName = Number(month) >= 1 && Number(month) <= 12 ? months[Number(month) - 1] : month
  if (!day || day.includes('?')) return `${monthName} ${year}`
  return `${Number(day)} ${monthName} ${year}`
}

export function formatResult(result: string): string {
  if (result === '1-0') return '1–0'
  if (result === '0-1') return '0–1'
  if (result === '1/2-1/2') return '½–½'
  return result || '*'
}


export function chessComResult(game: ChessComGame): string {
  if (game.white.result === 'win') return '1–0'
  if (game.black.result === 'win') return '0–1'
  const draws = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'])
  if (draws.has(game.white.result ?? '') || draws.has(game.black.result ?? '')) return '½–½'
  return '—'
}

export function chessComDate(endTime: number): string {
  if (!endTime) return 'Unknown date'
  return new Date(endTime * 1000).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function timeClassLabel(value: string): string {
  if (!value) return 'Chess'
  return value.charAt(0).toUpperCase() + value.slice(1)
}

