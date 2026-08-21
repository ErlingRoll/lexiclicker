# Lexiclicker

Lexiclicker is a language-learning game that turns short practice sessions into
progression. The first slice supports English-speaking learners studying
Japanese through multiple-choice vocabulary cards.

## Architecture

- `apps/frontend`: independently deployable React, Vite, TypeScript, and
  Tailwind CSS client.
- `apps/backend`: independently deployable Express and TypeScript API.
- `packages/models`: shared Zod schemas and inferred TypeScript types.
- `packages/api-client`: typed browser/client API wrapper.
- `supabase/migrations`: database schema and starter Japanese vocabulary.

The backend uses Supabase when `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` are configured. If they are not configured, it
starts in an explicit local demo mode backed by an in-memory repository so the
UI can be developed without credentials. Demo progress resets when the
backend restarts.

## Getting started

1. Install Node.js 20 or newer.
2. Install dependencies:

   ```sh
   npm install
   ```

3. Copy `.env.example` to `.env` and fill in Supabase values when using a
   Supabase project. The frontend and backend can also use their own
   environment files:

   ```text
   apps/frontend/.env.local
   apps/backend/.env
   ```

4. Start both applications:

   ```sh
   npm run dev
   ```

   The frontend runs at <http://localhost:3000> and the API at
   <http://localhost:3001>.

## Useful scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start frontend and backend together |
| `npm run build` | Build all workspaces |
| `npm run typecheck` | Type-check all workspaces |
| `npm run lint` | Lint all workspaces |
| `npm run test` | Run workspace tests |
| `npm run start` | Start the built backend |

## Initial product assumptions

- English is the initial fluent language and Japanese is the initial target
  language.
- A player begins with a small set of everyday nouns.
- A correct answer awards 10 points and 15 experience; an incorrect answer
  awards no points or experience.
- The first practice card is vocabulary-focused. The domain model already
  includes Nouns, Verbs, Adjectives, Listening, and Structure skills so future
  practice modes can share the same progression model.
- Authentication is designed around Supabase Auth. The initial UI uses a
  password login when Supabase is configured, including an optional
  device-persistent session. A stable local demo player identifier is used
  when Supabase is not configured, which keeps the first end-to-end feature
  usable locally.
