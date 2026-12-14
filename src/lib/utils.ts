// Hilfsfunktionen

import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO } from 'date-fns'
import { de } from 'date-fns/locale'

// --------------------------------------------
// CSS Klassen Merger
// --------------------------------------------
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// --------------------------------------------
// Datum Formatierung
// --------------------------------------------
export function formatBirthDate(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'dd.MM.', { locale: de })
}

export function formatBirthDateWithYear(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'dd.MM.yyyy', { locale: de })
}

export function getAge(birthDate: Date | string): number {
  const d = typeof birthDate === 'string' ? parseISO(birthDate) : birthDate
  const today = new Date()
  let age = today.getFullYear() - d.getFullYear()
  const m = today.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) {
    age--
  }
  return age
}

export function getDaysUntilBirthday(birthDate: Date | string): number {
  const d = typeof birthDate === 'string' ? parseISO(birthDate) : birthDate
  const today = new Date()
  const nextBirthday = new Date(today.getFullYear(), d.getMonth(), d.getDate())
  
  if (nextBirthday < today) {
    nextBirthday.setFullYear(today.getFullYear() + 1)
  }
  
  const diffTime = nextBirthday.getTime() - today.getTime()
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

export function isBirthdayToday(birthDate: Date | string): boolean {
  const d = typeof birthDate === 'string' ? parseISO(birthDate) : birthDate
  const today = new Date()
  return d.getMonth() === today.getMonth() && d.getDate() === today.getDate()
}

export function isBirthdayThisWeek(birthDate: Date | string): boolean {
  return getDaysUntilBirthday(birthDate) <= 7
}

// --------------------------------------------
// Discord ID Helfer
// --------------------------------------------
export function isValidDiscordId(id: string): boolean {
  return /^\d{17,19}$/.test(id)
}

export function discordIdToTimestamp(id: string): Date {
  // Discord Snowflake zu Timestamp
  const timestamp = (BigInt(id) >> 22n) + 1420070400000n
  return new Date(Number(timestamp))
}

// --------------------------------------------
// Sortierung: Chronologisch nach Tag/Monat
// --------------------------------------------
export function compareBirthDates(a: Date | string, b: Date | string): number {
  const da = typeof a === 'string' ? parseISO(a) : a
  const db = typeof b === 'string' ? parseISO(b) : b
  
  const monthA = da.getMonth()
  const dayA = da.getDate()
  const monthB = db.getMonth()
  const dayB = db.getDate()
  
  if (monthA !== monthB) return monthA - monthB
  return dayA - dayB
}

// --------------------------------------------
// Sortierung: Nach Gruppe -> Rang -> Geburtstag
// --------------------------------------------
export function sortBirthdays(
  birthdays: Array<{
    group?: { sortOrder: number }
    rank?: { sortOrder: number }
    birthDate: Date | string
  }>
) {
  return [...birthdays].sort((a, b) => {
    // 1. Gruppe
    const groupA = a.group?.sortOrder ?? 0
    const groupB = b.group?.sortOrder ?? 0
    if (groupA !== groupB) {
      return groupA - groupB
    }
    // 2. Rang
    const rankA = a.rank?.sortOrder ?? 0
    const rankB = b.rank?.sortOrder ?? 0
    if (rankA !== rankB) {
      return rankA - rankB
    }
    // 3. Geburtstag chronologisch
    return compareBirthDates(a.birthDate, b.birthDate)
  })
}

// --------------------------------------------
// Gruppierung nach Gruppen
// --------------------------------------------
export function groupBirthdaysByGroup(
  birthdays: Array<{
    group?: { id: string; name: string; color: string; sortOrder: number }
    rank?: { id: string; name: string; sortOrder: number }
    birthDate: Date | string
    discordName: string
    discordId?: string
    consent: boolean
  }>
) {
  const groups = new Map<
    string,
    {
      group: { id: string; name: string; color: string; sortOrder: number }
      members: Array<{
        rank: { id: string; name: string; sortOrder: number }
        birthDate: Date | string
        discordName: string
        discordId: string
        consent: boolean
      }>
    }
  >()

  for (const b of birthdays) {
    if (!b.group || !b.rank) continue
    const key = b.group.id
    if (!groups.has(key)) {
      groups.set(key, { group: b.group, members: [] })
    }
    groups.get(key)!.members.push({
      rank: b.rank,
      birthDate: b.birthDate,
      discordName: b.discordName,
      discordId: b.discordId ?? '',
      consent: b.consent,
    })
  }

  // Mitglieder innerhalb jeder Gruppe sortieren
  for (const [, value] of groups) {
    value.members.sort((a, b) => {
      if (a.rank.sortOrder !== b.rank.sortOrder) {
        return a.rank.sortOrder - b.rank.sortOrder
      }
      return compareBirthDates(a.birthDate, b.birthDate)
    })
  }

  // Gruppen nach sortOrder sortieren und als Array zurückgeben
  return Array.from(groups.values()).sort((a, b) => a.group.sortOrder - b.group.sortOrder)
}

// --------------------------------------------
// Formatierung für Discord Embed
// --------------------------------------------
export function formatBirthdayForEmbed(
  birthdays: Array<{
    group: { name: string; color: string }
    rank: { name: string }
    birthDate: Date | string
    discordName: string
    consent: boolean
  }>
): string {
  const grouped = groupBirthdaysByGroup(
    birthdays.map(b => ({
      ...b,
      group: { ...b.group, id: b.group.name, sortOrder: 0 },
      rank: { ...b.rank, id: b.rank.name, sortOrder: 0 },
    }))
  )

  let output = ''
  for (const { group, members } of grouped) {
    output += `**${group.name}**\n`
    for (const m of members) {
      if (!m.consent) continue
      const dateStr = formatBirthDate(m.birthDate)
      output += `└ ${m.rank.name} • ${m.discordName} (${dateStr})\n`
    }
    output += '\n'
  }
  return output.trim()
}

// --------------------------------------------
// Truncate Text
// --------------------------------------------
export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length - 3) + '...'
}

// --------------------------------------------
// Generische Fehlerbehandlung
// --------------------------------------------
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return 'Ein unbekannter Fehler ist aufgetreten'
}