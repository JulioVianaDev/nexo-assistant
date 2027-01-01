# Nx Monorepo Guide

## Projects

| Project                      | Path                       | Type                    |
| ---------------------------- | -------------------------- | ----------------------- |
| `@nexo/types`                | `packages/types`           | Shared TypeScript types |
| `@nexo/backend`              | `apps/backend`             | NestJS API              |
| `@nexo/frontend`             | `apps/frontend`            | Vite + React SPA        |

## Dependency Graph

```
@nexo/types ──────┬──→ @nexo/backend
                  └──→ @nexo/frontend
```

Nx automatically builds dependencies first via `"dependsOn": ["^build"]`.

Run `npm run graph` to visualize the full dependency graph in your browser.

---

## Development

```bash
# Start both backend + frontend (builds types first)
npm run dev

# Start only backend
npm run dev:backend

# Start only frontend
npm run dev:frontend
```

---

## Production Build

### Full build (all projects in correct order with caching)

```bash
npm run build
```

This runs `nx run-many -t build` which:

1. Builds `@nexo/types` (`tsc`)
2. Builds `@nexo/backend` (`nest build -b swc`) — only after types completes
3. Builds `@nexo/frontend` (`tsc -b && vite build`) — only after types completes

Steps 2 and 3 run in parallel since they don't depend on each other.

**Second run hits cache** — if no files changed, Nx skips the build entirely.

### Individual builds

```bash
npm run build:backend    # builds types first, then backend
npm run build:frontend   # builds types first, then frontend
npm run build:types      # builds only types
```

---

## Database Migrations (TypeORM)

All migration commands run from root and delegate to the backend workspace:

```bash
# Run main database migrations (public schema)
npm run db:run:main

# Run tenant database migrations (all tenant_<uuid> schemas)
npm run db:run:tenant

# Generate a new main database migration
npm run db:generate:main

# Generate new tenant database migrations
npm run db:generate:tenant:all
```

These use `ts-node` and require the `.env` file at root with database credentials.

---

## Start Production Server

```bash
# After build, start the NestJS server from compiled dist/
npm run start:prod
```

This runs `node dist/main` inside `apps/backend/`.

---

## Seeding

```bash
npm run seed
```

---

## Testing

```bash
# Run all tests
npm run test

# Run only backend tests
npx nx run @nexo/backend:test
```

---

## Linting

```bash
# Lint all projects
npm run lint

# Lint only backend
npx nx run @nexo/backend:lint
```

---

## Caching

Nx caches `build`, `lint`, and `test` targets. Cached results are stored in `.nx/cache/` (gitignored).

```bash
# Clear cache if needed
npx nx reset
```

To see if a task will hit cache:

```bash
npx nx run @nexo/types:build --verbose
# Output will say "Nx read the output from the cache" if cached
```

---

## Tanstack AI Fork

The backend uses a custom fork of `@tanstack/ai`. The tarballs are at `apps/backend/.tanstack-fork-tarballs/` (gitignored).

To rebuild the fork after a clean clone:

```bash
cd apps/backend
bash install-tanstack-fork.sh
```

This clones the fork, builds it, packs tarballs, installs them, and updates `package.json` `file:` references.

---

## Useful Nx Commands

```bash
npx nx graph                          # Visual dependency graph
npx nx show projects                  # List all projects
npx nx show project @nexo/backend # Show project config
npx nx run-many -t build --skip-nx-cache  # Force rebuild (no cache)
npx nx affected -t build              # Build only affected projects (based on git diff)
npx nx reset                          # Clear Nx cache
```
