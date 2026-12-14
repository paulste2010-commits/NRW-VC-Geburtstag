// API Route: Einzelne Gruppe (Admin)
// PUT /api/admin/groups/[id] - Aktualisieren
// DELETE /api/admin/groups/[id] - Löschen

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { groupUpdateSchema, groupReorderSchema } from '@/lib/validation'
import { getServerSession, requirePermission } from '@/lib/auth'

// --------------------------------------------
// PUT - Gruppe aktualisieren
// --------------------------------------------
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_groups')

    const { id } = await params
    const body = await request.json()
    const parsed = groupUpdateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const data = parsed.data

    // Prüfen ob Gruppe existiert
    const existing = await prisma.group.findUnique({
      where: { id },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Gruppe nicht gefunden' },
        { status: 404 }
      )
    }

    // Aktualisieren
    const group = await prisma.group.update({
      where: { id },
      data: {
        name: data.name,
        color: data.color,
        sortOrder: data.sortOrder,
      },
      include: {
        ranks: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { birthdays: true } },
      },
    })

    return NextResponse.json({ success: true, group })
  } catch (error) {
    console.error('PUT /api/admin/groups/[id] error:', error)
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
      { error: 'Fehler beim Aktualisieren der Gruppe' },
      { status: 500 }
    )
  }
}

// --------------------------------------------
// DELETE - Gruppe löschen
// --------------------------------------------
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_groups')

    const { id } = await params

    // Prüfen ob Gruppe existiert
    const existing = await prisma.group.findUnique({
      where: { id },
      include: { _count: { select: { ranks: true, birthdays: true } } },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Gruppe nicht gefunden' },
        { status: 404 }
      )
    }

    // Warnung: Ränge und Geburtstage werden betroffen
    // Wir löschen die Gruppe, Ränge werden durch Cascade gelöscht
    // Geburtstage behalten ihre groupId (wird nullable oder wir setzen auf null)
    // Für Sicherheit: Geburtstage auf null setzen oder löschen?
    // Hier: Gruppe löschen, Ränge werden gecascaded, Geburtstage bleiben mit toter groupId
    // Besser: groupId auf null setzen (müsste Schema geändert werden)
    // Einfache Lösung: Löschen erlaubt, aber Warnung im UI

    await prisma.group.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/admin/groups/[id] error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Löschen der Gruppe' },
      { status: 500 }
    )
  }
}