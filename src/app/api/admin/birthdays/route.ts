// API Route: Admin Geburtstage (alle, ohne Consent-Filter)
// GET /api/admin/birthdays
// POST /api/admin/birthdays

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { adminBirthdayCreateSchema, birthdayQuerySchema } from '@/lib/validation'
import { getServerSession, requirePermission } from '@/lib/auth'
import { syncDiscordBirthdays } from '@/lib/discord'

// --------------------------------------------
// GET - Alle Geburtstage (Admin)
// --------------------------------------------
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_birthdays')

    const { searchParams } = new URL(request.url)
    const query = birthdayQuerySchema.parse(Object.fromEntries(searchParams))

    const where: any = {}

    if (query.search) {
      where.OR = [
        { discordName: { contains: query.search, mode: 'insensitive' } },
        { discordId: { contains: query.search } },
      ]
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

    return NextResponse.json({
      birthdays,
      total,
      page: Math.floor(query.offset / query.limit) + 1,
      pageSize: query.limit,
      totalPages: Math.ceil(total / query.limit),
    })
  } catch (error) {
    console.error('GET /api/admin/birthdays error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Laden der Geburtstage' },
      { status: 500 }
    )
  }
}

// --------------------------------------------
// POST - Geburtstag erstellen (Admin)
// --------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_birthdays')

    const body = await request.json()
    const parsed = adminBirthdayCreateSchema.safeParse(body)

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

    // Prüfen ob Gruppe und Rang zusammenpassen
    if (data.groupId && data.rankId) {
      const rank = await prisma.rank.findUnique({
        where: { id: data.rankId },
      })

      if (!rank || rank.groupId !== data.groupId) {
        return NextResponse.json(
          { error: 'Rang gehört nicht zur ausgewählten Gruppe' },
          { status: 400 }
        )
      }
    }

    // Geburtsdatum normalisieren
    let normalizedDate: Date | undefined
    if (data.birthDate) {
      const birthDate = new Date(data.birthDate)
      normalizedDate = new Date(2000, birthDate.getMonth(), birthDate.getDate())
    }

    const birthday = await prisma.birthday.create({
      data: {
        discordId: data.discordId!,
        discordName: data.discordName!,
        birthDate: normalizedDate!,
        groupId: data.groupId!,
        rankId: data.rankId!,
        consent: data.consent ?? false,
      },
      include: {
        group: true,
        rank: true,
      },
    })

    // Discord Sync
    await syncDiscordBirthdays()

    return NextResponse.json({ success: true, birthday })
  } catch (error) {
    console.error('POST /api/admin/birthdays error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Erstellen des Geburtstags' },
      { status: 500 }
    )
  }
}