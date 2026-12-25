# LeftBehind — Modern Rebuild Recovery Plan

Last updated: 2026-12-25

## Goal

Continue the modern LeftBehind rebuild on a separate branch. Keep the installed Expo APK and the legacy Expo source as a read-only reference until the replacement has been tested. Do not replace working legacy code or merge unverified changes into `master`.

## Product direction

- A real, interactive MapLibre globe with country boundaries and a progressive globe → continent → country → city → street exploration flow.
- A clean, confident interface: remove glassmorphism, blur surfaces, translucent panels, glossy rims and decorative gradients. Use solid, accessible surfaces, clear hierarchy, restrained shadows and consistent light/dark themes.
- Foreground live location with clear permission, denied-permission and unavailable-location states.
- Location-aware weather with a clearly identified provider, timestamp, units and graceful loading/error/offline states.
- Real nearby hotels, restaurants and attractions; no fabricated demo pins, ratings, prices or claims of live data.
- Preserve useful legacy capabilities where appropriate, including saved places, trips, profile, wishlists, packing insights and emergency features, but re-implement them against the modern architecture rather than copying the legacy UI wholesale.
- Responsive web experience now; cross-platform mobile delivery is a separate implementation milestone. The current repository audit says no Flutter app exists yet.

## Verified starting point

- The repository default branch is `master`.
- The modern web app lives under `apps/web`; the globe route is implemented in `apps/web/src/pages/globe.tsx`.
- The progress log records a MapLibre globe with 177 countries, country selection, GPS positioning and destination markers.
- The backend uses PostgreSQL/PostGIS and includes a `nearby_places` RPC.
- The progress log also records that the full globe-to-street flow is partial.
- The legacy Expo app remains at the repository root and is marked frozen. Its legacy map still uses demo places and has `PLACES_API_CONFIGURED = false`.
- Live weather has not been verified as implemented. Treat it as pending until a provider integration and end-to-end test are present.
- The existing progress log records that app-level client tests are not yet in place.

## Delivery sequence

### 0. Protect and audit
- Keep `master` unchanged; work on `recovery/modern-leftbehind`.
- Inventory the web app, globe, API, database, design tokens, deployment configuration and current build checks.
- Record which features are genuinely live, mocked, partial or absent.
- Keep the Expo app untouched as a functional reference.

### 1. Establish the visual foundation
- Audit all web routes and shared components for blur, backdrop filters, translucent fills, glass borders/rims and gradient-heavy decoration.
- Replace these with solid semantic design tokens and reusable accessible components.
- Verify light/dark modes, mobile breakpoints, keyboard focus and contrast.
- Do not change map functionality during this pass.

### 2. Complete geographic exploration
- Verify globe rendering, country selection/search, camera transitions, destination markers and map attribution.
- Complete the globe → continent → country → city → street transition while preserving selected coordinates and context.
- Verify GPS recentering, permission denial and manual search fallback.
- Verify nearby-place queries against real database records; remove demo data from user-facing flows.

### 3. Add dependable live context
- Select and document a weather provider and key-management approach before implementation.
- Add location-aware current conditions and forecast, with timestamp, units, loading, stale-data, offline and error states.
- Verify geolocation is used only with permission and that API secrets are never shipped in the client.
- Test real nearby search, filtering, pagination and empty states.

### 4. Restore and integrate core travel features
- Audit legacy capabilities and map each to the modern data model and routes.
- Prioritize authentication/profile, saved places and collections, trips, wishlist, packing tools and emergency information.
- Add offline caching and synchronization only with explicit conflict/error handling.

### 5. Mobile and release readiness
- Decide and implement the mobile client against the same backend contracts; do not imply the frozen Expo app is already the new cross-platform client.
- Add client tests, accessibility checks, API integration tests and end-to-end smoke tests.
- Verify deployment preview and production configuration before release.
- Build a replacement APK only after the mobile implementation is real and tested.

## Working rules

1. Never modify or delete the legacy Expo app as part of the modern web rebuild.
2. Never merge directly into `master` without a reviewed, tested pull request.
3. Never label mocked data as live.
4. Never remove an existing feature without recording the replacement or an explicit product decision.
5. Each milestone must include changed files, verification commands/results, known gaps and a rollback path.
