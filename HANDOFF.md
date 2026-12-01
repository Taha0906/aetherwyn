# ARCANUM: handoff for the Next.js + Supabase + Vercel migration

Reply to the user in Persian. Read README.md first. Target repo: `arcanum-v1` (private).
Do not touch the repository or Vercel project behind the user's existing live site.

## Current state
React + TypeScript client, Node server, local SQLite. API tests and Chromium e2e
(desktop, iPhone 13 emulation, 320px) passed. Client TSX was not typechecked.
Vazirmatn was blocked during browser tests.

## Migration tasks
1. Next.js App Router: set `lang="fa" dir="rtl"`; move client/ to components and routes;
   expose `handle(Request): Response` (server/api.ts) through Route Handlers.
   The client currently uses hash routing.
2. Supabase: replace server/db.ts. DB calls in api.ts are synchronous and must become async.
   Keep XP ledger uniqueness on (user_id, source). Enable RLS; clients must not write
   XP, achievements or unlock state. Service keys stay server-only.
3. Auth: decide between Supabase Auth (guest upgrade must keep progress; current login
   is username based) and the existing custom sessions.
4. SQL sandbox: server/sandbox.ts forks a child process using node:sqlite.
   Verify this on Vercel or redesign it. Never run learner SQL against the Supabase DB.
   Keep the tests for quoted function names, writes, infinite recursion and output caps.
5. Rate limits are in memory; move them to shared storage.
6. Keep server/content.ts (answers) out of the client bundle.
7. Verify with real Vazirmatn, RTL, desktop and mobile; test a Vercel preview deployment
   before the user switches any domain.
