# La Douceur — Project Roadmap

> This document tracks the phased delivery of the La Douceur food & beverage e-commerce platform.
> Status vocabulary: **Not Started**, **In Progress**, **Blocked**, **Completed**.
> A phase is only **Completed** when its tasks, acceptance criteria and verification tests are satisfied.

**Overall status (2026-11-28):** Phases 0–10 are complete. The application builds, typechecks, passes 31 automated tests and was smoke-tested end to end against the local PostgreSQL database. Remaining work is business-owned configuration (real prices, fees, zones, hours, contact details, logo) and deployment with production secrets.

## Phase 0 — Project Audit and Technical Planning

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** None
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Inspect the existing codebase, identify the stack and gaps, choose the target architecture and record decisions.
- **Tasks:**
  - [x] Inspect workspace (`C:\Users\CodeX-Tech-Profess\Desktop\La Douceur`) including hidden files — directory was empty.
  - [x] Check available tooling: Node v26.13.1, npm 11.20.0, Docker 29.9.3 (daemon running), Git. No local PostgreSQL client; PostgreSQL 16 Docker image available.
  - [x] Confirm no existing frontend/backend, package manager, ORM, authentication, API, migrations, components or environment configuration.
  - [x] Select production-oriented stack (see Architecture Decisions).
  - [x] Design database relationships and module boundaries.
  - [x] Create `ROADMAP.md` and `IMPLEMENTATION_STATUS.md`.
- **Acceptance criteria:**
  - [x] Audit result documented (empty project → new architecture).
  - [x] Stack, database design and phase plan documented.
  - [x] Risks and external dependencies identified.
- **Files changed:** `ROADMAP.md`, `IMPLEMENTATION_STATUS.md`.
- **Tests executed:** Tooling/version checks (`node --version`, `npm --version`, `docker info`, npm registry queries). All passed.
- **Unresolved issues:** No business-provided delivery prices, opening hours, contact details, or customer testimonials yet. These remain configurable via Store Settings and delivery zones; no values are invented in source code.
- **Next phase:** Phase 1 — Project Foundation and UI Design System.

## Architecture decisions (Phase 0)

| Concern | Decision | Rationale |
| --- | --- | --- |
| Framework | Next.js 15 App Router, React 19, TypeScript | Server-first rendering, route handlers, strong typing. |
| Styling | Tailwind CSS 4.3 with CSS-first `@theme` tokens and `@import "tailwindcss";` | Design tokens live in one CSS file; responsive, maintainable utility classes. |
| Database | PostgreSQL 16 (local Docker container for development) | Required relational integrity, transactions, indexes, monetary types. |
| ORM | Prisma 6 with explicit migrations and seed | Type-safe queries, migration history, relational modelling. |
| Money | Integer minor units throughout application code | No floating-point financial calculation. |
| Auth | `bcryptjs` hashing + signed `jose` JWT in HttpOnly, SameSite cookie; server-side role checks | Self-contained, no external auth vendor or paid service required. |
| Validation | Zod schemas shared between client and server | Single source of truth for input validation. |
| Payments | `PAYMENT_ENABLED=false`, `paymentMethod` nullable, separate `paymentStatus`/`paymentReference`, `Payment` table scaffold, no provider SDK | Meets the "on hold" requirement without fake success or card fields. |
| Maps | Optional server-side geocoding proxy (`MAPS_API_KEY` server-only); manual entry always available | No client-side secret exposure and graceful fallback. |
| Images | Local sample photography in `public/images` | Deterministic local delivery without hotlinking. Image generation was unavailable, so no generated assets are claimed. |
| Testing | Vitest units for pricing/validation/delivery/status/security, API route export smoke test, plus live HTTP/database smoke checks | Fast feedback plus real workflow verification. |

## Database relationship design (Phase 0)

