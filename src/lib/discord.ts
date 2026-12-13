// Discord Webhook Funktionen
// Serverseitig - Webhook URL nie im Frontend!

import { prisma } from './prisma'
import { formatBirthdayForEmbed } from './utils'

// --------------------------------------------
// Typen
// --------------------------------------------
interface DiscordEmbed {
  title: string
  description?: string
  color: number
  fields: Array<{
    name: string
    value: string
    inline?: boolean
  }>
  footer?: {
    text: string
    icon_url?: string
  }
  timestamp?: string
}

interface DiscordWebhookMessage {
  content?: string
  embeds: DiscordEmbed[]
  username?: string
  avatar_url?: string
}

// --------------------------------------------
// Webhook Config laden
// --------------------------------------------
async function getWebhookConfig() {
  const config = await prisma.discordConfig.findFirst()
  if (!config || !config.webhookUrl) {
    throw new Error('Discord Webhook nicht konfiguriert')
  }
  return config
}

// --------------------------------------------
// Embed erstellen
// --------------------------------------------
function createBirthdayEmbed(birthdays: Array<{
  group: { name: string; color: string }
  rank: { name: string }
  birthDate: Date | string
  discordName: string
  consent: boolean
}>): DiscordEmbed {
  const grouped = new Map<string, Array<{ rank: { name: string }; birthDate: Date | string; discordName: string; consent: boolean }>>()

  for (const b of birthdays) {
    if (!b.consent) continue
    const key = b.group.name
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key)!.push({
      rank: b.rank,
      birthDate: b.birthDate,
      discordName: b.discordName,
      consent: b.consent,
    })
  }

  const fields: DiscordEmbed['fields'] = []
  let totalCount = 0

  for (const [groupName, members] of grouped) {
    if (members.length === 0) continue

    // Mitglieder nach Rang sortieren
    members.sort((a, b) => {
      // Einfache alphabetische Sortierung als Fallback
      return a.rank.name.localeCompare(b.rank.name)
    })

    let value = ''
    for (const m of members) {
      const dateStr = formatBirthDate(m.birthDate)
      value += `• **${m.rank.name}** — ${m.discordName} (${dateStr})\n`
      totalCount++
    }

    fields.push({
      name: groupName,
      value: value.trim() || '—',
      inline: false,
    })
  }

  // Hinweis am Ende
  const hintText = 
    '**Du stehst in der Liste nicht drin oder dein Geburtstag ist falsch?**\n' +
    '**Öffne ein High Team Ticket unter:**\n' +
    'https://discord.com/channels/1327713698688532612/1327714442573516933'

  return {
    title: '🎂 SKY VC Geburtstage',
    color: 0xff0000, // Rot
    fields: [
      ...fields,
      {
        name: '\u200B', // Zero-width space als Leerzeile
        value: hintText,
        inline: false,
      },
    ],
    footer: {
      text: `Insgesamt ${totalCount} Geburtstage • Letzte Aktualisierung`,
    },
    timestamp: new Date().toISOString(),
  }
}

// --------------------------------------------
// Discord API Request mit Retry
// --------------------------------------------
async function discordRequest(
  url: string,
  options: RequestInit,
  retryCount = 0
): Promise<Response> {
  const response = await fetch(url, options)

  // Rate Limit Handling
  if (response.status === 429) {
    const retryAfter = response.headers.get('retry-after')
    const waitMs = retryAfter ? parseInt(retryAfter) * 1000 : 5000
    
    if (retryCount < 3) {
      await new Promise(resolve => setTimeout(resolve, waitMs))
      return discordRequest(url, options, retryCount + 1)
    }
    throw new Error(`Rate Limit erreicht nach ${retryCount} Versuchen`)
  }

  return response
}

// --------------------------------------------
// Embed senden / aktualisieren
// --------------------------------------------
export async function syncDiscordBirthdays(): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getWebhookConfig()
    const webhookUrl = config.webhookUrl

    // Alle Geburtstage mit Einverständnis laden
    const birthdays = await prisma.birthday.findMany({
      where: { consent: true },
      include: {
        group: true,
        rank: true,
      },
      orderBy: [
        { group: { sortOrder: 'asc' } },
        { rank: { sortOrder: 'asc' } },
        { birthDate: 'asc' },
      ],
    })

    const embed = createBirthdayEmbed(birthdays)
    const message: DiscordWebhookMessage = {
      embeds: [embed],
      username: 'SKY VC Geburtstage',
      avatar_url: 'https://cdn.discordapp.com/emojis/1234567890.png', // Optional: Custom Avatar
    }

    let response: Response

    if (config.messageId) {
      // Bestehende Nachricht aktualisieren
      const updateUrl = `${webhookUrl}/messages/${config.messageId}`
      response = await discordRequest(updateUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
      })

      if (response.status === 404) {
        // Nachricht gelöscht -> neu erstellen
        response = await discordRequest(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(message),
        })
      }
    } else {
      // Neue Nachricht erstellen
      response = await discordRequest(webhookUrl + '?wait=true', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
      })
    }

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Discord API Fehler: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    const newMessageId = data.id

    // Message ID speichern
    await prisma.discordConfig.update({
      where: { id: config.id },
      data: {
        messageId: newMessageId,
        lastSyncAt: new Date(),
        lastSyncStatus: 'success',
        lastSyncError: null,
      },
    })

    return { success: true }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler'
    console.error('Discord Sync Fehler:', errorMessage)

    // Fehler in DB loggen
    try {
      const config = await prisma.discordConfig.findFirst()
      if (config) {
        await prisma.discordConfig.update({
          where: { id: config.id },
          data: {
            lastSyncAt: new Date(),
            lastSyncStatus: 'error',
            lastSyncError: errorMessage,
          },
        })
      }
    } catch {}

    return { success: false, error: errorMessage }
  }
}

// --------------------------------------------
// Test-Funktion für Webhook
// --------------------------------------------
export async function testDiscordWebhook(webhookUrl: string): Promise<{ success: boolean; error?: string }> {
  try {
    const testEmbed: DiscordEmbed = {
      title: '🎂 SKY VC Geburtstage - Test',
      description: 'Webhook-Verbindung erfolgreich!',
      color: 0xff0000,
      fields: [
        {
          name: 'Status',
          value: '✅ Verbindung funktioniert',
          inline: false,
        },
      ],
      footer: { text: 'Test-Nachricht' },
      timestamp: new Date().toISOString(),
    }

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ embeds: [testEmbed], username: 'SKY VC Test' }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return { success: false, error: `HTTP ${response.status}: ${errorText}` }
    }

    return { success: true }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Unbekannter Fehler' }
  }
}

// --------------------------------------------
// Formatierung für Embed (Export für Tests)
// --------------------------------------------
function formatBirthDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })
}