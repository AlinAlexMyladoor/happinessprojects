# Happiness Projects — travel, fleet & event platform

Customer website + secure staff admin for **Happiness Projects, Events & Tour Planners (Thrissur, Kerala)**.
Next.js 15 (App Router) · TypeScript · Tailwind · MongoDB · Prisma 6.19. No online payment gateway — by design.

## Run locally

Use Node.js 22 and a MongoDB 7.0+ replica set, such as MongoDB Atlas. To start a local single-node replica set with Docker:

```bash
docker run -d --name happiness-mongodb -p 127.0.0.1:27017:27017 \
  -v happiness-mongodb:/data/db mongo:8 --replSet rs0 --bind_ip_all
docker exec happiness-mongodb mongosh --quiet --eval \
  'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'
docker exec happiness-mongodb mongosh --quiet --eval 'db.hello().isWritablePrimary'
```

Wait for the last command to return `true`. Then run:

```bash
cp .env.example .env
npm ci
npm run db:push
npm run db:seed
ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" ADMIN_PASSWORD='12+ chars, Aa1' npm run admin:create
npm run dev
```

Run `npm run db:push` on existing installations to apply the single-owner index. Resolve any duplicate OWNER accounts before applying it. The creation command only provisions the first owner. Enable two-factor authentication in My account, then use Staff to add team members. Only the owner can open Reports, Finance, Staff and Activity.

The public site is at `/`, staff sign-in at `/admin`, and the driver portal at `/admin/driver`. Set `DATABASE_URL` in `.env` to use Atlas, and include the database name in the URI. With no database URL, the public site can serve the demo content in read-only preview mode.

For an existing PostgreSQL installation, follow the [data import procedure](docs/OPERATIONS.md#importing-an-existing-postgresql-installation) before seeding.

## What's in it
**Customer site** — Home, Fleet, Services, and Contact share the same navigation. The Contact page includes direct contact options, directions, and an enquiry form. Staff sign in directly at `/admin`. The homepage includes the Golden Journey and trip estimator. Customers can explore vehicle and service options and send enquiries from those pages.

**Admin (`/admin`)** — roles: Owner, Manager, Booking Staff, Fleet Manager, Event Manager, Driver (code-defined matrix in `src/lib/permissions.ts`, enforced on every page *and* every server action).
Dashboard · enquiry inbox (search/filter/notes/status/trash) · booking state machine with history · vehicle + driver assignment with **transactional overlap protection** · fleet calendar (month / week / day / agenda) · packages & events editors with **photo upload** (publish/draft; website updates immediately) · customers · drivers (licence-expiry warnings, **document uploads** kept private) · follow-up tasks · **message templates** (one-click WhatsApp links, sent by a person) · finance (manual payments with receipts, expenses, margin, CSV export) · **reports** (vehicle utilisation, per-booking profitability) · PDFs (quotation, invoice, receipt, duty slip) · recycle bin · global search (permission-aware) · audit log · account (TOTP 2FA with encrypted secrets, password change) · installable PWA (no sensitive caching).
**Driver (`/admin/driver`)** — mobile view: only the driver's own trips; start/complete; own duty slip; change own password.

## Verification

`npm run typecheck` checks TypeScript and `npm run build` builds the production app. To run the integration tests, initialize and seed a **dedicated test database**. The tests clear application collections in the database named by `DATABASE_URL_TEST`.

```bash
export DATABASE_URL='mongodb://127.0.0.1:27017/happiness_test?replicaSet=rs0&directConnection=true'
npm run db:push
npm run db:seed
DATABASE_URL_TEST="$DATABASE_URL" npm test
```

## NOT verified / not active — read before launch
- Configure `RESEND_API_KEY`, `EMAIL_FROM` and `ADMIN_NOTIFY_EMAIL` to deliver enquiry email. Booking page requests appear under Admin → Enquiries and trigger an admin email attempt after the response. The outbox scheduler handles pending jobs and retries. WhatsApp opens editable drafts through wa.me.
- **Google Maps** embed and **Unsplash photos** could not be loaded in the build sandbox (network allow-list); designed fallbacks show. Photos are temporary licensed Unsplash URLs with credits — replace with your own.
- Never tested on Vercel/AWS, with real traffic, or on real phones/Safari. No load or penetration test has been done.
- Demo content: prices, packages, pricing rules and testimonials are **labelled demo**; review the street address and GST details before launch. Replace before launch.
- Not built: real Google Maps distance in the estimator (needs your API key + billing; the estimator uses configured distances), image editing/cropping, bulk import/export beyond finance CSV.
- Known trade-offs: custom session auth (not Auth.js); roles are code-defined; in-memory rate limiter (use a shared store such as Redis/Upstash on multiple instances); uploads live in MongoDB (fine for a few hundred small photos; move to S3/R2 if you grow); **set `MFA_ENCRYPTION_KEY`** (production refuses to store a new 2FA secret without it; secrets created earlier without a key stay readable but unencrypted until re-enrolled).

## Docs
`docs/GO-LIVE.md` (checklist, Vercel/AWS) · `docs/OPERATIONS.md` (backups, restore, runbook) · `docs/SECURITY.md` (model, roles, limits) · `docs/API.md`.
