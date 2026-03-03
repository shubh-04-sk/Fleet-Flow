# FleetFlow (Next.js)

FleetFlow is a modular fleet and logistics management platform with:

- role-based authentication and dashboards
- vehicle and driver lifecycle management
- trip dispatch workflows with validation rules
- maintenance, fuel, and expense tracking
- analytics plus monthly CSV/PDF report export

## Tech Stack

- Next.js (App Router, TypeScript)
- Prisma ORM + SQLite
- JWT session auth (httpOnly cookie)
- REST API routes for all core entities

## Setup

1. Install dependencies:

```bash
npm install
```

2. Generate Prisma client:

```bash
npm run prisma:generate
```

3. Initialize schema (fallback method currently used in this project):

```bash
npx prisma db execute --schema prisma/schema.prisma --file prisma/init.sql
```

4. Seed default users:

```bash
npm run db:seed
```

5. Run app:

```bash
npm run dev
```

App runs at `http://localhost:3000`.

## Demo Users

All users share password: `Password123!`

- `manager@fleetflow.local` (FLEET_MANAGER)
- `dispatcher@fleetflow.local` (DISPATCHER)
- `safety@fleetflow.local` (SAFETY_OFFICER)
- `finance@fleetflow.local` (FINANCIAL_ANALYST)

## Key Business Rules Implemented

- blocks overweight cargo dispatch
- blocks driver assignment when license is expired
- hides vehicle availability while under maintenance (`IN_SHOP`)
- auto-updates vehicle/driver statuses on trip dispatch/completion
- enforces relational links across trips, vehicles, drivers, and expenses