- `User 1—N Address`, `User 1—N Cart`, `User 1—N Order`, `User 1—N AuditLog`.
- `Category 1—N Product`; `Product 1—N ProductImage`, `Product 1—N ProductVariant`.
- `AddOnGroup 1—N AddOn`; `AddOnGroup N—M Product` through `ProductAddOnGroup` (reusable option groups).
- `Cart 1—N CartItem`; `CartItem N—1 Product`, `N—1 ProductVariant` (nullable), with validated add-on IDs stored on the item.
- `Order 1—N OrderItem`, `1—N OrderStatusHistory`, `1—N Payment`; `Order N—1 User` (nullable) and `N—1 Address` (nullable).
- `OrderItem` stores product/variant/add-on **snapshots** and unit prices — historical orders never depend on mutable catalogue data.
- `DeliveryZone` drives server-side delivery fee/minimum/timing/distance validation; zone details are snapshotted on the order.
- `StoreSettings` singleton row centralizes business configuration; `ProjectPhase` tracks this roadmap; `AuditLog` records privileged actions.

## Technical risks and dependencies

| Risk / dependency | Mitigation |
| --- | --- |
| No business-supplied prices, delivery fees, hours, contact info | All configurable in DB/admin; seeded values are explicitly marked as development samples and can be replaced. |
| No live payment provider | `PAYMENT_ENABLED=false`; admin manually records payment status; no fake success. |
| No map provider configured | Manual address entry always available; geolocation stores coordinates; geocoding proxy only when `MAPS_API_KEY` set. |
| PostgreSQL requirement on deployment | `.env.example` + README document `DATABASE_URL`; local Docker command provided. |
| Guest order privacy | Unpredictable `trackingToken` stored on order; token required for guest tracking; no sequential ID exposure. |
| Testimonials / claims | No fabricated reviews; section only shows testimonials if explicitly added to configuration. |

## Phase 1 — Project Foundation and UI Design System

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phase 0
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Application scaffolding, layouts, design tokens and a reusable component library.
- **Tasks:**
  - [x] Initialise Next.js 15 + TypeScript + Tailwind project and install dependencies.
  - [x] Create central design tokens (grey/ash palette, citrus accent `#D6DF9A`, typography, radii, shadows) in `src/app/globals.css` using Tailwind v4 `@theme`; `@import "tailwindcss";` replaces the legacy `@tailwind` directives and the JS config is removed.
  - [x] Build shared UI primitives (Button, Input, Textarea, Select, Card, Badge, Modal, DataTable, Skeletons, Toast, StatusBadge, OrderStepper, EmptyState/ErrorState).
  - [x] Build responsive storefront layout/navigation/footer and protected admin shell with navigation.
  - [x] Define reusable formatting/validation utilities and shared types.
- **Acceptance criteria:**
  - [x] `npm run dev` and `npm run build` succeed.
  - [x] Primitives are reused across storefront and admin (no duplicated ad-hoc components).
  - [x] Layouts are responsive via fluid Tailwind breakpoints; mobile/tablet/desktop markup reviewed.
- **Files changed:** `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.js`, `src/app/globals.css`, `src/app/layout.tsx`, `src/components/ui/*`, `src/components/layout/*`, `src/lib/utils.ts`, `vitest.config.ts`.
- **Tests executed:** `npm run typecheck` passed; `npm run build` passed; live HTTP checks returned 200 for `/`, `/menu`, `/cart`, `/checkout`, `/about`, `/contact`, `/account/login`, `/account/register`, `/orders/track`.
- **Unresolved issues:** Real-device visual QA was not available in this environment; layout verified by markup review and successful server rendering.
- **Next phase:** Phase 2 — Database and Backend Architecture.

## Phase 2 — Database and Backend Architecture

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phase 1
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Prisma schema, migrations, seed data and validated service/API architecture.
- **Tasks:**
  - [x] Implement all entities, relations, indexes, unique constraints and money fields.
  - [x] Create migrations `20261128101430_init` and `20261128101628_delivery_rules`, plus a development seed with five categories, sample menu, admin/customer users, settings and an inactive placeholder zone.
  - [x] Implement DB client, error envelope, Zod validation helpers, pagination, audit service, rate limiter and admin context.
  - [x] Build cart, pricing, delivery, order, settings and notification services with server-side pricing.
- **Acceptance criteria:**
  - [x] `prisma migrate dev` and `prisma db seed` run successfully against the local container.
  - [x] Server recalculates all prices; no client price is trusted (verified with tampered `unitPrice`/`price` payload).
  - [x] API errors use a consistent `{ ok, error: { message, code } }` envelope and do not leak internals.
