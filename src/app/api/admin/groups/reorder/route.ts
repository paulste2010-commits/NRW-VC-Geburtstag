// API Route: Gruppen-Reihenfolge ändern
// PUT /api/admin/groups/reorder

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { groupReorderSchema } from '@/lib/validation'
import { getServerSession, requirePermission } from '@/lib/auth'

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_groups')

    const body = await request.json()
    const parsed = groupReorderSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const { groups } = parsed.data

    // Transaktion für alle Updates
    await prisma.$transaction(
      groups.map(({ id, sortOrder }) =>
        prisma.group.update({
          where: { id },
          data: { sortOrder },
        })
      )
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('PUT /api/admin/groups/reorder error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Ändern der Reihenfolge' },
      { status: 500 }
    )
  }
}