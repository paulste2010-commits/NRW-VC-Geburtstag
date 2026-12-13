// API Route: Öffentliche Geburtstage
// GET /api/birthdays - Liste abrufen
// POST /api/birthdays - Neuen Geburtstag eintragen

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { publicBirthdaySchema, birthdayQuerySchema } from '@/lib/validation'
import { syncDiscordBirthdays } from '@/lib/discord'

// --------------------------------------------
// GET - Geburtstage abrufen (öffentlich)
// --------------------------------------------
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = birthdayQuerySchema.parse(Object.fromEntries(searchParams))

    const where: any = {
      consent: true, // Nur öffentliche Geburtstage
    }

    if (query.search) {
      where.discordName = { contains: query.search, mode: 'insensitive' }
    }

    if (query.groupId) {
      where.groupId = query.groupId
    }

    if (query.rankId) {
      where.rankId = query.rankId
    }

    const [birthdays, total] = await Promise.all([
      prisma.birthday.findMany({
        where,
        include: {
          group: true,
          rank: true,
        },
        orderBy: [
          { group: { sortOrder: 'asc' } },
          { rank: { sortOrder: 'asc' } },
          { birthDate: 'asc' },
        ],
        take: query.limit,
        skip: query.offset,
      }),
      prisma.birthday.count({ where }),
    ])

    // Client-seitiges Filtern für upcoming
    let filtered = birthdays
    if (query.upcoming) {
      const today = new Date()
      const todayMonth = today.getMonth()
      const todayDay = today.getDate()

      filtered = birthdays.filter(b => {
        const bd = new Date(b.birthDate)
        const month = bd.getMonth()
        const day = bd.getDate()

        let daysDiff = 0
        if (month > todayMonth || (month === todayMonth && day >= todayDay)) {
          const target = new Date(today.getFullYear(), month, day)
          daysDiff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        } else {
          const target = new Date(today.getFullYear() + 1, month, day)
          daysDiff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        }
        return daysDiff <= 30
      })
    }

    return NextResponse.json({
      birthdays: filtered,
      total: filtered.length,
    })
  } catch (error) {
    console.error('GET /api/birthdays error:', error)
    return NextResponse.json(
      { error: 'Fehler beim Laden der Geburtstage' },
      { status: 500 }
    )
  }
}

// --------------------------------------------
// POST - Geburtstag erstellen (öffentlich)
// --------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validierung
    const parsed = publicBirthdaySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const data = parsed.data

    // Prüfen ob Discord-ID bereits existiert
    const existing = await prisma.birthday.findUnique({
      where: { discordId: data.discordId },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Diese Discord-ID ist bereits registriert' },
        { status: 409 }
      )
    }

    // Prüfen ob Gruppe und Rang existieren und zusammenpassen
    const rank = await prisma.rank.findUnique({
      where: { id: data.rankId },
      include: { group: true },
    })

    if (!rank) {
      return NextResponse.json(
        { error: 'Ungültiger Rang' },
        { status: 400 }
      )
    }

    if (rank.groupId !== data.groupId) {
      return NextResponse.json(
        { error: 'Rang gehört nicht zur ausgewählten Gruppe' },
        { status: 400 }
      )
    }

    // Geburtsdatum normalisieren (nur Tag/Monat speichern, Jahr auf 2000 setzen für konsistente Sortierung)
    const birthDate = new Date(data.birthDate)
    const normalizedDate = new Date(2000, birthDate.getMonth(), birthDate.getDate())

    // Erstellen
    const birthday = await prisma.birthday.create({
      data: {
        discordId: data.discordId,
        discordName: data.discordName,
        birthDate: normalizedDate,
        groupId: data.groupId,
        rankId: data.rankId,
        consent: data.consent,
      },
      include: {
        group: true,
        rank: true,
      },
    })

    // Discord Sync im Hintergrund (nicht blockieren)
    syncDiscordBirthdays().catch(console.error)

    return NextResponse.json({
      success: true,
      birthday,
    })
  } catch (error) {
    console.error('POST /api/birthdays error:', error)
    return NextResponse.json(
      { error: 'Fehler beim Erstellen des Geburtstags' },
      { status: 500 }
    )
  }
}