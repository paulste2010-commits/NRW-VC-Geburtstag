# SKY VC Geburtstagssystem - Technische Architektur

## 1. Technologie-Stack

### Frontend & Backend
- **Next.js 14+** (App Router) - React Framework mit Server Components
- **TypeScript** - Typsicherheit
- **Tailwind CSS** - Utility-first Styling

### Datenbank & ORM
- **PostgreSQL** - Relationale Datenbank
- **Prisma ORM** - Type-safe Database Access

### Authentifizierung & Sicherheit
- **NextAuth.js v5** - Authentication
- **bcryptjs** - Passwort-Hashing
- **zod** - Validierung

### Discord Integration
- **Discord.js** oder natives `fetch` für Webhooks

### Development & Deployment
- **Node.js 20+**
- **Vercel** (Hosting) + **Neon/Supabase** (PostgreSQL) oder lokaler Docker Container

---

## 2. Projektstruktur

```
nrw-vc-birthday/
├── prisma/
│   └── schema.prisma           # Datenbank-Schema
├── src/
│   ├── app/
│   │   ├── api/                # API Routes
│   │   │   ├── auth/           # NextAuth Routes
│   │   │   ├── birthdays/      # Birthday CRUD
│   │   │   ├── groups/         # Group Management
│   │   │   ├── ranks/          # Rank Management
│   │   │   ├── discord/        # Webhook Sync
│   │   │   └── admin/          # Admin Functions
│   │   ├── admin/              # Admin Pages (geschützt)
│   │   │   ├── login/
│   │   │   ├── dashboard/
│   │   │   ├── birthdays/
│   │   │   ├── groups/
│   │   │   └── settings/
│   │   ├── globals.css         # Global Styles
│   │   ├── layout.tsx          # Root Layout
│   │   └── page.tsx            # Öffentliche Geburtstagsseite
│   ├── components/
│   │   ├── ui/                 # Wiederverwendbare UI Komponenten
│   │   ├── forms/              # Formulare
│   │   ├── birthday/           # Birthday-spezifische Komponenten
│   │   └── admin/              # Admin-spezifische Komponenten
│   ├── lib/
│   │   ├── prisma.ts           # Prisma Client
│   │   ├── auth.ts             # NextAuth Config
│   │   ├── discord.ts          # Discord Webhook Functions
│   │   ├── validation.ts       # Zod Schemas
│   │   └── utils.ts            # Hilfsfunktionen
│   ├── types/
│   │   └── index.ts            # TypeScript Types
│   └── hooks/
│       └── useDebounce.ts      # Custom Hooks
├── public/                     # Statische Assets
├── .env.example                # Umgebungsvariablen Template
├── .env                        # Lokale Umgebungsvariablen (nicht committen!)
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## 3. Datenbank-Schema (Prisma)

### Modelle

```prisma
// Administrator
model Admin {
  id            String   @id @default(cuid())
  username      String   @unique
  passwordHash  String
  permissions   String[] @default(["admin"])
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

// Gruppe (z.B. "Owner – Co-Owner", "Serverleitung", etc.)
model Group {
  id          String   @id @default(cuid())
  name        String   @unique
  color       String   @default("#ff0000")  // Hex Color
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  ranks       Rank[]
  birthdays   Birthday[]
}

// Rang (z.B. "Owner", "Co-Owner", "Serverleitung", etc.)
model Rank {
  id        String   @id @default(cuid())
  name      String
  groupId   String
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  group     Group    @relation(fields: [groupId], references: [id], onDelete: Cascade)
  birthdays Birthday[]

  @@unique([name, groupId])
}

// Geburtstag / Mitglied
model Birthday {
  id           String   @id @default(cuid())
  discordId    String   @unique  // Discord Snowflake
  discordName  String
  birthDate    DateTime // Nur Tag/Monat relevant, Jahr für Alter
  groupId      String
  rankId       String
  consent      Boolean  @default(false)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  group        Group    @relation(fields: [groupId], references: [id])
  rank         Rank     @relation(fields: [rankId], references: [id])
}

// Discord Konfiguration
model DiscordConfig {
  id                    String   @id @default(cuid())
  webhookUrl            String   // Verschlüsselt gespeichert
  messageId             String?  // Discord Message ID für Updates
  channelId             String?
  lastSyncAt            DateTime?
  lastSyncStatus        String?  // "success" | "error"
  lastSyncError         String?
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt
}
```

---

## 4. API Endpunkte

### Öffentliche API
| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/birthdays` | Alle Geburtstage (für öffentliche Liste) |
| POST | `/api/birthdays` | Neuen Geburtstag eintragen |
| GET | `/api/groups` | Alle Gruppen mit Rängen |
| GET | `/api/ranks?groupId=` | Ränge für eine Gruppe |

### Admin API (geschützt)
| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/admin/birthdays` | Alle Geburtstage (Admin View) |
| POST | `/api/admin/birthdays` | Birthday erstellen |
| PUT | `/api/admin/birthdays/[id]` | Birthday bearbeiten |
| DELETE | `/api/admin/birthdays/[id]` | Birthday löschen |
| POST | `/api/admin/discord/sync` | Discord Embed manuell aktualisieren |
| GET/PUT | `/api/admin/groups` | Gruppen verwalten |
| GET/PUT | `/api/admin/ranks` | Ränge verwalten |
| PUT | `/api/admin/groups/reorder` | Gruppen-Reihenfolge ändern |
| PUT | `/api/admin/ranks/reorder` | Ränge-Reihenfolge ändern |

---

## 5. Discord Webhook System

### Embed Struktur
```json
{
  "title": "SKY VC Geburtstage",
  "color": 16711680,  // #ff0000
  "fields": [
    { "name": "📋 Owner – Co-Owner", "value": "👑 Owner - Max Mustermann (01.01.)\n👑 Co-Owner - Erika Musterfrau (15.03.)", "inline": false }
  ],
  "footer": { "text": "Insgesamt 42 Geburtstage" }
}
```

### Sync-Logik
1. Nach jeder Änderung (Create/Update/Delete) → `syncDiscordEmbed()`
2. Prüfe ob `messageId` existiert
3. Wenn ja: `PATCH /webhooks/{id}/{token}/messages/{messageId}`
4. Wenn nein/404: `POST /webhooks/{id}/{token}` → neue `messageId` speichern
5. Rate-Limit Handling: Retry nach `retry_after` ms

---

## 6. Sicherheit

- **Passwörter**: bcrypt (Cost 12)
- **Sessions**: NextAuth JWT Strategy, HttpOnly Cookies
- **Validierung**: Zod Schemas serverseitig
- **SQL Injection**: Prisma Parameterized Queries
- **XSS**: React Auto-Escaping + DOMPurify falls nötig
- **CSRF**: NextAuth CSRF Protection
- **Rate Limiting**: Middleware für API Routes
- **Webhook URL**: Nur serverseitig, nie im Frontend

---

## 7. Design System (Tailwind)

### Farben
```css
--bg-primary: #1a1a2e (Dunkelblau)
--bg-secondary: #16213e (Dunkelblau heller)
--bg-card: #0f3460 (Karten)
--accent: #ff0000 (Rot)
--accent-hover: #cc0000
--text-primary: #eaeaea
--text-secondary: #a0a0a0
--border: #2a2a4a
```

### Komponenten
- Cards mit `rounded-xl`, `bg-bg-card`, `border border-border`
- Buttons: `bg-accent`, `hover:bg-accent-hover`, `rounded-lg`, `transition-colors`
- Inputs: `bg-bg-secondary`, `border-border`, `focus:ring-2 focus:ring-accent`

---

## 8. Implementierungsreihenfolge

### Phase 1: Foundation
1. Next.js Projekt initialisieren
2. Prisma Schema & Migration
3. Basis Layout & Design System
4. NextAuth Setup (Admin Login)

### Phase 2: Öffentliche Seite
5. Geburtstags-Formular (Validierung, Gruppen/Ränge Dropdown)
6. Geburtstags-Liste (Sortierung, Filter, Suche)
7. Discord Webhook Integration

### Phase 3: Adminbereich
8. Admin Dashboard
9. Birthday Management (CRUD)
10. Gruppen & Ränge Verwaltung (Drag & Drop)
11. Discord Sync Button

### Phase 4: Polish & Deploy
12. Error Handling & Loading States
13. Responsive Design
14. Deployment Vorbereitung
15. Dokumentation

---

## 9. Umgebungsvariablen (.env)

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/nrw_vc_birthday?schema=public"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-super-secret-key-min-32-chars"

# Admin Credentials (Initial Setup)
ADMIN_USERNAME="Paul"
ADMIN_PASSWORD="secure-password-here"

# Discord Webhook
DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..."
DISCORD_WEBHOOK_ID="..."
DISCORD_WEBHOOK_TOKEN="..."

# App
NODE_ENV="development"
```

---

## 10. Erforderliche Tools (für dich lokal)

1. **Node.js 20+** - https://nodejs.org
2. **Git** - https://git-scm.com
3. **VS Code** - https://code.visualstudio.com
4. **PostgreSQL** lokal ODER **Docker** für Datenbank
   - Docker: `docker run --name postgres -e POSTGRES_PASSWORD=password -e POSTGRES_DB=nrw_vc_birthday -p 5432:5432 -d postgres:16`
5. **Prisma VS Code Extension** (empfohlen)

---

## Nächste Schritte

Sag mir Bescheid, wenn du:
1. Die Architektur verstanden hast
2. Die Tools installiert hast
3. Bereit bist für Phase 1 (Projekt-Setup)

Dann erstelle ich das komplette Next.js Projekt mit allen Konfigurationsdateien.