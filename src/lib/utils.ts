import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M'
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K'
  }
  return num.toLocaleString()
}

export function formatDuration(minutes: number): string {
  if (minutes < 1) {
    return `${Math.round(minutes * 60)}s`
  }
  if (minutes < 60) {
    return `${Math.round(minutes)}m`
  }
  if (minutes < 1440) {
    const hours = Math.floor(minutes / 60)
    const mins = Math.round(minutes % 60)
    return mins ? `${hours}h ${mins}m` : `${hours}h`
  }
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  return hours ? `${days}d ${hours}h` : `${days}d`
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const PERSON_COLORS = [
  'hsl(333, 81%, 55%)', // Instagram accent
  'hsl(262, 83%, 58%)', // Purple
  'hsl(24, 95%, 53%)',  // Orange
  'hsl(199, 89%, 48%)', // Blue
  'hsl(340, 82%, 52%)', // Pink
  'hsl(47, 96%, 53%)',  // Yellow
]

const PERSON_BG_COLORS = [
  'bg-instagram/10',
  'bg-purple-500/10',
  'bg-orange-500/10',
  'bg-blue-500/10',
  'bg-pink-500/10',
  'bg-yellow-500/10',
]

const PERSON_TEXT_COLORS = [
  'text-instagram',
  'text-purple-500',
  'text-orange-500',
  'text-blue-500',
  'text-pink-500',
  'text-yellow-500',
]

/**
 * Get a consistent color for a participant based on their position in the participants array.
 * This ensures the same participant always gets the same color regardless of sorting.
 */
export function getPersonColor(name: string, participants: string[]): string {
  const index = participants.indexOf(name)
  return PERSON_COLORS[(index >= 0 ? index : 0) % PERSON_COLORS.length]
}

/**
 * Get a consistent background color class for a participant.
 */
export function getPersonBgColor(name: string, participants: string[]): string {
  const index = participants.indexOf(name)
  return PERSON_BG_COLORS[(index >= 0 ? index : 0) % PERSON_BG_COLORS.length]
}

/**
 * Get a consistent text color class for a participant.
 */
export function getPersonTextColor(name: string, participants: string[]): string {
  const index = participants.indexOf(name)
  return PERSON_TEXT_COLORS[(index >= 0 ? index : 0) % PERSON_TEXT_COLORS.length]
}