- **Files changed:** `prisma/schema.prisma`, `prisma.config.ts`, `prisma/seed.ts`, `prisma/migrations/*`, `src/lib/db.ts`, `src/lib/api.ts`, `src/lib/client-api.ts`, `src/lib/validation/index.ts`, `src/lib/pricing.ts`, `src/lib/cart.ts`, `src/lib/delivery.ts`, `src/lib/delivery-rules.ts`, `src/lib/geo.ts`, `src/lib/orders.ts`, `src/lib/order-status.ts`, `src/lib/settings.ts`, `src/lib/audit.ts`, `src/lib/rate-limit.ts`, `src/lib/admin-api.ts`, `src/lib/notifications.ts`, `src/lib/reorder.ts`.
- **Tests executed:** `npm test` → 31 passed across 9 files, including pricing, validation, delivery rules, distance, order transitions, security, reorder mapping and notification dispatch. Live price-tamper check: client sent `unitPrice: 1`, server returned DB price `1120`.
- **Unresolved issues:** Seed prices and the sample zone are explicitly labelled development placeholders and must be replaced by the business. In-process rate limiting is per-instance; a shared store is needed for multi-instance/serverless deployments.
- **Next phase:** Phase 3 — Authentication and Authorization.

## Phase 3 — Authentication and Authorization

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phase 2
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Customer/admin sign-in, role-based access control and protected routes.
- **Tasks:**
  - [x] `bcryptjs` password hashing and `jose` HS256 session JWT in an HttpOnly, SameSite cookie (Secure in production); production requires `AUTH_SECRET`.
  - [x] Registration, login, logout, session helpers and middleware protection for `/admin/*` and `/account/*`.
  - [x] Server-side `requireUser()`/`requireAdmin()` checks on every protected API and page, plus audit logging of privileged mutations.
  - [x] Guest cart merge into the authenticated cart on login.
- **Acceptance criteria:**
  - [x] Customers cannot access `/admin/*` or admin APIs — live check: admin page redirect 307 to login, admin API `403 FORBIDDEN`.
  - [x] Unauthenticated users cannot view account/order history — live check: `/account` redirect 307 to login.
- **Files changed:** `src/lib/auth.ts`, `src/lib/session-token.ts`, `src/lib/audit.ts`, `src/middleware.ts`, `src/app/api/auth/*`, `src/app/(store)/account/*`, `src/components/account/*`.
- **Tests executed:** `npm test` (security suite verifies password hashing, token signing/verification and tamper rejection); live login/register/RBAC smoke checks all passed.
- **Unresolved issues:** No account recovery, email verification or external identity provider is implemented (not required for this release). Audit log is stored in the database but has no admin viewer UI.
- **Next phase:** Phase 4 — Customer-Facing Storefront.

## Phase 4 — Customer-Facing Storefront

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phases 1–3
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Premium responsive homepage, dynamic menu, search/filters and product detail pages.
- **Tasks:**
  - [x] Homepage sections: hero, categories, featured items, story, ordering steps, delivery info, contact and footer; testimonials render only when configured.
  - [x] Menu with DB-driven categories, search, filter, sort, pagination and skeleton/empty/error states.
  - [x] Product detail page with variants, add-ons, ingredients, allergens, dietary/preparation info and promotional pricing.
  - [x] About and contact pages using store settings rather than invented business claims.
  - [x] Fixed a server/client boundary error in the menu sort control by extracting a client `SortSelect` component.
- **Acceptance criteria:**
  - [x] Category and product data comes from the database, not hardcoded arrays.
  - [x] Responsive and accessible markup across mobile/tablet/desktop; all storefront routes render successfully.
- **Files changed:** `src/app/(store)/*`, `src/components/products/*`, `src/components/layout/storefront-shell.tsx`, `src/components/home/*`.
- **Tests executed:** Live HTTP checks: `/` 200, `/menu` 200, `/menu?category=smoothies&sort=price-asc&q=berry` 200, `/products/berry-bloom-smoothie` 200, `/about` 200, `/contact` 200. `npm run build` passed after the sort-control fix.
- **Unresolved issues:** No real business logo, opening hours or contact details were supplied; settings drive these fields and currently contain development-safe defaults.
- **Next phase:** Phase 5 — Shopping Cart and Checkout.

