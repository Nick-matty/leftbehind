# LeftBehind Web Release — Baseline Audit

Audit date: 2026-12-15
Repository: https://github.com/Nick-matty/leftbehind
Audited ref: master
Audited commit: b5b965b864f3c0684d6b6482fee423c5945078cc
Scope: public web application and the backend it depends on. The legacy Expo application is preserved and out of scope.

## Executive assessment

The repository contains a meaningful web foundation, but it is not a release-ready product. The web app is a Vite/React application with a MapLibre globe, an explore page, a place detail page, design tokens and an Express/PostgreSQL API. The backend schema and SQL work are substantial. The largest release blockers are incomplete web journeys, a lack of authentication/session integration in the web client, unfinished user and admin experiences, backend query and authorization defects, inconsistent setup documentation, and no automated web test/CI workflow.

The last recorded code change on `master` is 2026-11-18. This audit does not claim that historical build or database checks were rerun on 2026-12-15.

## Repository facts observed

- Default branch: `master`; one branch was listed at audit time.
- Latest commit on `master`: `b5b965b` (2026-11-18).
- No open GitHub issues or releases were returned.
- The repo contains a legacy Expo app at the root, a separate `apps/web` Vite application, an Express server in `server/`, and a second SQL/Supabase-oriented schema/migration set in `backend/supabase/`.
- `apps/web/package.json` has `typecheck` and `build` scripts. No web unit/E2E test files or `.github/workflows` directory were present in the audited tree.
- The web app currently exposes Home, Globe, Explore, Place Detail and Design routes. Saved and Profile routes are placeholders. There is no `apps/admin` application.
- `apps/web/vite.config.ts` proxies `/api` to `http://localhost:4000`.
- `server/src/app.ts` mounts the Express API routes. `server/src/db.ts` uses node-postgres (`pg`) and `server/prisma/schema.prisma` declares PostgreSQL.
- `server/.env.example` still documents SQLite as the default, contradicting the actual PostgreSQL runtime/schema.
- The README and several architecture documents describe different backend arrangements (including Supabase/PostgREST) from the Express API currently wired to the web app. Documentation needs one authoritative web-release architecture.

## Current web feature inventory

| Area | Baseline status | Evidence / gap |
| --- | --- | --- |
| Public shell and design tokens | Implemented; historical build recorded | Header/footer, route shell, tokens and component inventory exist. Re-run build in CI. |
| Interactive globe | Implemented; historical browser verification recorded | MapLibre + Natural Earth countries; needs current automated smoke coverage and robust error handling. |
| Country search and selection | Implemented | Search is local to country catalogue; not unified with destination/place search. |
| Explore catalogue | Partial | Search input is not passed to `fetchNearbyPlaces`; filter changes do not reliably trigger reload; pagination/load-more logic is defective; location/radius filtering is not wired. |
| Place detail | Partial / broken actions | Save button navigates back instead of saving; hero image path is assigned as raw CSS backgroundImage rather than a `url(...)`; reviews and directions are absent. |
| Home | Incomplete | Featured and nearby sections are hard-coded empty states instead of reading the catalogue. |
| Authentication and profile | Not implemented in web | Profile route is a placeholder; no web sign-in/register/session provider is wired. |
| Saved places and collections | Backend endpoints exist in part; web journey incomplete | No Saved page; client and server collection URL/response contracts do not align; client requests lack visible bearer-token integration. |
| Reviews | Backend routes exist; web journey incomplete | No review list/form/edit/delete UI; server review list query has parameter-binding defects requiring correction. |
| Notifications | Backend route exists; web journey incomplete | No notification centre or user preferences UI. |
| Admin dashboard | Not implemented | No `apps/admin`; no admin CRUD/moderation UI. |
| Accessibility and responsive QA | Partial / unverified | Some accessible primitives exist; no current automated accessibility or E2E gate. |
| Deployment | Not implemented | Deployment doc is a plan; no production environment or release workflow is evidenced. |

