// API Route: Einzelner Geburtstag (Admin)
// PUT /api/admin/birthdays/[id] - Aktualisieren
// DELETE /api/admin/birthdays/[id] - Löschen

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { adminBirthdayUpdateSchema } from '@/lib/validation'
import { getServerSession, requirePermission } from '@/lib/auth'
import { syncDiscordBirthdays } from '@/lib/discord'

// --------------------------------------------
// PUT - Geburtstag aktualisieren
// --------------------------------------------
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_birthdays')

    const { id } = await params
    const body = await request.json()
    const parsed = adminBirthdayUpdateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const data = parsed.data

    // Prüfen ob Geburtstag existiert
    const existing = await prisma.birthday.findUnique({
      where: { id },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Geburtstag nicht gefunden' },
        { status: 404 }
      )
    }

    // Wenn Discord-ID geändert wird: Prüfen auf Duplikat
    if (data.discordId && data.discordId !== existing.discordId) {
      const duplicate = await prisma.birthday.findUnique({
        where: { discordId: data.discordId },
      })
      if (duplicate) {
        return NextResponse.json(
          { error: 'Diese Discord-ID ist bereits registriert' },
          { status: 409 }
        )
      }
    }

    // Wenn Gruppe/Rang geändert: Prüfen auf Konsistenz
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
    } else if (data.rankId) {
      const rank = await prisma.rank.findUnique({
        where: { id: data.rankId },
      })
      if (!rank || rank.groupId !== (data.groupId || existing.groupId)) {
        return NextResponse.json(
          { error: 'Rang gehört nicht zur ausgewählten Gruppe' },
          { status: 400 }
        )
      }
    } else if (data.groupId) {
      const rank = await prisma.rank.findUnique({
        where: { id: existing.rankId },
      })
      if (!rank || rank.groupId !== data.groupId) {
        return NextResponse.json(
          { error: 'Aktueller Rang gehört nicht zur neuen Gruppe' },
          { status: 400 }
        )
      }
    }

    // Geburtsdatum normalisieren falls vorhanden
    let normalizedDate: Date | undefined
    if (data.birthDate) {
      const birthDate = new Date(data.birthDate)
      normalizedDate = new Date(2000, birthDate.getMonth(), birthDate.getDate())
    }

    // Aktualisieren
    const birthday = await prisma.birthday.update({
      where: { id },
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

    // Discord Sync
    await syncDiscordBirthdays()

    return NextResponse.json({ success: true, birthday })
  } catch (error) {
    console.error('PUT /api/admin/birthdays/[id] error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Aktualisieren des Geburtstags' },
      { status: 500 }
    )
  }
}

// --------------------------------------------
// DELETE - Geburtstag löschen
// --------------------------------------------
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_birthdays')

    const { id } = await params

    // Prüfen ob existiert
    const existing = await prisma.birthday.findUnique({
      where: { id },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Geburtstag nicht gefunden' },
        { status: 404 }
      )
    }

    // Löschen
    await prisma.birthday.delete({
      where: { id },
    })

    // Discord Sync
    await syncDiscordBirthdays()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/admin/birthdays/[id] error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Löschen des Geburtstags' },
      { status: 500 }
    )
  }
}