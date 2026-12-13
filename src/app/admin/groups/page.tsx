// Admin Groups Page
// /admin/groups/page.tsx

import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import GroupManager from '@/components/admin/GroupManager'

export const metadata: Metadata = {
  title: 'Gruppen verwalten - SKY VC Admin',
}

async function getGroups() {
  return prisma.group.findMany({
    include: {
      ranks: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { birthdays: true } },
    },
    orderBy: { sortOrder: 'asc' },
  })
}

export default async function AdminGroupsPage() {
  const session = await getServerSession()
  if (!session?.user) {
    redirect('/admin/login')
  }

  const groups = await getGroups()

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-nrw-text-primary">Gruppen verwalten</h1>
          <p className="text-nrw-text-secondary mt-1">
            Gruppen erstellen, bearbeiten, löschen und die Reihenfolge festlegen
          </p>
        </div>
      </div>

      <GroupManager
        groups={groups}
        onCreate={async (data) => {
          const res = await fetch('/api/admin/groups', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
        onUpdate={async (id, data) => {
          const res = await fetch(`/api/admin/groups/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
        onDelete={async (id) => {
          const res = await fetch(`/api/admin/groups/${id}`, {
            method: 'DELETE',
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
        onReorder={async (groups) => {
          const res = await fetch('/api/admin/groups/reorder', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ groups }),
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
      />
    </div>
  )
}