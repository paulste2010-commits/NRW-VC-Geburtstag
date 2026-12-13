// Admin Settings Page
// /admin/settings/page.tsx

import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import SettingsClient from './SettingsClient'

export const metadata: Metadata = {
  title: 'Einstellungen - SKY VC Admin',
}

async function getConfig() {
  return prisma.discordConfig.findFirst()
}

export default async function AdminSettingsPage() {
  const session = await getServerSession()
  if (!session?.user) {
    redirect('/admin/login')
  }

  const config = await getConfig()

  return (
    <SettingsClient initialConfig={config} />
  )
}