// Zod Validierungsschemas
// Serverseitige Validierung für alle Eingaben

import { z } from 'zod'

// --------------------------------------------
// Helfer: Discord ID Validierung (Snowflake)
// --------------------------------------------
const discordIdRegex = /^\d{17,19}$/

export const discordIdSchema = z
  .string()
  .min(1, 'Discord-ID ist erforderlich')
  .regex(discordIdRegex, 'Ungültige Discord-ID (muss 17-19 Stellen haben)')

// --------------------------------------------
// Helfer: Geburtsdatum Validierung
// --------------------------------------------
export const birthDateSchema = z
  .string()
  .min(1, 'Geburtsdatum ist erforderlich')
  .refine((val) => {
    const date = new Date(val)
    return !isNaN(date.getTime())
  }, 'Ungültiges Datumsformat')
  .refine((val) => {
    const date = new Date(val)
    const now = new Date()
    return date <= now
  }, 'Geburtsdatum darf nicht in der Zukunft liegen')
  .refine((val) => {
    const date = new Date(val)
    const minDate = new Date('1900-01-01')
    return date >= minDate
  }, 'Geburtsdatum zu alt')

// --------------------------------------------
// Öffentliches Geburtstags-Formular
// --------------------------------------------
export const publicBirthdaySchema = z.object({
  discordName: z
    .string()
    .min(2, 'Discord-Name muss mindestens 2 Zeichen haben')
    .max(100, 'Discord-Name zu lang')
    .regex(/^[^<>@#$%^&*()_+=\[\]{}|\\:";'<>?,./]*$/, 'Ungültige Zeichen im Namen'),
  discordId: discordIdSchema,
  birthDate: birthDateSchema,
  groupId: z.string().min(1, 'Bitte wähle eine Gruppe'),
  rankId: z.string().min(1, 'Bitte wähle einen Rang'),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Du musst der Veröffentlichung zustimmen' }),
  }),
})

export type PublicBirthdayInput = z.infer<typeof publicBirthdaySchema>

// --------------------------------------------
// Admin Birthday CRUD
// --------------------------------------------
export const adminBirthdayCreateSchema = publicBirthdaySchema.extend({
  consent: z.boolean().default(false),
})

export const adminBirthdayUpdateSchema = z.object({
  discordName: z
    .string()
    .min(2, 'Discord-Name muss mindestens 2 Zeichen haben')
    .max(100, 'Discord-Name zu lang')
    .optional(),
  discordId: discordIdSchema.optional(),
  birthDate: birthDateSchema.optional(),
  groupId: z.string().min(1, 'Bitte wähle eine Gruppe').optional(),
  rankId: z.string().min(1, 'Bitte wähle einen Rang').optional(),
  consent: z.boolean().optional(),
})

export type AdminBirthdayCreateInput = z.infer<typeof adminBirthdayCreateSchema>
export type AdminBirthdayUpdateInput = z.infer<typeof adminBirthdayUpdateSchema>

// --------------------------------------------
// Gruppen Validierung
// --------------------------------------------
export const groupCreateSchema = z.object({
  name: z
    .string()
    .min(1, 'Name ist erforderlich')
    .max(100, 'Name zu lang'),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Ungültige Hex-Farbe (Format: #RRGGBB)')
    .default('#ff0000'),
  sortOrder: z.number().int().min(0).default(0),
})

export const groupUpdateSchema = groupCreateSchema.partial()

export const groupReorderSchema = z.object({
  groups: z.array(
    z.object({
      id: z.string(),
      sortOrder: z.number().int().min(0),
    })
  ),
})

export type GroupCreateInput = z.infer<typeof groupCreateSchema>
export type GroupUpdateInput = z.infer<typeof groupUpdateSchema>
export type GroupReorderInput = z.infer<typeof groupReorderSchema>

// --------------------------------------------
// Ränge Validierung
// --------------------------------------------
export const rankCreateSchema = z.object({
  name: z
    .string()
    .min(1, 'Name ist erforderlich')
    .max(100, 'Name zu lang'),
  groupId: z.string().min(1, 'Gruppe ist erforderlich'),
  sortOrder: z.number().int().min(0).default(0),
})

export const rankUpdateSchema = rankCreateSchema.partial()

export const rankReorderSchema = z.object({
  ranks: z.array(
    z.object({
      id: z.string(),
      sortOrder: z.number().int().min(0),
    })
  ),
})

export type RankCreateInput = z.infer<typeof rankCreateSchema>
export type RankUpdateInput = z.infer<typeof rankUpdateSchema>
export type RankReorderInput = z.infer<typeof rankReorderSchema>

// --------------------------------------------
// Admin Login
// --------------------------------------------
export const adminLoginSchema = z.object({
  username: z.string().min(1, 'Benutzername erforderlich'),
  password: z.string().min(1, 'Passwort erforderlich'),
})

export type AdminLoginInput = z.infer<typeof adminLoginSchema>

// --------------------------------------------
// Discord Config
// --------------------------------------------
export const discordConfigSchema = z.object({
  webhookUrl: z
    .string()
    .url('Ungültige Webhook-URL')
    .regex(/^https:\/\/discord\.com\/api\/webhooks\//, 'Muss eine Discord Webhook URL sein'),
})

export type DiscordConfigInput = z.infer<typeof discordConfigSchema>

// --------------------------------------------
// Query Parameter Schemas
// --------------------------------------------
export const birthdayQuerySchema = z.object({
  search: z.string().optional(),
  groupId: z.string().optional(),
  rankId: z.string().optional(),
  upcoming: z.coerce.boolean().default(false),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
})

export type BirthdayQueryInput = z.infer<typeof birthdayQuerySchema>