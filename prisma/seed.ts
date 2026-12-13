// Prisma Seed Script - Initialisiert Gruppen, Ränge und ersten Admin
// Ausführen mit: npx prisma db seed

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// ============================================
// VORDEFINIERTE GRUPPEN- UND RANGSTRUKTUR
// ============================================
const groupStructure = [
  {
    name: 'Owner – Co-Owner',
    color: '#ffd700',
    sortOrder: 1,
    ranks: [
      { name: 'Owner', sortOrder: 1 },
      { name: 'Co-Owner', sortOrder: 2 },
    ],
  },
  {
    name: 'Oberste Leitung',
    color: '#ff6b35',
    sortOrder: 2,
    ranks: [
      { name: 'LTD. Projektleitung', sortOrder: 1 },
      { name: 'Projektleitung', sortOrder: 2 },
      { name: 'Stv. Projektleitung', sortOrder: 3 },
      { name: 'Probe Projektleitung', sortOrder: 4 },
      { name: 'Reputationsmanager', sortOrder: 5 },
    ],
  },
  {
    name: 'Rechte Hand',
    color: '#ff6b35',
    sortOrder: 3,
    ranks: [
      { name: 'Rechte Hand', sortOrder: 1 },
    ],
  },
  {
    name: 'Koordination',
    color: '#ff6b35',
    sortOrder: 4,
    ranks: [
      { name: 'Projektkoordinator', sortOrder: 1 },
      { name: 'Stv. Projektkoordinator', sortOrder: 2 },
    ],
  },
  {
    name: 'Assistent',
    color: '#ff6b35',
    sortOrder: 5,
    ranks: [
      { name: 'Assistent', sortOrder: 1 },
    ],
  },
  {
    name: 'Serverleitung',
    color: '#00d4aa',
    sortOrder: 6,
    ranks: [
      { name: 'Serverleitung', sortOrder: 1 },
      { name: 'Stv. Serverleitung', sortOrder: 2 },
    ],
  },
  {
    name: 'Sekretärin',
    color: '#00d4aa',
    sortOrder: 7,
    ranks: [
      { name: 'Sekretärin', sortOrder: 1 },
    ],
  },
  {
    name: 'Development',
    color: '#7c4dff',
    sortOrder: 8,
    ranks: [
      { name: 'Discord - Developer', sortOrder: 1 },
      { name: 'Bot Manager', sortOrder: 2 },
    ],
  },
  {
    name: 'Server - Management',
    color: '#00d4aa',
    sortOrder: 9,
    ranks: [
      { name: 'LTD. Manager', sortOrder: 1 },
      { name: 'Manager.', sortOrder: 2 },
      { name: 'Stv. Manager', sortOrder: 3 },
      { name: 'Community Manager', sortOrder: 4 },
    ],
  },
  {
    name: 'Verwaltung',
    color: '#00d4aa',
    sortOrder: 10,
    ranks: [
      { name: 'Discord - Verwaltung', sortOrder: 1 },
    ],
  },
  {
    name: 'I. Supervisor',
    color: '#ff4757',
    sortOrder: 11,
    ranks: [
      { name: 'I. Supervisor', sortOrder: 1 },
    ],
  },
  {
    name: 'Team - Leitungen',
    color: '#ff4757',
    sortOrder: 12,
    ranks: [
      { name: 'LTD. Teamleitung', sortOrder: 1 },
      { name: 'Stv. LTD. Teamleitung', sortOrder: 2 },
      { name: 'Teamleitung.', sortOrder: 3 },
      { name: 'Stv. Teamleitung', sortOrder: 4 },
      { name: 'High Team Anwärter', sortOrder: 5 },
    ],
  },
  {
    name: 'II. Supervisor',
    color: '#ff4757',
    sortOrder: 13,
    ranks: [
      { name: 'II. Supervisor', sortOrder: 1 },
    ],
  },
  {
    name: 'Teamtherapeut/-in',
    color: '#ff4757',
    sortOrder: 14,
    ranks: [
      { name: 'Teamtherapeut/-in', sortOrder: 1 },
    ],
  },
  {
    name: 'Administratoren - Team',
    color: '#ff4757',
    sortOrder: 15,
    ranks: [
      { name: 'LTD. Admin', sortOrder: 1 },
      { name: 'Stv. LTD. Admin', sortOrder: 2 },
      { name: 'Sr. Admin', sortOrder: 3 },
      { name: 'Admin.', sortOrder: 4 },
      { name: 'Jr. Admin', sortOrder: 5 },
    ],
  },
  {
    name: 'Moderations - Team',
    color: '#ffa502',
    sortOrder: 16,
    ranks: [
      { name: 'LTD. Moderator', sortOrder: 1 },
      { name: 'Stv. LTD. Moderator', sortOrder: 2 },
      { name: 'Sr. Moderator', sortOrder: 3 },
      { name: 'Moderator', sortOrder: 4 },
      { name: 'Jr. Moderator', sortOrder: 5 },
    ],
  },
  {
    name: 'Supporter - Team',
    color: '#2ed573',
    sortOrder: 17,
    ranks: [
      { name: 'LTD. Supporter', sortOrder: 1 },
      { name: 'Stv. LTD. Supporter', sortOrder: 2 },
      { name: 'Sr. Supporter', sortOrder: 3 },
      { name: 'Supporter.', sortOrder: 4 },
      { name: 'Test Supporter', sortOrder: 5 },
    ],
  },
]

async function main() {
  console.log('🌱 Starte Database Seeding...')

  // --------------------------------------------
  // 1. Admin Benutzer erstellen
  // --------------------------------------------
  const adminUsername = process.env.ADMIN_USERNAME || 'Paul'
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminPassword) {
    throw new Error('ADMIN_PASSWORD Umgebungsvariable nicht gesetzt!')
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12)

  const admin = await prisma.admin.upsert({
    where: { username: adminUsername },
    update: { passwordHash },
    create: {
      username: adminUsername,
      passwordHash,
      permissions: ['admin', 'manage_birthdays', 'manage_groups', 'manage_discord'],
    },
  })
  console.log(`✅ Admin erstellt/aktualisiert: ${admin.username}`)

  // --------------------------------------------
  // 2. Gruppen & Ränge erstellen
  // --------------------------------------------
  for (const groupData of groupStructure) {
    const { ranks, ...groupInfo } = groupData

    const group = await prisma.group.upsert({
      where: { name: groupInfo.name },
      update: {
        color: groupInfo.color,
        sortOrder: groupInfo.sortOrder,
      },
      create: groupInfo,
    })
    console.log(`✅ Gruppe: ${group.name}`)

    for (const rankData of ranks) {
      await prisma.rank.upsert({
        where: {
          name_groupId: {
            name: rankData.name,
            groupId: group.id,
          },
        },
        update: { sortOrder: rankData.sortOrder },
        create: {
          ...rankData,
          groupId: group.id,
        },
      })
      console.log(`   └─ Rang: ${rankData.name}`)
    }
  }

  // --------------------------------------------
  // 3. Discord Config (leer, wird über Admin gesetzt)
  // --------------------------------------------
  await prisma.discordConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      webhookUrl: process.env.DISCORD_WEBHOOK_URL || '',
      webhookId: process.env.DISCORD_WEBHOOK_ID || null,
      webhookToken: process.env.DISCORD_WEBHOOK_TOKEN || null,
    },
  })
  console.log('✅ Discord Config initialisiert')

  console.log('🎉 Seeding abgeschlossen!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding Fehler:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })