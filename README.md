# Baseware

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE.md)
[![Sponsor Baseware](https://img.shields.io/badge/Sponsor-Baseware-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/ClaudioBzrr)

**Open-source, production-ready SaaS starter** — Express + React (Vite) + PostgreSQL, with everything paid boilerplates ship — and nothing they omit for B2B. Free under MIT.

> 🇧🇷 Fala português? Leia [README.pt-BR.md](./README.pt-BR.md).
> 🤖 Building with an AI agent? Read [AGENTS.md](./AGENTS.md) first — it is the exclusive build manual.

## Why Baseware

| What paid kits do | Baseware (MIT) |
|---|---|
| Auth (email + OAuth) | ✅ Email/password + Google/GitHub OAuth (state + PKCE, verified-email linking) |
| Organizations / teams / invites / RBAC | ✅ First-class multi-tenancy, per-org billing |
| Stripe subscriptions + portal + webhooks | ✅ Checkout, portal, hardened webhooks (fail-closed verify, idempotency, dunning) |
| Landing + pricing + FAQ + blog | ✅ Landing, pricing table, FAQ, file-based blog, OG/SEO meta |
| Admin panel, audit logs, API keys | ✅ All three included |
| Transactional email | ✅ Resend adapter (HTTP API, no SMTP CVEs) |
| Docker + CI/CD | ✅ 3-file Compose, multi-stage Dockerfiles, Traefik TLS, GH Actions |
| Tests + docs + AI rules | ✅ Jest unit tests, bilingual docs, AGENTS.md |

**License:** MIT — free for commercial use, modification, distribution and resale. No per-project tiers, no seat limits, no license keys. Paid kits charge $199–$349; Baseware is free.

## Project specifications

> **Template section.** Baseware is a starter, so it has no product-specific
> requirements: the inherited capabilities are listed in
> [Why Baseware](#why-baseware). When you derive a project from this template,
> replace the placeholders below and keep this section as the single source of
> truth for scope. Product architecture: [`architecture.md`](./architecture.md).

### Product overview

- **Problem:** `<the problem this product solves>`
- **Target users:** `<personas and segments>`
- **Value proposition:** `<why this product, why now>`
- **Non-goals:** `<what the product deliberately does not do>`

### Functional requirements

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-1 | `<...>` | Must | Planned |
| FR-2 | `<...>` | Should | Planned |

### Non-functional requirements

| ID | Area | Requirement |
|---|---|---|
| NFR-1 | Security | Cookie-only auth, bcrypt-12, rate limits, no secrets in logs (inherited) |
| NFR-2 | Performance | `<p95 latency / throughput targets>` |
| NFR-3 | Availability | `<SLO / RTO / RPO>` |
| NFR-4 | Compliance | `<LGPD / GDPR / SOC 2>` |
| NFR-5 | i18n | `<supported locales>` |

### Constraints and assumptions

- `<budget, deadline, team, integrations, regulatory constraints>`

### Success metrics

- `<metric, target, measurement window>`

## Stack

- **server**: Express 5, TypeScript strict, Prisma 7 (driver adapter), PostgreSQL 16, Zod 4, Winston + Morgan, Helmet, express-rate-limit, Stripe, Resend, node-cron.
- **packages/security**: framework-free TOTP/backup codes, PKCE/OAuth helpers, type-tagged JWT factory, hashing and RBAC page policy.
- **web**: React 19, Vite 8, React Router 7, CSS Modules + CSS variables (dark/light), EN + PT-BR i18n.
- **infra**: Node 24, Docker Compose (base/override/prod), Nginx SPA + `/api` proxy, Traefik TLS, GH Actions push-to-deploy.

## Quickstart (Docker — the only supported path)

```sh
cp .env.example .env   # then set JWT_SECRET (>=32 chars) + DB_PASSWORD
docker compose up --build
# web → http://localhost:5173 · api → http://localhost:3000/health
docker compose exec server npx prisma migrate dev
docker compose exec server npm run db:seed   # admin@example.com / Change-me-123!
```

Production:

```sh
docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file .env up -d --build
```

## Architecture (5-layer chain)

```
Route → Controller → Service → Repository (interface) → Implementation
```

- Routes own paths + middleware stacking only. Controllers parse → call → respond (no logic, no logging). Services own validation (Zod), business logic, logging. Repositories own data access behind interfaces. DI is manual in `server/src/repositories/index.ts` and `server/src/adapters/index.ts`. `@/` maps to `src/` on both sides. All filenames lowercase kebab-case. Commits in English, Conventional Commits.

Full reference: [`docs/en/`](./docs/en/getting-started.md) and [`docs/pt-BR/`](./docs/pt-BR/inicio-rapido.md). Product-level decisions: [`architecture.md`](./architecture.md).

## Maintenance model (fork-first)

Baseware is fork-first by design: the repository is the unit of upgrade, because
`User`, `Organization`, `Membership` and `Subscription` are exactly the models you
customize. Prisma has no model inheritance, so a package that owns the schema
would become a framework; a package that does not own it cannot ship migrations.

The schema-free primitives are extracted into [`@baseware/security`](./packages/security/README.md):
TOTP/backup codes, PKCE/OAuth helpers, type-tagged JWT factory, hashing and RBAC
page policy. The app binds configuration in `server/src/lib/*`; the package never
imports Prisma, Express, React or `process.env`.

- Upgrade guide: [`UPGRADING.md`](./UPGRADING.md)
- Security policy: [`SECURITY.md`](./SECURITY.md)
- Changelog: [`CHANGELOG.md`](./CHANGELOG.md)
- Release/support model: [`docs/en/releases.md`](./docs/en/releases.md)

## Auth security (enforced)

- 15-min access + rotating 7-day refresh in `HttpOnly + Secure + SameSite` cookies; tokens are type-tagged (`access`/`refresh`), so a refresh token can never be replayed as an access token. Never `localStorage`.
- Generic `Invalid credentials.` (no enumeration), dummy-hash compare, `active` + lockout (`failedLoginAttempts`/`lockedUntil` — password and MFA failures), bcrypt cost 12.
- Rate-limited `/login` (10/15min) and `/reset/*` (3/h), Redis-backed when `REDIS_URL` is set (multi-replica), in-memory otherwise.
- TOTP MFA (`/auth/mfa/*`, backup codes SHA-256), sessions list/revoke, `mustChangePassword` seed enforcement.
- Email verification enforced for checkout/invites/api-keys/uploads (`REQUIRE_VERIFIED_EMAIL`). Password reset tokens SHA-256 hashed, single-use, 1h expiry.
- Helmet + CORS allowlist + TLS-only public traffic in prod; the API is never published on the host (no plain-HTTP entrypoint — Traefik `:443` → nginx `/api` → internal `server:3000`). Secrets never logged; OAuth codes are redacted from HTTP logs.

## Billing model

- `Organization` owns the Stripe customer + `Subscription` (plan, status, seats, period end, trial).
- New orgs get a 14-day Starter trial (`TRIAL_DAYS`). `POST /billing/checkout` → Stripe Checkout; `POST /billing/portal` → Customer Portal; `GET /billing/invoices` → last 12 invoices; `POST /billing/webhook` (verified + idempotent) → status sync + dunning + audit log.
- Plan gates return 402: `api-keys`/`uploads` need Starter+, `audit` needs Pro. Metered usage via `POST /usage/events`.
- `GET /auth/oauth/:provider` → Google/GitHub login (auto-links verified emails, provisions a workspace on signup).
- Graceful mock mode when `STRIPE_SECRET_KEY` is empty (local dev without Stripe).
- Plans centralized in `server/src/adapters/stripe/stripe-billing-adapter.ts` (`PLANS`) and mirrored in `web/src/components/pricing-table/`.

## Project structure

```
packages/security/                 # schema-free security primitives (workspace package)
server/src/{routes,controllers,services,repositories,adapters,types,common,constants,lib}
web/src/{pages,dashboard,components,contexts,routes,services,styles,types}
docs/{en,pt-BR}/ · AGENTS.md · architecture.md · docker-compose*.yml · .github/workflows/ci.yml
```

## Scripts

| Command | What |
|---|---|
| `docker compose up` | Dev (hot reload both apps) |
| `npm run build:packages` | Build `@baseware/security` |
| `npm --workspace @baseware/security test` | Package unit tests |
| `npm --workspace server test` | Server Jest unit tests |
| `npm --workspace server run db:seed` | Demo org + admin + roles |
| `docker compose exec server npx prisma migrate dev` | New migration |
| `docker compose exec server npx prisma generate` | Mandatory after schema change |

## Docs

- Architecture: [`architecture.md`](./architecture.md) · [`docs/en/architecture.md`](./docs/en/architecture.md) · [`docs/pt-BR/architecture.md`](./docs/pt-BR/architecture.md)
- English: [`docs/en/getting-started.md`](./docs/en/getting-started.md) · [`billing.md`](./docs/en/billing.md) · [`auth.md`](./docs/en/auth.md) · [`deployment.md`](./docs/en/deployment.md) · [`customization.md`](./docs/en/customization.md) · [`releases.md`](./docs/en/releases.md)
- Português: [`docs/pt-BR/`](./docs/pt-BR/inicio-rapido.md) · [`atualizacao.md`](./docs/pt-BR/atualizacao.md) · [`releases.md`](./docs/pt-BR/releases.md)
- Maintenance: [`UPGRADING.md`](./UPGRADING.md) · [`SECURITY.md`](./SECURITY.md) · [`CHANGELOG.md`](./CHANGELOG.md)
- AI agents: [`AGENTS.md`](./AGENTS.md) (mandatory reading before generating features)

## Contributing

Issues and pull requests are welcome — see [github.com/platusforge/baseware](https://github.com/platusforge/baseware).

## License

MIT — see [`LICENSE.md`](./LICENSE.md). You may use, modify, distribute and sell products built on this boilerplate; keep the copyright notice and license text in copies of the source.
