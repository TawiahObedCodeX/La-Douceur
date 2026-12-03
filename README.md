# La Douceur

A responsive, database-driven food and beverage storefront with cart, checkout, delivery configuration, order tracking and a secure administration dashboard.

## Important release constraints

- **Online payments are disabled.** `PAYMENT_ENABLED=false`, no gateway SDK is installed and no card fields are rendered. Orders are created with status `ORDER_PLACED` and `paymentStatus = PENDING`; payment is arranged after confirmation and recorded manually by an administrator.
- **Seed prices and delivery settings are development samples only.** Replace all catalogue prices, delivery zones, opening hours and contact details in admin before launch.
- **No testimonials or business claims are fabricated.** The homepage only renders testimonials that an administrator explicitly adds.
- **Geolocation is optional.** Manual address entry always works; the browser location button is never triggered automatically and stores coordinates when the customer grants permission.
- **The virtual assistant is scoped to La Douceur.** It only handles menu, products, ordering, delivery, order tracking, payments and contact questions. It uses live database data and redirects unrelated topics. With no AI provider configured it runs in deterministic FAQ mode; it never claims the AI is available when it is not.

## Requirements

- Node.js 20 or newer (verified with Node 26)
- npm 11 or compatible
- PostgreSQL 16 (local Docker container used for development)
- Docker for the local database workflow below

## Quick start (local development)

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create the local PostgreSQL database:

   ```bash
   docker run -d \
     --name la-douceur-db \
     -e POSTGRES_USER=la_douceur \
     -e POSTGRES_PASSWORD=la_douceur_dev_local \
     -e POSTGRES_DB=la_douceur \
     -p 5434:5432 \
     -v la-douceur-data:/var/lib/postgresql/data \
     postgres:16
   ```

3. Copy the environment template and set a real local signing secret:

   ```bash
   cp .env.example .env
   ```

   The example already targets the container above on port `5434`. Change `AUTH_SECRET` to a long random value before using the app outside local development.

4. Apply migrations and seed development data:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

### Development logins created by the seed

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@ladouceur.local` | `LocalDevAdmin123!` |
| Customer | `customer@ladouceur.local` | `LocalDevCustomer123!` |

These accounts are for local development only. Override the admin credentials with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` when seeding a shared environment, and remove them before public launch.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma. |
| `AUTH_SECRET` | Yes in production | Secret used to sign the HttpOnly session JWT. Use a long random value. |
| `NEXT_PUBLIC_APP_URL` | Recommended | Public origin used for absolute links. |
| `PAYMENT_ENABLED` | No | Must remain `false` for this release. No provider integration exists. |
| `MAPS_API_KEY` | No | Server-only geocoding key. Without it, coordinates are kept and the customer confirms the address manually. |
| `IMAGE_STORAGE_PROVIDER` | No | Reserved for future remote image storage; admin uploads are stored locally under `storage/products`. |
| `IMAGE_STORAGE_API_KEY` | No | Reserved for future remote image storage; never expose to the browser. |
| `AI_PROVIDER` | No | `openai`, `openrouter`, `groq`, `mistral`, `together`, `deepseek`, or `custom` with `AI_BASE_URL`. Leave unset for deterministic FAQ mode. |
| `AI_API_KEY` | No | Server-only provider key. Never expose it to the browser. Without a key the assistant uses database-backed FAQ responses. |
| `AI_MODEL` | No | Provider model identifier, for example `gpt-4o-mini`. Required when an AI provider is configured. |
| `AI_BASE_URL` | No | Optional OpenAI-compatible base URL. Required for `custom`; defaults to the selected provider's API endpoint otherwise. |
| `CHATBOT_ENABLED` | No | Server-side master switch. Set to `false` to disable the assistant even if it is enabled in admin. |
| `CHATBOT_RATE_LIMIT` | No | Maximum chat messages per client per minute (default `20`). |
| `CHATBOT_MAX_MESSAGES` | No | Conversation history sent to the provider, clamped between 4 and 40 (default `20`). |
| `SEED_ADMIN_EMAIL` | No | Optional admin email override during seeding. |
| `SEED_ADMIN_PASSWORD` | No | Optional admin password override during seeding. |

Seed-only variables are read from the shell when `npm run db:seed` runs; they are intentionally optional and are not required by the running app.

## npm scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Generate Prisma Client and create a production build. |
| `npm start` | Serve the production build. |
| `npm run typecheck` | Run TypeScript validation without emitting files. |
| `npm test` | Run the Vitest suite. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run db:generate` | Regenerate Prisma Client after a schema change. |
| `npm run db:migrate` | Create and apply a development migration. |
| `npm run db:deploy` | Apply migrations in production (no prompts). |
| `npm run db:seed` | Seed development sample data. |
| `npm run db:studio` | Open Prisma Studio. |

## Architecture

- **Framework:** Next.js 15 App Router, React 19, TypeScript.
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss";`) with centralized ash/grey tokens, a restrained citrus accent and custom `3xl`/`4xl` breakpoints for large monitors and TVs defined in `@theme` inside `src/app/globals.css`; no JavaScript Tailwind config is required.
- **Database:** PostgreSQL with Prisma migrations. All money is stored as integer minor units.
- **Validation:** Zod schemas shared by API routes and forms.
- **Authentication:** `bcryptjs` password hashes plus a signed `jose` JWT in an HttpOnly, SameSite cookie. Middleware protects `/admin/*` and `/account/*`; APIs re-check roles server-side.
- **Pricing:** The cart and checkout recalculate every line from database prices, variants and add-ons. Client-supplied prices are never trusted.
- **Orders:** Created transactionally with item snapshots, status history and an unguessable guest tracking token.
- **Audit:** Privileged admin actions write to `AuditLog`.
- **Images:** Admin product uploads are validated, stored under `storage/products` and served through `/api/uploads/[name]`; bundled brand assets remain under `public/images`.
- **Virtual assistant:** A server-side, OpenAI-compatible provider adapter with a strict scope guard, Zod tool validation, live database tools and deterministic FAQ fallback. The browser never receives provider keys; the widget is lazy-loaded and conversation history stays in browser session storage. Assistant settings and anonymised feedback are stored in the existing `StoreSettings.generalContent` JSON.

