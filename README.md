# DaxLab Surveys

Survey rewards site – Next.js 15 + TypeScript + Tailwind CSS v4.
Currently runs on **mock data** (mock survey provider, mock payouts, mock fraud checks).

## Run it on your computer (Windows)

1. Install **Node.js 20 or newer** (LTS) from https://nodejs.org
2. Open this folder in VS Code, then open a terminal (Ctrl + `).
3. Install packages (first time only):
   ```
   npm install
   ```
4. Copy `.env.example` to `.env.local`.
5. Start the dev server:
   ```
   npm run dev
   ```
6. Open http://localhost:3000 – on your phone, use your PC's local IP (same Wi-Fi), e.g. http://192.168.1.20:3000

## Pages

| URL | What it is |
| --- | --- |
| `/` | Landing page |
| `/signup`, `/login` | Account forms (UI only for now – Phase 2 adds real auth) |
| `/earn` | Survey wall with filters |
| `/survey/[id]` | Mock survey – submitting sends a signed postback through the real handler |
| `/cashout` | Cash-out form with method minimums and trust limits |
| `/profile` | Stats, trust level, activity (credited = green) |
| `/terms`, `/privacy`, `/support` | Draft placeholder pages |

## Where things live

```
src/app/                 pages and API routes
src/app/(app)/           logged-in screens (share the bottom nav)
src/app/api/postback/    where survey providers will call you
src/app/api/mock-complete/  dev-only fake provider
src/lib/providers/       survey provider interface + mock
src/lib/postback.ts      postback logic (verify signature, skip duplicates)
src/lib/payouts.ts       payout methods, limits, payout interface + mock
src/lib/fraud.ts         fraud check interface + mock, Gmail normalising
src/lib/mockUser.ts      demo account data (replaced by the database in Phase 3)
prisma/schema.prisma     database design (not wired yet)
```

## Colours

White, black (#111111) and orange (#F97316). Green (#15803D) is used only for credited points.
Defined once in `src/app/globals.css`.

## Next steps (see the Build Plan doc)

- Phase 2: real sign-up/login (Auth.js + email verification)
- Phase 3: Postgres + Prisma ledger (schema already in `prisma/`)
- Phase 4–5: store postbacks/ledger, withdrawals, admin panel
- Phase 7: swap mocks for Turnstile, IPQualityScore, Fingerprint, CPX/BitLabs, PayPal payouts