## High-priority backend defects observed in source

These are source-level findings and must be reproduced with tests before being considered fixed:

1. `server/src/routes/places.ts` interpolates user-controlled search, destination and kind values into SQL text in its search branch. This creates SQL-injection risk. Replace with parameterized SQL/RPC calls.
2. The unfiltered public places list selects from `places` without a published-status predicate. Confirm and enforce the intended public visibility policy.
3. `server/src/routes/destinations.ts` builds a parameterized `whereClause` but its count query omits the parameter array; its list-query branches also do not consistently apply all filters.
4. `server/src/routes/reviews.ts` constructs review list SQL with positional placeholders that do not match the supplied values when filtering by place or destination.
5. `server/src/routes/saved-places.ts` returns an incorrect join for destination saves and exposes collection routes under `/api/saved-places/collections`, while the web API client calls `/api/collections`.
6. `apps/web/src/lib/api-client.ts` does not provide a shared authenticated request layer. Several user-specific calls do not attach bearer tokens; the UI must not expose or imply these operations work until session handling is implemented.
7. Server setup docs and `server/.env.example` disagree with the PostgreSQL implementation. A fresh setup must be deterministic and documented.
8. The server has no meaningful automated route/integration test suite in the audited tree.

## Architecture decision for this release

- Complete the **web product only** in this workstream.
- Preserve the root Expo app; do not delete or migrate it as part of web completion.
- Treat `apps/web` + `server/` + the PostgreSQL schema actually used by the server as the release path. Reconcile or clearly quarantine the unused/legacy Supabase migration set after verifying its relationship to the active database; do not silently remove it.
- Keep public map tiles keyless where possible and retain required OpenFreeMap/OSM attribution.
- Never ship fabricated destinations, reviews, ratings, images or business data.
- Keep privileged operations server-side. No database service credentials in browser bundles.
- Add a CI verification gate before broad feature work.

## Implementation sequence and release gates

### Gate 0 — Baseline and CI
- Add a web CI workflow that installs from the committed lockfile and runs typecheck + production build.
- Record the actual CI result. Do not report a build as passing based only on old progress notes.

### Gate 1 — Backend correctness and security
- Fix SQL injection and parameter binding defects.
- Enforce published-only public reads.
- Align saved-place/collection/review API contracts.
- Add route tests for auth boundaries, ownership, validation, pagination, and public visibility.
- Make server setup and database migration instructions reproducible.

### Gate 2 — Web foundation
- Add typed API client with consistent error handling, abort support and bearer-token support.
- Add web auth/session flow: register, login, logout, refresh, profile and password recovery (subject to the actual server contract).
- Add route guards and session-aware navigation.

### Gate 3 — Discovery
- Connect home to published destination/place APIs.
- Repair explore search, filters, pagination and location handling.
- Complete place details with galleries, facts, map/directions, save/unsave and reviews.
- Complete globe-to-local discovery handoff and ensure map controls are keyboard accessible.

### Gate 4 — User features
- Saved places, collections, reviews, profile, settings and in-app notifications.
- Ensure all private data is tied to the authenticated user and verified server-side.

### Gate 5 — Admin and moderation
- Build a separate admin web surface or a clearly isolated admin route group.
- Implement server-verified role gates, catalogue management, publishing, user/role management, moderation and audit history.
- Add tests proving non-admin users cannot perform privileged actions.

### Gate 6 — Release readiness
- Add unit, API integration and Playwright end-to-end tests.
- Run accessibility, responsive, performance and security checks.
- Add production deployment configuration, health checks, monitoring notes, privacy/terms placeholders and a documented rollback path.
- Only call the product complete after a production-like smoke test passes.

## Known limits of this audit

This is a GitHub source audit. The current repository could not be executed in a local runtime during this audit, and no live production credentials or deployment environment were inspected. All historical test results are attributed to their dated repository documentation, not represented as fresh test runs.