## Phase 5 — Shopping Cart and Checkout

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phases 2, 4
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Persistent guest/customer cart and secure order submission with payments disabled.
- **Tasks:**
  - [x] Cart APIs: add/update/remove, server-side option validation, guest cookie, authenticated cart and merge on login.
  - [x] Cart UI with quantities, options, line totals, issues, subtotal, delivery preview and total.
  - [x] Checkout form with Zod validation, server-side recalculation and a transactional order creation that writes snapshots, status history and a `Payment` row marked `NOT_APPLICABLE`.
  - [x] Confirmation page displaying the unguessable tracking token and payment-on-confirmation messaging; no card fields or gateway.
- **Acceptance criteria:**
  - [x] Manipulated prices have no effect — live check: tampered `unitPrice: 1` ignored, DB price used.
  - [x] Unavailable/invalid products cannot be ordered — live checks: invalid add-on `400 INVALID_SELECTION`, nonexistent product `400 INVALID_SELECTION`.
  - [x] No payment gateway or card fields are present; orders are created `ORDER_PLACED` with `paymentStatus = PENDING`.
- **Files changed:** `src/app/api/cart/*`, `src/app/api/checkout/route.ts`, `src/app/(store)/cart/*`, `src/app/(store)/checkout/*`, `src/app/(store)/orders/confirmation/*`, `src/components/cart/*`, `src/components/checkout/*`, `src/config/payments.ts`.
- **Tests executed:** `npm test` (pricing, validation, security, API route export checks); live cart add/patch/delete and checkout smoke checks passed with correct recalculated totals (`2240` minor units) and a 32-character tracking token.
- **Unresolved issues:** Online payments remain intentionally disabled. Checkout rate limiting is in-process only.
- **Next phase:** Phase 6 — Delivery and Customer Location.

## Phase 6 — Delivery and Customer Location

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phases 2, 5
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Manual addresses, optional geolocation and admin-configurable delivery rules.
- **Tasks:**
  - [x] Manual address form (region, city, area, street, house number, landmark, recipient, instructions).
  - [x] Optional "Use My Current Location" button with permission/denial handling and coordinate storage; never auto-requested.
  - [x] Server-only reverse-geocoding proxy with a clear `503 GEOCODING_UNAVAILABLE` response when no key is configured, plus rate limiting.
  - [x] Admin-configurable zones including match keywords and optional maximum distance, per-km fee and included distance; checkout preview uses the same rules as the server.
- **Acceptance criteria:**
  - [x] Manual fallback always works; live check: checkout without a zone succeeded with `requiresConfirmation: true`.
  - [x] Delivery charges come only from admin configuration — live check: zone rule PATCH persisted and was restored afterwards; no hardcoded fee is applied.
  - [x] Geocoding without `MAPS_API_KEY` returns a graceful error rather than breaking checkout.
- **Files changed:** `src/lib/delivery.ts`, `src/lib/delivery-rules.ts`, `src/lib/geo.ts`, `src/app/api/location/geocode/route.ts`, `src/app/api/admin/delivery-zones/*`, `src/components/admin/delivery-manager.tsx`, `src/components/checkout/checkout-form.tsx`, `src/app/(store)/checkout/page.tsx`, `src/lib/validation/index.ts`.
- **Tests executed:** `npm test` (delivery zone/distance and rule-merge suites); live geocode request without key returned 503; zone rule PATCH persisted `maxDistanceKm/feePerKm/baseDistanceKm` and was restored.
- **Unresolved issues:** Real delivery zones, fees, thresholds and store coordinates must be supplied by the business. Map provider key is optional; without it, coordinates are kept and the customer confirms the address manually.
- **Next phase:** Phase 7 — Administration Dashboard.

## Phase 7 — Administration Dashboard

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phases 3, 5, 6
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Secure admin dashboard for catalogue, orders, customers, delivery and settings.
- **Tasks:**
  - [x] Metrics dashboard (orders, status counts, payment-aware sales definition, popular/low-stock products, recent orders).
  - [x] Product, category, variant and add-on CRUD; image URL management; availability/feature toggles; archive instead of destructive product deletion.
  - [x] Order list/detail with filters, status transitions, cancellation reasons, notes, payment status and full status history.
  - [x] Customer active-status management, delivery zone CRUD, store settings and a live view of this roadmap.
  - [x] Confirmation dialogs for destructive actions, audit logging for privileged mutations and consistent loading/empty/error states.
  - [x] Fixed settings API to return defaulted settings so an unseeded installation does not hang on "Loading settings…".