### Main areas

| Path | Purpose |
| --- | --- |
| `/` | Storefront homepage. |
| `/menu`, `/products/[slug]` | Database-driven menu, search/filter/sort and product detail. |
| `/cart`, `/checkout` | Cart management and order submission. |
| `/orders/confirmation`, `/orders/track` | Confirmation and secure guest tracking. |
| `/account`, `/account/orders/[id]` | Authenticated customer history and order detail. |
| `/admin/dashboard` | Metrics and catalogue health. |
| `/admin/products`, `/admin/products/addons`, `/admin/categories` | Catalogue management. |
| `/admin/orders`, `/admin/customers` | Order processing and customer status. |
| `/admin/delivery`, `/admin/settings` | Delivery zones and store configuration. |
| `/admin/chatbot` | Virtual assistant wording, FAQs, operating mode and feedback review. |
| `/api/chatbot`, `/api/chatbot/feedback` | Scoped chat endpoint and anonymised feedback collection. |
| `/admin/phases` | Database mirror of the project roadmap. |

## Administration workflow

1. Sign in with an admin account and open `/admin/dashboard`.
2. Configure **Store Settings** with the real business details, location, hours and links. Prices are displayed in Ghana cedis (`GHS` / `GH₵`); the currency is fixed for this release. The address field labels shown at checkout are edited in the same screen.
3. Replace sample catalogue prices and availability in **Products** and **Add-ons**. Use the product image picker to upload JPG, PNG, WebP or GIF files up to 5 MB; an existing image path or URL can also be entered.
4. Create active **Delivery Zones** with real fees, minimums, match words and optional distance rules. If no zone matches an address, checkout states that delivery requires confirmation. Preview totals use the same rules as the server, including distance charges when store coordinates are configured.
5. Process orders from **Orders**: update status, add internal notes and record payment status only after payment has actually been arranged.
6. Review the **Virtual Assistant** page to enable the widget, edit welcome/unavailable messages, manage suggested questions and approved FAQs, and review anonymised feedback. If no AI provider key is configured, the assistant uses the deterministic FAQ responder and the admin page reports FAQ mode.
7. Project Phase records remain available through the admin API; the navigation link is intentionally hidden.

## Testing and verification

```bash
npm run typecheck
npm test
npm run build
```

The automated suite covers pure pricing, validation, delivery and status-transition logic, plus chatbot scope restriction, prompt-injection handling, response sanitisation, tool validation, rate limiting and deterministic business-data fallback. Manual verification should also cover registration/login, RBAC, cart option validation, price tampering, unavailable products, checkout with and without a matching delivery zone, guest tracking, reorder, admin status changes, chatbot provider/fallback modes and responsive layouts.

See `ROADMAP.md` and `IMPLEMENTATION_STATUS.md` for phase acceptance criteria and the current verification log.

## Production deployment

1. Provision PostgreSQL and set `DATABASE_URL`.
2. Set a strong `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, and keep `PAYMENT_ENABLED=false`.
3. Install dependencies, run `npm run db:deploy`, then `npm run build` and `npm start` (or deploy the build to a Next.js-compatible host).
4. Enforce HTTPS so the HttpOnly session cookie is transmitted securely.
5. Replace all development users and sample catalogue/delivery data.
6. Back up the database on a schedule and test restores before launch.

Example backup and restore against the local container:

```bash
docker exec la-douceur-db pg_dump -U la_douceur la_douceur > la-douceur-backup.sql
docker exec -i la-douceur-db psql -U la_douceur -d la_douceur < la-douceur-backup.sql
```

For hosted PostgreSQL, use the provider's equivalent `pg_dump`/restore tooling and keep credentials out of source control.

## Known limitations

- The image generation tool was unavailable during development; local food photography is used as clearly illustrative sample content. Replace it with licensed brand assets before launch.
- No email/SMS notification provider is configured. A provider-neutral dispatch interface exists and is called on order creation/status changes, but it has no registered providers yet; order status remains visible in the storefront and admin.
- Map-based address suggestions require an optional server-side `MAPS_API_KEY`; manual entry remains the guaranteed path.
- No online payment provider is integrated by design for this release.
- The virtual assistant runs in deterministic FAQ mode when `AI_PROVIDER`, `AI_API_KEY` and `AI_MODEL` are not configured. FAQ mode uses the same live product, delivery, order and store tools but has simpler language matching than a generative model.
- Chat conversations are kept only in browser session storage; the server does not persist full transcripts. Admin feedback is anonymised and limited to the latest 300 entries inside store settings.
- Chatbot and geocoding rate limits are in-process; use a shared limiter for multi-instance deployments.
