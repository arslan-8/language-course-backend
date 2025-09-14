# Language Course – Backend (Node.js + Express + Prisma + PostgreSQL)

Production-ready REST API for a **language course registration system**.
TypeScript, Prisma ORM, Zod validation, JWT auth. Binds to `0.0.0.0` for LAN access and prints your local + network URLs on start.

---

## ✨ Features

* Students with **duplicate prevention** on `(Nachname, Vorname, Geburtsdatum)`
* **Consent gate** (must have `Einwilligungsdatum`, `Bilderlaubnis`, `Datenschutzerlaubnis`)
* Dynamic **FormField** definition (admin-managed)
* Dropdown **OptionItem** with **pending → approve** workflow
* **Many-to-many** student↔course via `StudentCourse`
* JWT **admin-only** endpoints, public registration
* Structured errors: `{ error, details? }`
* Optional **DB backups** via cron (every N minutes; configurable)

---

## 🧰 Tech Stack

* Node.js, Express, TypeScript
* Prisma ORM (PostgreSQL by default; MySQL also supported)
* Zod validation
* bcrypt, jsonwebtoken
* node-cron backup helper

---

## ✅ Requirements

* Node.js 18+
* PostgreSQL 14+ (or MySQL if you change provider)
* CLI tools on PATH for backups:

  * Postgres → `pg_dump`
  * MySQL → `mysqldump`

---

## ⚙️ Setup

```bash
# 1) Get env
cp .env.example .env
```

Create the database (PostgreSQL):

```sql
CREATE DATABASE mydb;
```

Install & prepare:

```bash
npm install
npm run prisma:generate
# dev migrations:
npm run prisma:migrate
# or for prod-style apply existing migrations only:
npx prisma migrate deploy

# seed admin + form fields / options
npm run seed
```

Run:

```bash
# development (watch)
npm run dev

# production build + run
npm run build
npm run start
```

Health check:

```
GET /api/health   → { "ok": true }
```

On start, the server logs:

```
API listening:
  Local:   http://localhost:4000
  Network: http://<your-lan-ip>:4000
```

---

## 🔐 Authentication

* `POST /api/auth/login` → `{ token, role, email }`
  Use Bearer token for all **admin** endpoints.
* Passwords are hashed with **bcrypt**.
* Seeded admin takes creds from `.env` (`ADMIN_EMAIL`/`ADMIN_PASSWORD`).

---

## 🔗 API (summary)

**Public**

* `GET /api/health`
* `GET /api/students?skip=&take=`
* `GET /api/students/:id`
* `GET /api/students/find?Nachname=&Vorname=&Geburtsdatum=YYYY-MM-DD`
* `POST /api/students` (upsert with consent gate)
* `GET /api/options/:group`
* `POST /api/options/:group/propose`
* `GET /api/fields` (active form fields; if not exposed, frontend falls back to admin when authed)

**Admin (Bearer token)**

* `DELETE /api/students/:id`
* `GET /api/admin/fields`
* `POST /api/admin/fields` (upsert)
* `DELETE /api/admin/fields/:key`
* `GET /api/options/admin/pending/all`
* `POST /api/options/admin/approve/:id`
* `DELETE /api/options/admin/:id`

Errors are always:

```json
{ "error": "Message", "details": { /* zod issues or context */ } }
```

---

## 💾 Backups (optional, every N minutes)

Enabled by default (`BACKUP_ENABLED=true`).
Reads `.env`:

* `BACKUP_DIR` – where `.sql` dumps go
* `BACKUP_EVERY_MINUTES` **or** `BACKUP_CRON` – frequency
* `BACKUP_RETENTION_HOURS` – auto-rotate old files

> Requires `pg_dump` or `mysqldump` available on PATH.

Disable:

```
BACKUP_ENABLED=false
```

---

## 🗃️ Data & Migrations – Useful Commands

**Common:**

```bash
# Generate Prisma client (after schema changes)
npm run prisma:generate

# Create & apply a dev migration from schema.prisma changes
npm run prisma:migrate             # (equivalent to: npx prisma migrate dev --name dev)

# Apply existing migrations only (production-style)
npx prisma migrate deploy

# Seed data (admin + fields + options)
npm run seed
```

**Fresh start (drop data & reapply migrations):**

```bash
npx prisma migrate reset --force
# (recreates schema from migrations and runs seed)
```

**Quick reset from schema (ignores migrations history) – great in early dev:**

```bash
npx prisma db push --force-reset
npm run seed
```

**Manual Postgres nuke (if you want a blank schema):**

```bash
psql -U postgres -d mydb -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
npx prisma migrate dev --name init
npm run seed
```

---

## 🧱 Schema notes (highlights)

* `Student` has `Aktualisiert_Datum @updatedAt`
* Unique composite:

  ```
  @@unique([Nachname, Vorname, Geburtsdatum])
  ```
* Required fields are enforced via **FormField** + **Zod** (core 3 + Land, Kurs, ErlaubnisDatum, Bilderlaubnis, Datenschutzerlaubnis).
* `FormField.type` is an **enum** (`text | date | tel | checkbox | select`).

---

## 🐞 Troubleshooting

* **Prisma error: “provider must not use env()”**
  In `schema.prisma`, set:

  ```prisma
  datasource db {
    provider = "postgresql" // literal
    url      = env("DATABASE_URL")
  }
  ```

* **`pg_dump`/`mysqldump` not found**
  Install DB client tools and add them to PATH or disable backups (`BACKUP_ENABLED=false`).

* **CORS**
  Make sure `CORS_ORIGIN` in `.env` includes your frontend origin (e.g., `http://localhost:5173` or your LAN URL).

* **Port in use**
  Change `PORT` in `.env` and restart.

---

## 🏃 Scripts (package.json)

```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/server.js",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev --name dev",
    "seed": "tsx prisma/seed.ts"
  }
}
```

> Names can vary in your repo; adjust to your existing scripts if needed.

---

## 📮 Support Endpoints (first-run)

If you still keep the optional seeder endpoint:

```
POST /api/auth/seed-admin
```

…but recommended is using `prisma/seed.ts` (reads `ADMIN_EMAIL`/`ADMIN_PASSWORD` from `.env`).