# AGENTS.md — Exclusive manual for AI agents building SaaS products from this boilerplate

> This file is **mandatory reading** before generating ANY feature. It overrides generic training-data patterns. When in conflict with your instincts, this file wins.

## 0. Using baseware as a template

This repository is published as a GitHub **template repository**. Whenever the user asks you to create a new project **using baseware as the base**, you MUST instantiate or clone the template — never rebuild the project by reading files from a local checkout and recreating them one by one.

- Preferred: `gh repo create <name> --template platusforge/baseware --private --clone` (clean project, no baseware history).
- Without `gh`: `git clone --depth 1 https://github.com/platusforge/baseware.git <target-dir>` (or `npx degit platusforge/baseware <target-dir>`), then remove `<target-dir>/.git` and `git init` if a fresh history is wanted.
- Target directory already exists: clone into `.baseware`, copy the full tree (including dotfiles), then delete `.baseware`.
- The clone is the single source of truth: do not cherry-pick files from another checkout, from memory, or from partial reads.
- If template creation or cloning fails, STOP and ask the user — do not approximate the structure.
- Before writing any code, report the command used, `git log -1 --oneline`, and the top-level file list.
- Rename the default containers to the project name: change the Compose project name and any explicit `container_name` fields from `baseware` to `<project>` (e.g. `name: <project>` in `docker-compose.yml` and `container_name: <project>-server`), so containers, networks and volumes use `<project>-*` instead of `baseware-*`. Update docs, CI and scripts that reference the old names.

This section does not apply when the task is to modify baseware itself.

## 1. What this boilerplate is

Monorepo: `server/` (Express + Prisma + PostgreSQL), `web/` (React + Vite) and `packages/security/` (`@baseware/security`, schema-free security primitives). Multi-tenant (organizations, invites, roles), per-org Stripe billing, cookie auth, admin/RBAC, API keys, audit logs, Docker-first, bilingual docs.

## 2. Non-negotiable rules (violations = broken PR)

1. **Read before edit.** Never assume file contents; `read` the target + its convention doc first.
2. **Layer chain only:** `Route → Controller → Service → Repository (interface) → Implementation`. No skipping. Controllers: parse → call → respond, no logic, **no logging**. Services: no `req/res`, Zod validation inside, `logger.info` entry/exit + `error` rethrow. Repositories: `error`-only logging, graceful returns.
3. **Constructor DI only.** Never import repository/adapter instances inside services. Wire in `server/src/repositories/index.ts` / `server/src/adapters/index.ts`, inject via constructor. New data source = interface in `types/repositories/` → impl in `repositories/{prisma,fetch,db,xlsx,bcrypt}/` → export in `index.ts` → inject.
4. **Lowercase kebab-case filenames everywhere.** `my-service.ts`, `my-button/index.tsx`. Exceptions only: env vars, CSS custom props, component function names, `Dockerfile`.
5. **Auth via HttpOnly cookies.** `req.user` (never `req.headers.authorization`), generic `Invalid credentials.`, bcrypt-12 via `IPasswordHasher`, rate-limit auth routes, helmet + CORS allowlist. Never log secrets / tokens / passwords.
6. **RBAC scope rule.** `requirePage`/`PageRoute`/`allowedPages`/`Role` tables exist here because this IS a multi-audience B2B app (admins + members in one deployment). Keep resolution Role > UserPermission > `configured:false`. For org-level checks use `requireOrgRole("owner","admin")`.
7. **Docker for everything.** Every instruction must use `docker compose up` / prod variant. Never output bare `npm run dev`. Ship `dockerfile` + `entrypoint.sh` + `nginx.conf` behavior unchanged.
8. **Prisma generate is mandatory** after schema edits, then `migrate dev`. Never skip. IDs `uuid()`, `@@map("snake_case")`, `active` soft-delete, `createdAt/updatedAt`, indexes on filtered fields. Never return `passwordHash` (omitApi + explicit select).
9. **Tests:** Jest unit tests only, mocks via constructor, always mock `@/logger`. New service = new `__tests__/services/{domain}/{service}.test.ts` covering happy path + generic-error/no-enumeration for auth.
10. **Commits/docs in English**, Conventional Commits (`feat:`, `fix:` …), imperative, no trailing period.
11. **Package boundary.** `packages/security` must stay framework-free: no Prisma, Express, React, `fetch` or `process.env` imports. The app binds config and DB results in `server/src/lib/*` / middleware. Extracting a primitive means: implementation + package test + app wrapper + `npm run build:packages`. Never move schema, HTTP/cookies, services or UI into the package.
12. **Never commit or push without explicit user confirmation or request.** Wait for the user to say "commit" or "push" — do not take initiative.

