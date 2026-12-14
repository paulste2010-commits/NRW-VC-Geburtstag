// API Route: Einzelner Rang (Admin)
// PUT /api/admin/ranks/[id] - Aktualisieren
// DELETE /api/admin/ranks/[id] - Löschen

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rankUpdateSchema } from '@/lib/validation'
import { getServerSession, requirePermission } from '@/lib/auth'

// --------------------------------------------
// PUT - Rang aktualisieren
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
    const parsed = rankUpdateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const data = parsed.data

    // Prüfen ob Rang existiert
    const existing = await prisma.rank.findUnique({
      where: { id },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Rang nicht gefunden' },
        { status: 404 }
      )
    }

    // Wenn groupId geändert: Prüfen ob Gruppe existiert
    if (data.groupId && data.groupId !== existing.groupId) {
      const group = await prisma.group.findUnique({
        where: { id: data.groupId },
      })
      if (!group) {
        return NextResponse.json(
          { error: 'Gruppe nicht gefunden' },
          { status: 404 }
        )
      }
    }

    // Aktualisieren
    const rank = await prisma.rank.update({
      where: { id },
      data: {
        name: data.name,
        groupId: data.groupId,
        sortOrder: data.sortOrder,
      },
      include: {
        group: true,
        _count: { select: { birthdays: true } },
      },
    })

    return NextResponse.json({ success: true, rank })
  } catch (error) {
    console.error('PUT /api/admin/ranks/[id] error:', error)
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
      { error: 'Fehler beim Aktualisieren des Ranges' },
      { status: 500 }
    )
  }
}

// --------------------------------------------
// DELETE - Rang löschen
// --------------------------------------------
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession()
    requirePermission(session, 'manage_groups')

    const { id } = await params

    // Prüfen ob Rang existiert
    const existing = await prisma.rank.findUnique({
      where: { id },
      include: { _count: { select: { birthdays: true } } },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Rang nicht gefunden' },
        { status: 404 }
      )
    }

    // Löschen
    await prisma.rank.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/admin/ranks/[id] error:', error)
    if (error instanceof Error && error.message === 'Nicht authentifiziert') {
      return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'Keine Berechtigung') {
      return NextResponse.json({ error: 'Keine Berechtigung' }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Fehler beim Löschen des Ranges' },
      { status: 500 }
    )
  }
}