- **Acceptance criteria:**
  - [x] All admin operations are server-authorised and audited; live admin login/dashboard/API checks returned 200 and customer admin access returned 403.
  - [x] Unpaid orders are never counted as completed revenue (sales metrics exclude `paymentStatus !== PAID`).
  - [x] Invalid order transitions are rejected — live check: preparing → confirmed returned `409 CONFLICT`.
- **Files changed:** `src/app/admin/*`, `src/components/admin/*`, `src/app/api/admin/*`, `src/lib/admin-api.ts`, `src/config/payments.ts`.
- **Tests executed:** Live admin login 200, dashboard 200, settings/zones/phases APIs 200; status transitions ORDER_PLACED → CONFIRMED → PREPARING recorded in `OrderStatusHistory`; backwards transition rejected.
- **Unresolved issues:** Audit records are stored in `AuditLog` but have no admin UI. `StoreSettings.paymentEnabled` exists as a future integration flag but is intentionally not wired to any provider while payments are disabled.
- **Next phase:** Phase 8 — Order Tracking and Notifications.

## Phase 8 — Order Tracking and Notifications

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phases 5, 7
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Customer-facing status stepper, history, reorder and notification scaffolding.
- **Tasks:**
  - [x] Visual order stepper with completed/current/upcoming states and a distinct cancelled state.
  - [x] Authenticated order history/detail and secure guest tracking by unguessable token, also stored in an HttpOnly capability cookie.
  - [x] Reorder: resolve historical name-based snapshots to current variant/add-on IDs, skip unavailable items, and revalidate options server-side.
  - [x] Provider-neutral notification dispatch interface called on order creation and status changes; safe no-op when no provider is registered.
- **Acceptance criteria:**
  - [x] Customers see accurate status progression and cannot access another customer's orders — access is scoped by `userId` or tracking token.
  - [x] Reorder restores selected options — live check: a Large smoothie with "Extra fruit" was restored with the correct variant ID and add-on ID and repriced to `1120`.
- **Files changed:** `src/lib/reorder.ts`, `src/lib/notifications.ts`, `src/lib/orders.ts`, `src/app/api/orders/reorder/route.ts`, `src/app/api/admin/orders/[id]/route.ts`, `src/app/(store)/orders/track/*`, `src/app/(store)/account/orders/*`, `src/components/ui/display.tsx`.
- **Tests executed:** `npm test` (reorder mapping and notification dispatch suites); live guest tracking and confirmation pages returned 200; live authenticated reorder succeeded.
- **Unresolved issues:** No email/SMS/webhook provider is registered; customers do not receive proactive notifications in this release.
- **Next phase:** Phase 9 — Testing, Security and Optimization.

## Phase 9 — Testing, Security and Optimization

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phases 4–8
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Automated and manual verification of workflows, security and performance.
- **Tasks:**
  - [x] Vitest suites for pricing, Zod validation, delivery/distance rules, order transitions, security, reorder, notifications and API route exports.
  - [x] API/integration checks for guest and authenticated cart, checkout, tracking, reorder, admin CRUD, zone config and order status updates against the live server/database.
  - [x] Security checks: RBAC, price tampering, invalid selections, guest token privacy, payment-disabled behaviour, malformed tracking cookie handling.
  - [x] Optimization/robustness pass: shared client-safe distance helper, server/client boundary fix, guarded cookie parsing, rate limiting on geocoding, consistent error envelopes.
  - [x] Final `npm run typecheck` and `npm run build` verification.
- **Acceptance criteria:**
  - [x] All documented tests pass: **9 files / 31 tests passed**.
  - [x] No critical known security issue remains; build and typecheck are clean.
- **Files changed:** `vitest.config.ts`, `tests/*.test.ts`, plus the targeted fixes listed in Phases 6–8.
- **Tests executed:** `npm test` → 31/31 passed; `npm run typecheck` → clean; `npm run build` → clean; live HTTP/database smoke checks described per phase.
- **Unresolved issues:** Real-device/browser responsive QA and load testing were not possible in this environment. In-process rate limiting needs a shared backend for multi-instance deployments.
- **Next phase:** Phase 10 — Production Readiness.