## 3. Decision trees

```
New HTTP endpoint?
→ route file (+ rate-limit if auth) → register in routes/index.ts (public BEFORE authMiddleware, protected AFTER)
→ controller method (parse→call→respond) → service class (Zod + logic + logs) → injected repos

New data source?
→ types/repositories/{domain}-repository.ts → repositories/{source}/{source}-{entity}-repository.ts → repositories/index.ts → inject

New UI page?
→ web/src/pages/dashboard/{page}/index.tsx + index.module.css → routes/index.tsx (+ NAV_ITEMS) → PageRoute only if new audience; else PrivateRoute suffices

New UI component?
→ web/src/components/{name}/index.tsx + index.module.css → export in components/index.ts → document in docs/en/ui-kit.md + docs/pt-BR/ui-kit.md
→ mobile-first CSS (base = phone, enhance with min-width queries), tokens only from global.css, keyboard + aria-label + 44px touch targets, tables always define responsive behavior

New billing plan?
→ PLANS in adapters/stripe/stripe-billing-adapter.ts → env STRIPE_PRICE_* → Prisma plan string → pricing-table component → webhook mapping in HandleBillingWebhookService

New shared security primitive?
→ packages/security/src/{primitive}.ts (no Prisma/Express/env) → package test
→ re-export/bind in server/src/lib/* or use directly in middleware → build package → server test
```

## 4. File placement cheat sheet

| What | Where |
|---|---|
| Repository interface | `server/src/types/repositories/` |
| Repository impl | `server/src/repositories/{prisma,bcrypt}/` |
| DI wiring | `server/src/repositories/index.ts`, `server/src/adapters/index.ts` |
| Service | `server/src/services/{domain}-service/{action}-{domain}-service.ts` |
| Controller | `server/src/controllers/` |
| Route | `server/src/routes/` + mount in `routes/index.ts` |
| Middleware | `server/src/common/` |
| Shared security primitive | `packages/security/src/` + `packages/security/__tests__/` |
| App binding for a package | `server/src/lib/` (env/config only here) |
| Env | `server/src/env.ts` (Zod; never `process.env` elsewhere) |
| Page | `web/src/pages/dashboard/{page}/index.tsx` |
| Component | `web/src/components/{name}/index.tsx + index.module.css` |
| API client | `web/src/services/api.ts` (`credentials:"include"`, 401 → `unauthorized` event) |

## 5. Copy-paste templates

**Service:**
```ts
import { z } from "zod";
import { logger } from "@/logger";
const schema = z.object({ name: z.string().trim().min(2).max(80) });
export class CreateThingService {
  constructor(private readonly repo: IThingRepository) {}
  async execute(input: unknown) {
    try {
      logger.info("CreateThingService: starting...");
      const data = schema.parse(input);
      const result = await this.repo.create(data);
      logger.info("CreateThingService: completed");
      return result;
    } catch (err) {
      logger.error(`CreateThingService error: ${err instanceof Error ? err.message : err}`);
      throw err;
    }
  }
}
```

**Controller method:**
```ts
async create(req: Request, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) throw new Error("Missing credentials.");
    const data = await createThingService.execute(req.body);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(400).json({ message: err instanceof Error ? err.message : "Error" });
  }
}
```

**Test:**
```ts
jest.mock("@/logger", () => ({ logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() } }));
describe("CreateThingService", () => {
  it("should create", async () => {
    const repo = { create: jest.fn().mockResolvedValue({ id: "1" }) } as never;
    const svc = new CreateThingService(repo);
    await expect(svc.execute({ name: "Acme" })).resolves.toEqual({ id: "1" });
  });
});
```

## 6. Recipes (most requested builds)

