// API Route: Admin Gruppen
// GET /api/admin/groups - Alle Gruppen
// POST /api/admin/groups - Gruppe erstellen
// PUT /api/admin/groups/reorder - Reihenfolge ändern

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { groupCreateSchema, groupReorderSchema } from '@/lib/validation'
import { getServerSession, requirePermission } from '@/lib/auth'

// --------------------------------------------
// GET - Alle Gruppen (Admin)
// --------------------------------------------
export async function GET() {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_groups')

    const groups = await prisma.group.findMany({
      include: {
        ranks: {
          orderBy: { sortOrder: 'asc' },
        },
        _count: {
          select: { birthdays: true },
        },
      },
      orderBy: { sortOrder: 'asc' },
    })

    return NextResponse.json({ groups })
  } catch (error) {
    console.error('GET /api/admin/groups error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Laden der Gruppen' },
      { status: 500 }
    )
  }
}

// --------------------------------------------
// POST - Gruppe erstellen (Admin)
// --------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_groups')

    const body = await request.json()
    const parsed = groupCreateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const data = parsed.data

    // Maximale sortOrder finden
    const maxOrder = await prisma.group.aggregate({
      _max: { sortOrder: true },
    })

    const group = await prisma.group.create({
      data: {
        name: data.name,
        color: data.color,
        sortOrder: data.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
      include: {
        ranks: true,
        _count: { select: { birthdays: true } },
      },
    })

    return NextResponse.json({ success: true, group })
  } catch (error) {
    console.error('POST /api/admin/groups error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    if (error instanceof Error && (error as Error & { code?: string }).code === 'P2002') {
      return NextResponse.json(
        { error: 'Eine Gruppe mit diesem Namen existiert bereits' },
        { status: 409 }
      )
    }
    return NextResponse.json(
      { error: 'Fehler beim Erstellen der Gruppe' },
      { status: 500 }
    )
  }
}