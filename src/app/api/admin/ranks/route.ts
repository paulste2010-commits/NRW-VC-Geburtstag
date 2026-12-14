// API Route: Admin Ränge
// GET /api/admin/ranks - Alle Ränge
// POST /api/admin/ranks - Rang erstellen
// PUT /api/admin/ranks/reorder - Reihenfolge ändern

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rankCreateSchema, rankReorderSchema } from '@/lib/validation'
import { getServerSession, requirePermission } from '@/lib/auth'

// --------------------------------------------
// GET - Alle Ränge (Admin)
// --------------------------------------------
export async function GET() {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_groups')

    const ranks = await prisma.rank.findMany({
      include: {
        group: true,
        _count: { select: { birthdays: true } },
      },
      orderBy: [
        { group: { sortOrder: 'asc' } },
        { sortOrder: 'asc' },
      ],
    })

    return NextResponse.json({ ranks })
  } catch (error) {
    console.error('GET /api/admin/ranks error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Laden der Ränge' },
      { status: 500 }
    )
  }
}

// --------------------------------------------
// POST - Rang erstellen (Admin)
// --------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_groups')

    const body = await request.json()
    const parsed = rankCreateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const data = parsed.data

    // Prüfen ob Gruppe existiert
    const group = await prisma.group.findUnique({
      where: { id: data.groupId },
    })

    if (!group) {
      return NextResponse.json(
        { error: 'Gruppe nicht gefunden' },
        { status: 404 }
      )
    }

    // Maximale sortOrder in der Gruppe finden
    const maxOrder = await prisma.rank.aggregate({
      where: { groupId: data.groupId },
      _max: { sortOrder: true },
    })

    const rank = await prisma.rank.create({
      data: {
        name: data.name,
        groupId: data.groupId,
        sortOrder: data.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
      include: {
        group: true,
        _count: { select: { birthdays: true } },
      },
    })

    return NextResponse.json({ success: true, rank })
  } catch (error) {
    console.error('POST /api/admin/ranks error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    if (error instanceof Error && (error as Error & { code?: string }).code === 'P2002') {
      return NextResponse.json(
        { error: 'Ein Rang mit diesem Namen existiert bereits in dieser Gruppe' },
        { status: 409 }
      )
    }
    return NextResponse.json(
      { error: 'Fehler beim Erstellen des Ranges' },
      { status: 500 }
    )
  }
}