### A. New CRUD entity "Project" (org-scoped) — full stack in order
1. Prisma: `model Project { id uuid, organizationId, name, active, createdAt, updatedAt, @@map("projects") }` → `migrate dev` → `generate`.
2. `types/repositories/project-repository.ts` (interface) → `repositories/prisma/prisma-project-repository.ts` → export in `repositories/index.ts`.
3. `services/project-service/{create,get,list,update,delete}-project-service.ts` (Zod + org check via `membershipRepository.findRole` or rely on `requireOrgRole`).
4. Controller + `routes/project-routes.ts` (`router.get("/:orgId/projects", requireOrgRole(), ctrl.list)`), mount AFTER `authMiddleware`.
5. Test each service. 6. Frontend: `pages/dashboard/projects/index.tsx` using `api.get("/orgId/projects", orgId)` + NAV_ITEMS entry.

### B. New Stripe plan "Scale $99"
1. Create Stripe Price → `STRIPE_PRICE_SCALE` in `.env.example` + `env.ts` + CI secrets.
2. Add to `PLANS` + webhook price→plan mapping. 3. Add card in `pricing-table`. 4. Test checkout with mock mode first.

### C. Invite-only onboarding / custom role
1. Extend `MembershipRole` enum (Prisma + TS type) → migrate. 2. Update `InviteMemberService` Zod enum + `requireOrgRole` call sites. 3. Update seed roles + docs.

### D. API-key-scoped endpoint
Use `apiKeyMiddleware` (header `x-api-key`) instead of `authMiddleware` for that route; check `scopes` in service; `touch()` on use.

### E. New OAuth provider (e.g. Microsoft)
1. Implement `IOAuthAdapter` in `adapters/oauth/<provider>-oauth-adapter.ts` (use `isConfigured()` fail-closed; only auto-link when the provider confirms a verified email).
2. Register in `getOAuthAdapters()` + `OAuthProviderName` union + Zod enums in `start-oauth-service.ts` / `handle-oauth-callback-service.ts`.
3. Add `PROVIDER_CLIENT_ID/SECRET` to `.env.example` + `env.ts` + compose + CI. Buttons appear automatically via `GET /auth/oauth/providers`.

### F. New Stripe webhook event
Add a `case` in `HandleBillingWebhookService.execute` (resolve org via metadata → customer → subscription, in that order), cover it in `billing-webhook-service.test.ts`, test locally with `stripe trigger <event>`. Never return 500 from the route; claim idempotency via `webhookEventRepository` stays first.

## 7. Common pitfalls (check before finishing)

- Route mounted BEFORE `authMiddleware` = public. Verify order in `routes/index.ts`.
- `VITE_API_URL` is build-time: changing it needs `docker compose build`, not just `up`.
- Stripe webhook: raw body comes from `express.json({ verify })` in `app.ts` (`req.rawBody`) — never add path-sniffing parsers; route returns 200/400 only; every event is claimed in `webhook_events` before mutation.
- Refresh reuse (old `jti` presented twice) must revoke the whole family — already implemented; keep it.
- `allowedPages: []` means "all pages" (legacy open mode), `configured:false` blocks. Do not invert.
- Anonymous `/app/node_modules` volume + `CHOKIDAR_USEPOLLING=1` are required for Docker hot reload.
- Never store tokens in `localStorage`; frontend sends nothing — cookies ride via `credentials:"include"`.
- `@baseware/security` resolves to `dist/`; run `npm run build:packages` after changing it or the server/Docker build will use stale types. `server` lifecycle scripts build it automatically outside Docker; the Compose dev command rebuilds it on start.
- Do not add app imports to `packages/security`; keep it publishable as a standalone package.

## 8. Definition of done for every task

- [ ] Layer chain respected, DI via constructor, kebab-case files
- [ ] Zod validation in service, Edgar-style logs (info in/out, error rethrow)
- [ ] Auth/membership guards on every new route; no secret logging
- [ ] Prisma migrate + generate run; seed updated if roles/plans changed
- [ ] Jest test added/updated and passing (`npm --workspace server test`; package changes also `npm --workspace @baseware/security test`)
- [ ] `npm run build:packages` run after `packages/security` changes
- [ ] Frontend route + NAV_ITEMS + i18n keys (en + pt-BR) if UI changed
- [ ] Docs touched if behavior changed (both languages for user-facing changes)
- [ ] Verified with `docker compose up --build` (or noted why not) + `tsc --noEmit` in package, server and web workspaces