## Phase 10 — Production Readiness

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phase 9
- **Started:** 2026-11-28
- **Completed:** 2026-11-28
- **Description:** Environment configuration, deployment docs, migrations, backups and final verification.
- **Tasks:**
  - [x] `.env.example` with all runtime and seed variables; README covering setup, architecture, routes, admin workflow, tests, deployment, backup/restore and known limitations.
  - [x] Prisma migrations and development seed committed to the project; `npm run build` regenerates the client before compiling.
  - [x] Production build verification and final documentation accuracy pass (payment status wording, notification interface, delivery distance rules).
  - [x] Removed the broken `next lint` script because no ESLint configuration was installed; typecheck is the static analysis gate.
- **Acceptance criteria:**
  - [x] `npm run build` succeeds with production configuration.
  - [x] Documentation is complete and accurate; no invented business prices, fees, testimonials or credentials are presented as real.
- **Files changed:** `README.md`, `.env.example`, `package.json`, `prisma/migrations/*`, `ROADMAP.md`, `IMPLEMENTATION_STATUS.md`.
- **Tests executed:** `npm run build` passed; `npm run typecheck` passed; `npm test` passed; live smoke test against PostgreSQL completed.
- **Unresolved issues:** Business-supplied configuration and production secrets must be provided before launch. No git repository exists yet, so all changes are currently uncommitted.
- **Next phase:** Production handoff — business configuration, deployment and post-launch monitoring (outside the implementation phases).

## Post-implementation — Professional Loading Experience System

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phases 1, 4, 5, 7 and 10
- **Started:** 2026-12-02
- **Completed:** 2026-12-02
- **Description:** A cohesive, accessible loading system covering route transitions, page skeletons, controls, images and recoverable failures without changing business logic.
- **Tasks:**
  - [x] Centralized typed loading primitives and page-specific skeleton composites under `src/components/loading/`.
  - [x] Route-level `loading.tsx` files for every storefront, account and admin route, including dynamic product, order and account-detail routes.
  - [x] Streaming with Suspense on the homepage product sections and menu results, using skeletons that match the rendered grid at each breakpoint.
  - [x] Top navigation progress bar for link, history and programmatic navigation, plus reduced-motion-safe page entry transitions.
  - [x] Button and per-row busy states, inline refresh indicators, and accessible live announcements for loading regions.
  - [x] Image placeholders for storefront product cards, galleries, category tiles, cart thumbnails and editorial imagery.
  - [x] Explicit loading, empty and error states across admin managers, with retry actions and timeout/cancellation-aware API requests.
  - [x] `prefers-reduced-motion` handling for skeletons, progress, spinners, media fades and page transitions.
  - [x] Documentation and verification updates in `ROADMAP.md` and `IMPLEMENTATION_STATUS.md`.
- **Acceptance criteria:**
  - [x] Navigation, hard refresh and slow-network states show skeleton or progress feedback without artificial delays.
  - [x] Failures never leave skeletons stuck; users can retry or see a clear error message.
  - [x] Loading UI is responsive from 320 px through large desktop widths and respects reduced-motion preferences.
  - [x] Typecheck, automated tests and production build pass.
- **Files changed:** `src/app/globals.css`, `src/app/layout.tsx`, all `src/app/(store)/**/loading.tsx`, `src/app/(store)/template.tsx`, `src/app/admin/**/loading.tsx`, `src/app/admin/template.tsx`, storefront pages, admin managers, storefront client components, `src/components/loading/**`, `src/components/ui/button.tsx` and `src/lib/client-api.ts`.
- **Tests executed:** `npx tsc --noEmit` → clean; `npx vitest run` → 70/70 passing; `npx next build` → passed. Headless-browser checks covered 320, 375, 430, 768, 1024, 1280, 1440 and 1920 px widths, slow network, failed requests with retry, client navigation progress and reduced motion.
- **Unresolved issues:** Automated browser-level visual regression coverage is not configured; manual responsive verification remains the gate.

## Post-implementation — AI Customer Support Chatbot

