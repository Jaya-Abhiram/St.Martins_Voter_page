# School Election Management System

Production-ready school election platform with:

- React + TypeScript + Tailwind CSS + Framer Motion frontend
- Node.js + Express + TypeScript backend
- PostgreSQL + Prisma ORM
- Principal portal and parents portal
- Secure student verification and duplicate-vote protection

## Setup

1. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET`, `ELECTION_VERIFICATION_SECRET`, and principal credentials.
2. Install dependencies.
3. Run Prisma migrations and generate the client.
4. Start the dev servers.

## Scripts

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run prisma:migrate`
- `npm run prisma:generate`
- `node scripts/sync-to-neon.mjs`

## Notes

- The principal portal uses cookie-based JWT authentication.
- Structural election edits are locked to draft elections.
- While voting is live, the dashboard only exposes participation stats, never vote counts.
- The parents portal shows status during voting and full results only after publication.
