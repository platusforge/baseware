# Architecture

Project-level architecture record for the product built from Baseware. The
boilerplate baseline is documented in [`docs/en/architecture.md`](./docs/en/architecture.md)
(Português: [`docs/pt-BR/architecture.md`](./docs/pt-BR/architecture.md)); this
file captures the decisions, modules and data that are specific to **this**
product.

> **Deriving a project from Baseware?** Replace the `<...>` placeholders, add the
> product modules, entities and plans, and delete what does not apply. Keep this
> document in sync with [`README.md`](./README.md#project-specifications) and
> follow [`AGENTS.md`](./AGENTS.md) for build rules.

## 1. Product context

- **Product:** `<name + one-line description>`
- **Actors:** `<admin, member, API consumer, ...>`
- **Primary flows:** `<signup → organization → invite → subscribe → core feature>`
- **Non-goals:** `<what the product deliberately does not do>`

The inherited baseline is a multi-tenant B2B SaaS: organizations with roles and
invites, cookie auth with MFA, per-org Stripe billing, admin/RBAC, scoped API
keys, audit logs and metered usage.

## 2. System context

```text
Actors
  │ HTTPS
  ▼
Traefik (TLS, production) ──▶ Nginx ──▶ SPA (static)
                                 │
                                 └──/api──▶ Express API ──▶ PostgreSQL
                                              ├──▶ Stripe
                                              ├──▶ Resend
                                              ├──▶ S3-compatible storage
                                              ├──▶ Google / GitHub OAuth
                                              └──▶ Redis (optional)
```

- One API, one SPA and one PostgreSQL database per deployment.
- Production is internal-only: Traefik `:443` → nginx `/api` → `server:3000`;
  the API is never published directly on the host.
- Redis is optional; without `REDIS_URL` rate limiting is in-memory (single
  replica only).
- An hourly maintenance job (`server/src/schedule.ts`) purges expired tokens and
  invitations.

**Product-specific externals:** `<...>`

## 3. Repository layout

| Workspace | Stack | Responsibility |
|---|---|---|
| `server/` | Express 5, Prisma 7, Zod 4, TypeScript | REST API, business rules, persistence, integrations |
| `web/` | React 19, Vite 8, React Router 7, CSS Modules | SPA, dashboard, landing, auth flows, i18n (EN/PT-BR) |
| `packages/security/` | framework-free TypeScript | TOTP/backup codes, PKCE/OAuth helpers, JWT factory, hashing, RBAC page policy |

Supporting files: `docker-compose*.yml`, multi-stage `Dockerfile`s,
`entrypoint.sh`, `nginx.conf`, `.github/workflows/ci.yml`, `docs/{en,pt-BR}/`.

## 4. Layer chain and dependency rule

```text
Route → Controller → Service → Repository (interface) → Implementation
```

- **Route** — owns the HTTP path, middleware stacking and controller
  instantiation. Public routes mount before `authMiddleware`; protected routes
  after it; `/api/*` uses `apiKeyMiddleware` + scopes.
- **Controller** — parses `req.body/params/query`, calls one service and
  responds. No logic, no logging (Morgan handles HTTP logs).
- **Service** — Zod validation, business rules and `logger.info` entry/exit +
  `logger.error` rethrow. No `req`/`res`. Constructor injection only.
- **Repository interface** — contract in `server/src/types/repositories/`.
- **Implementation** — Prisma/bcrypt data access in `server/src/repositories/`,
  error-only logging and graceful returns.
- **Adapter** — external integrations (`stripe`, `resend`, `s3`, `oauth`) in
  `server/src/adapters/`.

Wiring is manual in `server/src/repositories/index.ts` and
`server/src/adapters/index.ts`. `@/` maps to `src/` on both sides. Filenames are
lowercase kebab-case.

## 5. Request lifecycle

Example: `POST /auth/login`

1. `routes/auth-routes.ts` applies the login rate limiter and calls the controller.
2. `AuthController` parses the body and calls `LoginService.execute`.
3. `LoginService` validates with Zod, resolves the user via `UserRepository`,
   verifies the password through `IPasswordHasher`, applies lockout/MFA rules and
   issues the session through `RefreshTokenRepository`.
4. The controller sets the `HttpOnly` cookies and responds `200`.
5. Errors are logged by the service and mapped to a generic response by the
   controller (`Invalid credentials.` for auth).

## 6. Data model

| Domain | Models |
|---|---|
| Identity | `User`, `OAuthAccount`, `PasswordResetToken`, `RefreshToken` |
| Tenancy & RBAC | `Organization`, `Membership`, `Invitation`, `Role`, `UserPermission` |
| Billing & usage | `Subscription`, `UsageEvent`, `WebhookEvent` |
| Platform | `ApiKey`, `AuditLog`, `Notification` |

Schema conventions: `uuid()` IDs, `@@map("snake_case")` tables, `active`
soft-delete, `createdAt`/`updatedAt`, indexes on filtered fields. After every
schema edit run `prisma generate` and `migrate dev`.

**Product entities:** `<entity - purpose - key relations>`

## 7. Auth and authorization

- HttpOnly cookies: 15-minute access + 7-day rotating refresh. Tokens are
  type-tagged (`access`/`refresh`), so a refresh token can never be replayed as
  an access token. Refresh reuse (`jti` family) revokes the whole family.
- Generic `Invalid credentials.` (no enumeration), dummy-hash compare,
  bcrypt-12, per-account lockout that also counts MFA failures.
- TOTP MFA + SHA-256 backup codes; session list/revoke; email verification gates
  billing, invites, API keys and uploads (`REQUIRE_VERIFIED_EMAIL`).
- Organization roles: `owner` / `admin` / `member`, enforced with
  `requireOrgRole(...)`. Page permissions resolve `Role > UserPermission >
  configured:false`; admins bypass; empty `allowedPages` means open (legacy).
- Frontend guards (`PrivateRoute`, `PageRoute`) are UX only — the backend
  re-enforces every rule.
- API keys: `x-api-key: <prefix>.<secret>`, SHA-256 stored, explicit scopes,
  org-bound, `touch()` updates `lastUsedAt`.

**Product roles and pages:** `<...>`

## 8. Billing and plans

- `Organization` owns the Stripe customer and its `Subscription` (plan, status,
  seats, period end, trial).
- `PLANS` in `server/src/adapters/stripe/stripe-billing-adapter.ts` is the single
  source, exposed by the public `GET /billing/plans` and mirrored in
  `web/src/components/pricing-table/`.
- Checkout, customer portal and invoices are org-scoped. The webhook verifies the
  raw body, claims idempotency in `webhook_events` before any mutation, resolves
  the org via `metadata → customer → subscription` and never returns 500.
- New orgs start a 14-day Starter trial. Plan gates return `402`; metered usage
  goes through `POST /usage/events`. Empty `STRIPE_SECRET_KEY` enables mock mode
  in development.

**Product plans, prices and gates:** `<...>`

## 9. Frontend

- Pages in `web/src/pages/dashboard/{page}/index.tsx` + `index.module.css`;
  reusable components in `web/src/components/{name}/`.
- `web/src/services/api.ts` uses `credentials:"include"` and single-flight
  refresh; `401` dispatches `unauthorized` and logs out. No tokens in
  `localStorage`.
- Providers: `BrowserRouter → AuthProvider → OrganizationProvider → I18nProvider → AppRoutes` (plus `Toaster` and `CookieConsent`).
- Navigation lives in `NAV_ITEMS` with `labelKey` for i18n (`STRINGS`, EN +
  PT-BR).
- Mobile-first CSS with tokens from `global.css`, 44px touch targets and
  `DataTable responsive="cards"|"scroll"`.

**Product pages and components:** `<...>`

## 10. Cross-cutting concerns

- **Validation:** Zod inside services; environment validated in
  `server/src/env.ts` (never `process.env` elsewhere).
- **Logging:** Winston + Morgan in `server/src/logger.ts`. Services log
  entry/exit and errors; repositories log errors only; controllers never log.
  Secrets, tokens and passwords are never logged.
- **Security:** Helmet, CORS allowlist, rate-limited auth routes, TLS-only public
  traffic in production.
- **Testing:** Jest unit tests, constructor mocks, `@/logger` always mocked.
  Package tests for `@baseware/security`.

## 11. Deployment topology

- Three Compose files: base, dev override (hot reload, anonymous
  `node_modules`, `CHOKIDAR_USEPOLLING=1`) and prod (Traefik TLS, tuned
  PostgreSQL, daily `db-backup`).
- `VITE_API_URL` is build-time — changing it requires a rebuild.
- `entrypoint.sh` builds `DATABASE_URL` with percent-encoded credentials, runs
  `migrate deploy`, then drops privileges to `appuser`.
- CI runs `tsc`, Jest, `audit-gate` and Trivy; deploy uses SCP + SSH, writes
  `.env` from secrets and deletes it right after.

**Product-specific infrastructure:** `<domains, regions, extra services, backups>`

## 12. Extension points

| Change | Path |
|---|---|
| New org-scoped CRUD entity | Prisma → repository interface + impl → service → controller → route → test → page (AGENTS.md recipe A) |
| New billing plan | `PLANS` → `STRIPE_PRICE_*` env → pricing table → webhook mapping (recipe B) |
| New role | Prisma enum → Zod enums → `requireOrgRole` call sites → seed → docs (recipe C) |
| API-key endpoint | `apiKeyMiddleware` + scope check in the service (recipe D) |
| New OAuth provider | `IOAuthAdapter` → registry → env → docs (recipe E) |
| New Stripe webhook event | `HandleBillingWebhookService` case + test (recipe F) |

## 13. Architecture decisions

| ID | Decision | Rationale |
|---|---|---|
| AD-1 | Fork-first repository as the unit of upgrade | `User`, `Organization`, `Membership` and `Subscription` are exactly what forks customize; Prisma has no model inheritance |
| AD-2 | Schema-free `@baseware/security` package | Share risky primitives without owning schema, HTTP or UI |
| AD-3 | Strict 5-layer chain + constructor DI | Testable services with no framework coupling |
| AD-4 | HttpOnly cookie auth with type-tagged tokens | XSS-safe sessions; refresh cannot be replayed as access |
| AD-5 | Per-organization billing and plan gates | B2B plans/seats belong to the organization, not the user |
| AD-6 | Docker-first with 3-file Compose | Reproducible dev/prod and one supported run path |

**Product decisions:**

| ID | Decision | Status | Date |
|---|---|---|---|
| `<AD-7>` | `<decision>` | `<proposed/accepted/superseded>` | `<YYYY-MM-DD>` |

## 14. Risks and open questions

- `<risk / assumption / open question — owner>`

## 15. Derived-project checklist

- [ ] Replace product context, actors and primary flows
- [ ] Add product entities to section 6 and create the Prisma migration
- [ ] Add product modules and pages to sections 3 and 9
- [ ] Document plans, prices and gates in section 8
- [ ] Record product decisions in section 13
- [ ] Replace the README project specifications
- [ ] Keep the AGENTS.md rules: layer chain, constructor DI, Docker, tests

## Related docs

- [`docs/en/architecture.md`](./docs/en/architecture.md) — boilerplate reference (EN)
- [`docs/pt-BR/architecture.md`](./docs/pt-BR/architecture.md) — referência do boilerplate (PT-BR)
- [`docs/en/auth.md`](./docs/en/auth.md) · [`docs/en/billing.md`](./docs/en/billing.md) · [`docs/en/deployment.md`](./docs/en/deployment.md) · [`docs/en/customization.md`](./docs/en/customization.md)
- [`AGENTS.md`](./AGENTS.md) — mandatory build rules for AI agents
