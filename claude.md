# DONE TECH — Claude guide

French phone-repair service + product catalogue. Roles: `customer`, `admin`, `super_admin`.

## Layout (no root workspace; run npm in `client/` or `api/`)
- `client/`: Next 13.5 App Router, TS, RTK Query (`src/redux/api/`, base in `baseApi.ts`), Ant Design, CSS Modules. Pages: `src/app/(homepageLayout)/` public, `src/app/(withLayout)/` dashboards, `login/`, `signup/`.
- `api/`: Express 4, TS, Prisma 5, PostgreSQL, Zod. Routes in `src/app/routes/index.ts` (`/api/v1`); features in `src/app/modules/<feature>/` (route/controller/service/validation); shared in `src/shared/`, middleware in `src/app/middlewares/`.
- Schema: `api/prisma/schema.prisma` (source of truth). `Service` = repair (belongs to User); `Order` = repair invoice (belongs to Service, not e-commerce); `Product` → `ProductCategory`. No cart/checkout.
- Local: client `:3000`, API `:5051/api/v1` (`npm run dev` in each).
- Docs: `docs/` (architecture, data model, API reference, one sheet per feature in `docs/fonctionnalites/`). Read the relevant sheet before exploring code; update it in the same change as the feature.

## Token economy (budget is limited)
- Answer briefly in French. No recaps, no restating the plan, no long explanations unless asked.
- Read only the files needed; use Grep/Glob to locate code, read with offset/limit instead of whole files. Never read `node_modules`, `.next`, `dist`, lockfiles, or `*.sql` seeds.
- No broad exploration, no re-reading files just edited. For locating/understanding code across several files, delegate to the `token-saver` agent (Haiku, read-only, short summaries); no other subagents.
- Make the smallest focused change; no unrelated refactors.
- Run only the smallest relevant check (`npm run lint` in client, `npm test` in api); skip `npm run build` unless asked. Say if a check was skipped.

## Rules
- Enforce authorization on the API, not just the UI.
- Never read/print/commit secrets or `.env` files.
- No seeds, migrations, destructive SQL, or production data without explicit approval.
- No commit/push/deploy unless asked; after a change, give a short English commit message.
- Prod: Vercel (client) + Render (API/DB). Local success ≠ prod; distinguish 401 from 404.