- **Status:** Completed
- **Completion:** 100%
- **Dependencies:** Phases 1, 4, 5, 7, 8 and 10
- **Started:** 2026-12-02
- **Completed:** 2026-12-02
- **Description:** A branded, strictly scoped virtual assistant integrated into the existing storefront and admin dashboard without new database tables or disruptive migrations.
- **Tasks:**
  - [x] Added a server-side OpenAI-compatible provider abstraction (`src/lib/chatbot/provider.ts`) configured with `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL` and optional `AI_BASE_URL`; provider keys never reach the browser.
  - [x] Added layered scope enforcement: strict system prompt, deterministic topic/intent classifier, prompt-injection detection across conversation history, and a response gate that rejects unsupported payment, allergen, identity and prompt-leak claims. Admin-authored FAQ copy passes through the same gate before display.
  - [x] Added allowlisted, Zod-validated business tools for live catalogue search, product details/availability, categories, delivery configuration, store contact information, ordering guidance and authorised order lookup.
  - [x] Enforced order privacy: guests need the secure tracking reference; signed-in customers can only view their own account orders; internal tracking tokens and other customers' data are never exposed.
  - [x] Added deterministic FAQ fallback using the same live database tools when no provider is configured or the provider fails, with an explicit FAQ-mode indicator rather than pretending AI is active.
  - [x] Added a lazy-loaded, responsive chat widget with branded header, online/FAQ status, welcome message, suggested questions, typing indicator, retryable errors, feedback controls, new conversation, auto-growing input, Enter/Shift+Enter and session-only history. The launcher is hidden on checkout and confirmation pages, duplicate sends are blocked synchronously, and the header switches to FAQ assistance if a configured provider fails.
  - [x] Added `/api/chatbot` and `/api/chatbot/feedback` with Zod request validation, payload limits and rate limiting; added `/api/admin/chatbot` with admin-only configuration read/write, provider status and feedback statistics.
  - [x] Persisted assistant configuration and anonymised feedback in the existing `StoreSettings.generalContent` JSON, avoiding a risky schema migration.
  - [x] Added the `/admin/chatbot` management page and navigation entry with enablement, welcome/unavailable copy, suggested questions, approved FAQs, operating mode, helpful-rate statistics and recent feedback.
  - [x] Added automated tests for scope restriction, unrelated-topic refusal, prompt injection, response sanitisation/validation, tool allowlisting and argument validation, order ownership, rate limiting, configuration bounds, provider detection and deterministic business-data fallback.
- **Acceptance criteria:**
  - [x] The assistant answers only La Douceur questions and redirects unrelated topics without partial answers.
  - [x] Prices, availability, delivery fees, hours, contact details, ingredients, allergens and order statuses come from the database, never hardcoded prompts.
  - [x] Online payments remain unavailable; unsupported payment claims are rejected by the response gate and fallback copy.
  - [x] No API key is exposed to the browser and all AI calls happen server-side.
  - [x] The widget is lazy-loaded and does not delay storefront rendering.
  - [x] Provider failure degrades to deterministic FAQ mode with an honest status label.
  - [x] Admin configuration, statistics and feedback review are available in the existing admin shell.
  - [x] Existing tests, typecheck and production build pass.
- **Files changed:** `src/lib/chatbot/*`, `src/app/api/chatbot/**`, `src/app/api/admin/chatbot/route.ts`, `src/app/admin/chatbot/*`, `src/components/chatbot/*`, `src/components/admin/chatbot-manager.tsx`, `src/components/layout/admin-shell.tsx`, `src/app/(store)/layout.tsx`, `src/lib/validation/index.ts`, `tests/chatbot.test.ts`, `tests/api-routes.test.ts`, `.env.example`, `README.md`, `ROADMAP.md`, `IMPLEMENTATION_STATUS.md`.
- **Tests executed:** `npm test` → 70/70 passing across 14 files; `npm run typecheck` → clean; `npm run build` → passed (25 pages/routes). Live production-server smoke checks against PostgreSQL confirmed FAQ-mode menu prices, payment-disabled copy, unrelated-topic and prompt-injection refusals, delivery-confirmation wording and guest order-tracking protection. No AI provider key was available, so provider-mode tests validate configuration detection and response gating without making external calls.
- **Unresolved issues:** An AI provider key must be supplied in the deployment environment to enable generative mode. Conversations are not persisted server-side by design. Chatbot rate limiting is in-process and feedback is capped inside the settings JSON; a shared limiter and dedicated analytics store may be considered for high-volume deployments.
- **Next phase:** Production handoff — configure the AI provider (optional), replace business sample data and deploy with production secrets.

