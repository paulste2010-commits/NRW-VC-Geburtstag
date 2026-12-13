// Admin Birthdays Page
// /admin/birthdays/page.tsx

import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import AdminBirthdayTable from '@/components/admin/AdminBirthdayTable'

export const metadata: Metadata = {
  title: 'Geburtstage verwalten - SKY VC Admin',
}

async function getData() {
  const [birthdays, groups, ranks] = await Promise.all([
    prisma.birthday.findMany({
      include: {
        group: true,
        rank: true,
      },
      orderBy: [
        { group: { sortOrder: 'asc' } },
        { rank: { sortOrder: 'asc' } },
        { birthDate: 'asc' },
      ],
    }),
    prisma.group.findMany({
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.rank.findMany({
      orderBy: [
        { group: { sortOrder: 'asc' } },
        { sortOrder: 'asc' },
      ],
    }),
  ])

  return { birthdays, groups, ranks }
}

export default async function AdminBirthdaysPage() {
  const session = await getServerSession()
  if (!session?.user) {
    redirect('/admin/login')
  }

  const { birthdays, groups, ranks } = await getData()

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-nrw-text-primary">Geburtstage verwalten</h1>
          <p className="text-nrw-text-secondary mt-1">
            Alle eingetragenen Geburtstage anzeigen, bearbeiten und löschen
          </p>
        </div>
      </div>

      <AdminBirthdayTable
        birthdays={birthdays}
        groups={groups}
        ranks={ranks}
        onCreate={async (data) => {
          const res = await fetch('/api/admin/birthdays', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
        onUpdate={async (id, data) => {
          const res = await fetch(`/api/admin/birthdays/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
        onDelete={async (id) => {
          const res = await fetch(`/api/admin/birthdays/${id}`, {
            method: 'DELETE',
          })
          if (!res.ok) throw new Error((await res.json()).error || 'Fehler')
        }}
      />
    </div>
  )
}