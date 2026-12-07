# AGENTS.md

Agent instructions for the KosRank repository. Read fully before coding; follow every rule below.

## 1. Project Overview & Tech Stack

- **KosRank** (`kosrank` v0.2.0, private): web app for discovering boarding houses (kos) around the UBSI Margonda campus, with an SPK module that ranks kos using the SAW (Simple Additive Weighting) method.
- Runtime: Node.js 20+. Package manager is **npm** (`package-lock.json` is the only lockfile).
- Framework: **Next.js 16.2.6** (App Router) + **React 19.2.4**. This Next.js version differs from older training data: read the relevant guide in `node_modules/next/dist/docs/` before writing route or middleware code. Route protection lives in `src/proxy.ts` (the Next 16 replacement for `middleware.ts`).
- Language: **TypeScript 5**, `"strict": true`, path alias `@/*` → `src/*`.
- Data layer: **Prisma 7** with driver adapter `@prisma/adapter-pg` (`pg`) on **PostgreSQL**. Client singleton in `src/lib/prisma.ts`; config in `prisma.config.ts` (loads `.env` via dotenv).
- Auth: **NextAuth v5 beta** (`src/auth.ts`): Credentials provider, PrismaAdapter, JWT sessions, bcryptjs hashing, roles `ADMIN` and `USER` only.
- UI: **Tailwind CSS v4** (CSS-first config in `src/app/globals.css`, no `tailwind.config.js`), **shadcn/ui** `base-nova` style built on `@base-ui/react` (NOT Radix), `lucide-react` icons, `framer-motion` on the landing page.
- Validation: **zod v4** at every API/action boundary.
- Tests: **Vitest 4**, `environment: "node"` (no DOM), colocated `*.test.ts`.
- Lint: **ESLint 9** flat config (`eslint-config-next` core-web-vitals + typescript). No Prettier is configured; match existing formatting.

## 2. Architecture & Directory Structure

Data flow: route in `src/app` → server action (`src/features/*/actions.ts`) or route handler (`src/app/api/**`) → Prisma client (`src/lib/prisma.ts`) → PostgreSQL. Pure SAW math is isolated in `src/features/saw` and tested without a database.

```
src/
  app/
    (public)/     # Public: landing, /saw (SAW transparency, no login), /explore, /kos/[slug], /dashboard, /profile
    kos/          # Public SPK module variant: kriteria, sub-kriteria, alternatif, bobot, hasil
    app/          # Authenticated variant of the same SPK module under /app/*
    admin/        # ADMIN-only panel: kos CRUD, bookings, users, kriteria, sub-kriteria, perhitungan, hasil-akhir
    auth/         # login, register, forgot-password, reset-password
    api/          # Route handlers: auth/[...nextauth], register, forgot/reset password, bookings, chats, notifikasi, kos/recommendations
    layout.tsx
    globals.css   # Tailwind v4 theme + brand tokens
  features/       # Domain logic, one folder per module
    saw/          # engine.ts, scorers.ts (pure functions), actions.ts, engine.test.ts
    spk/          # spk.ts, mapping.ts, default-rubric.ts, actions.ts, spk.test.ts
    kos/ bookings/ users/   # "use server" actions per domain
    auth/         # Client forms (LoginForm, RegisterForm, ...) + profile-actions.ts
    dashboard/
  components/
    ui/           # shadcn/ui primitives (CLI-managed)
    layout/ admin/ kos/ spk/ forms/ cards/
  lib/            # prisma.ts (global-cached client), utils.ts (cn)
  auth.ts         # NextAuth config; exports handlers, signIn, signOut, auth
  proxy.ts        # Route guard: /admin/* requires ADMIN; /app/* and /dashboard/* require login; /seller/* redirects to /admin
prisma/
  schema.prisma   # User, Kos, KosImage, Facility, KosFacility, Criteria, SubCriteria, RatingKecocokan, Booking, ChatRoom, ChatMessage
  seed.ts         # Base seeder: users, criteria, rubric
  seed_kost.ts    # Real catalog seeder: reads data_kost.xlsx (233 kos), recomputes SAW
  prisma.config.ts
docs/             # BRD.md, FSD.md, TSD.md, PENJELASAN-SAW.md, design docs
```

