// Globale TypeScript Typen

import { DefaultSession, DefaultUser } from 'next-auth'
import { JWT, DefaultJWT } from 'next-auth/jwt'

// --------------------------------------------
// NextAuth Types Extension
// --------------------------------------------
declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      permissions: string[]
    } & DefaultSession['user']
  }

  interface User extends DefaultUser {
    permissions: string[]
  }
}

declare module 'next-auth/jwt' {
  interface JWT extends DefaultJWT {
    id: string
    permissions: string[]
  }
}

// --------------------------------------------
// Datenbank Typen (aus Prisma generiert)
// --------------------------------------------
export type Group = {
  id: string
  name: string
  color: string
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

export type Rank = {
  id: string
  name: string
  groupId: string
  sortOrder: number
  createdAt: Date
  updatedAt: Date
  group?: Group
}

export type Birthday = {
  id: string
  discordId: string
  discordName: string
  birthDate: Date
  groupId: string
  rankId: string
  consent: boolean
  createdAt: Date
  updatedAt: Date
  group?: Group
  rank?: Rank
}

export type DiscordConfig = {
  id: string
  webhookUrl: string
  webhookId: string | null
  webhookToken: string | null
  messageId: string | null
  channelId: string | null
  lastSyncAt: Date | null
  lastSyncStatus: string | null
  lastSyncError: string | null
  createdAt: Date
  updatedAt: Date
}

export type Admin = {
  id: string
  username: string
  passwordHash: string
  permissions: string[]
  createdAt: Date
  updatedAt: Date
}

// --------------------------------------------
// API Response Typen
// --------------------------------------------
export type ApiResponse<T = any> =
  | { success: true; data: T }
  | { success: false; error: string; code?: string }

export type PaginatedResponse<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// --------------------------------------------
// Formular Typen
// --------------------------------------------
export type PublicBirthdayFormData = {
  discordName: string
  discordId: string
  birthDate: string // YYYY-MM-DD
  groupId: string
  rankId: string
  consent: boolean
}

export type AdminBirthdayFormData = PublicBirthdayFormData & {
  id?: string
}

export type GroupFormData = {
  name: string
  color: string
  sortOrder: number
}

export type RankFormData = {
  name: string
  groupId: string
  sortOrder: number
}

// --------------------------------------------
// Discord Embed Typen
// --------------------------------------------
export type DiscordEmbedField = {
  name: string
  value: string
  inline?: boolean
}

export type DiscordEmbed = {
  title: string
  description?: string
  color: number
  fields: DiscordEmbedField[]
  footer?: { text: string; icon_url?: string }
  timestamp?: string
}

// --------------------------------------------
// UI State Typen
// --------------------------------------------
export type ToastType = 'success' | 'error' | 'warning' | 'info'

export type Toast = {
  id: string
  type: ToastType
  title: string
  message?: string
  duration?: number
}