- SAW domain: `Criteria` has `weight` and `attribute` (`BENEFIT`/`COST`); `RatingKecocokan` is the kos x criteria score matrix; computed `finalScore` and `ranking` are persisted on `Kos`. Criteria codes are `C1`..`C5` and weights must total 1.0.
- `zustand` and `@tanstack/react-query` are installed but unused; current state is plain React state in client components plus server actions. Do not introduce a second state library without need.

## 3. Essential Commands

```bash
npm install                 # Install dependencies

npm run dev                 # Dev server at http://localhost:3000
npm run build               # Production build (also runs the TypeScript check)
npm start                   # Serve the production build

npm test                    # Run all Vitest tests (vitest run)
npm run lint                # ESLint over the repo

npx prisma generate         # Regenerate Prisma client after schema changes
npx prisma db push          # Sync schema to the DB (no migrations folder is committed)
npm run seed                # Base seeder (users, criteria, rubric)
npm run seed:kost           # Catalog seeder from data_kost.xlsx (233 kos)
```

- Required env vars: `DATABASE_URL` (PostgreSQL) and `AUTH_SECRET`, both in `.env` (gitignored).
- There is no Dockerfile, CI workflow, or e2e suite in this repo; do not assume one exists.

## 4. Coding Standards & Conventions

- TypeScript strict everywhere. No `any` in new code; the `@ts-ignore` lines in `src/auth.ts` are legacy, do not replicate them.
- Naming: `kebab-case` route folders, `PascalCase.tsx` component files, `camelCase.ts` logic files (`engine.ts`, `spk.ts`).
- Server/client split: mark client components with `"use client"` at line 1. All mutations go through `"use server"` actions in `src/features/<domain>/actions.ts`. Never import Prisma into client components.
- Actions return `{ success: boolean, error?: string }` result objects; parse untrusted input with zod inside actions and route handlers before touching Prisma.
- Auth: call `auth()` from `@/auth` in server code and check `user.role === "ADMIN"` for admin mutations. `proxy.ts` guards pages only; every admin server action must re-check the role itself. Keep `proxy.ts` matchers in sync when adding protected route groups.
- Styling: Tailwind v4 utilities; use the design tokens in `src/app/globals.css` (brand: orange `#E8760F` / `#C05F08`, navy `#232F3E` on cream). Use `cn()` from `@/lib/utils` for conditional classes. Do not hardcode ad-hoc colors that bypass the tokens.
- UI kit: compose from `src/components/ui/*` (shadcn base-nova). Icons: `lucide-react` only.
- UI copy and code comments are written in Bahasa Indonesia. Product name is "KosRank", never "SPK Kos" (the method is still "metode SPK SAW").
- SPK entities keep Indonesian names (kriteria, sub-kriteria, alternatif, bobot, hasil) in routes, actions, and DB fields.
- Every data view needs empty, loading, and error states. No comments unless logic is non-obvious; no emoji in code.
- Tests run in Node without a DOM: keep calculation logic in pure functions (see `src/features/saw/scorers.ts`) and colocate tests as `<name>.test.ts`.

### UI Craft, Anti-Slop & Motion Standards

- **Anti-Slop Aesthetic**: Avoid generic AI UI patterns (no repetitive 3-column feature grids, no bland white boxes with drop shadows, no generic purple/blue gradients, no placeholder stock photos, no buzzword marketing copy). Build purposeful layouts with clear visual hierarchy, crisp borders (`border-border/60`), subtle surface layering on the cream background, and strong typographic contrast using the brand palette (`#E8760F` orange, `#232F3E` navy).
- **Interactive & Expressive UI**: Prioritize rich, modern components—bento grids, interactive filter pills, score breakdown visualizers, sticky comparison bars, and responsive card micro-interactions—tailored to the KosRank student boarding-house domain.
- **Motion & Animation (`framer-motion`)**:
  - Use `framer-motion` across all key views (landing, `/explore`, `/kos/[slug]`, `/saw`, and `/dashboard`), not only the landing page.
  - Apply purposeful entrance transitions (`initial`, `animate`, `whileInView` with `viewport={{ once: true }}`), staggered list reveals for kos cards and SAW ranking rows, smooth layout transitions (`layoutId` for active tabs/filters and ranking reorder), and tactile hover/tap states (`whileHover`, `whileTap`).
  - Keep animations snappy (`duration: 0.25` to `0.45`, ease-out curves) and GPU-friendly (`transform`, `opacity` only—never animate layout-thrashing properties like `width`/`height` directly).
  - Respect accessibility: wrap animated sections or check `useReducedMotion()` so users with reduced-motion preferences are supported.

## 5. Boundaries & Constraints

Do NOT edit manually:
- `package-lock.json`: change dependencies only via `npm install <pkg>`.
- `node_modules/`, `.next/`, `out/`, `tsconfig.tsbuildinfo`, `next-env.d.ts`: generated artifacts.
- `src/components/ui/*`: shadcn CLI-managed primitives; add components with `npx shadcn@latest add <component>` instead of hand-writing new ones.
- `data_kost.xlsx`: the real dataset and source of truth; seeders must read it, never fabricate demo catalog data.
- `.beads/` state and `.beads/issues.jsonl` (passive export), `.dolt/`: managed by the `bd` CLI.
- Managed blocks in `AGENTS.md`/`CLAUDE.md` (`<!-- BEGIN ... END -->`, `<!-- antislop:start/end -->`): injected by tooling, leave intact.
- Files under `docs/`: requirement/spec documents; update only when the task asks for it.

Security:
- Never commit, echo, or hardcode secrets. `DATABASE_URL` and `AUTH_SECRET` exist only in `.env` (gitignored); read them via `process.env`. Do not touch `.env` unless the task explicitly requires it.
- Never log or return password hashes or reset tokens; password reset tokens are stored as SHA-256 hashes with expiry.
- Never add fabricated statistics, testimonials, or compliance claims to the UI.

## 6. Workflow & Verification Rules

Before declaring any task done, run and pass all of these:
1. `npm run lint` with zero errors.
2. `npm test` with all tests passing. The SAW oracle tests (`src/features/saw/engine.test.ts`, `src/features/spk/spk.test.ts`) pin exact scores and rankings; change expected values only with a verifiable reason.
3. `npm run build` must succeed (it runs the TypeScript check).
4. After changing `prisma/schema.prisma`: run `npx prisma generate`, then `npx prisma db push`, and re-run the affected seeders when ranking data changes.
5. When SAW/SPK logic changes: verify the rendered rankings against actual DB data (`Kos.finalScore`, `Kos.ranking`). UI numbers must match the DB, and changing inputs (weights, selected alternatives) must visibly change the output.
6. Document notable user-facing changes in `CHANGELOG.md` (Keep a Changelog format, SemVer versioning).
7. Track work with the `bd` (Beads) CLI per the Beads section below; run `bd prime` if Beads context is missing.

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:1105d646 -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:
   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   git push
   git status
   ```
5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**
- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
<!-- END BEADS INTEGRATION -->

<!-- BEGIN BEADS CODEX SETUP: generated by bd setup codex -->
## Beads Issue Tracker

Use Beads (`bd`) for durable task tracking in repositories that include it. Use the `beads` skill at `.agents/skills/beads/SKILL.md` (project install) or `~/.agents/skills/beads/SKILL.md` (global install) for Beads workflow guidance, then use the `bd` CLI for issue operations.

### Quick Reference

```bash
bd ready                # Find available work
bd show <id>            # View issue details
bd update <id> --claim  # Claim work
bd close <id>           # Complete work
bd prime                # Refresh Beads context
```

### Rules

- Use `bd` for all task tracking; do not create markdown TODO lists.
- Run `bd prime` when Beads context is missing or stale. Codex 0.129.0+ can load Beads context automatically through native hooks; use `/hooks` to inspect or toggle them.
- Keep persistent project memory in Beads via `bd remember`; do not create ad hoc memory files.

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md for details and anti-patterns.
<!-- END BEADS CODEX SETUP -->

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, always on: `antislop`: `.agents/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.agents/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.agents/skills/antislop-copywriting/SKILL.md`
- People: `antislop-human`: `.agents/skills/antislop-human/SKILL.md`
- Mobile / responsive: `antislop-layoutmobile`: `.agents/skills/antislop-layoutmobile/SKILL.md`
- Code comments: `antislop-code`: `.agents/skills/antislop-code/SKILL.md`
Before starting, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
