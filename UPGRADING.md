# Upgrading Baseware

Baseware is **fork-first**: the repository is the unit of upgrade. There is no
automatic updater and no full `@baseware/core` package. `@baseware/security`
covers the schema-free primitives; auth/billing/tenancy services, Prisma schema,
HTTP/cookies and UI remain yours.

This guide is for fork maintainers. It is written to keep security fixes cheap
to consume even after you have customized the product.

## 1. Keep an upstream remote

```sh
git remote add upstream https://github.com/platusforge/baseware.git
git fetch upstream --tags
```

Use a dedicated branch for upgrades so a bad merge never blocks your deploy:

```sh
git switch -c chore/upgrade-baseware
```

## 2. Read before merging

1. Read [`CHANGELOG.md`](./CHANGELOG.md) and the release notes for the target tag.
2. Read [`SECURITY.md`](./SECURITY.md) if the release contains a `Security` entry.
3. Check `UPGRADING.md` migration notes for schema, cookie or env changes.
4. Diff the areas you customized:

```sh
git log --oneline v1.0.0..v1.1.0
git diff v1.0.0..v1.1.0 -- server/src/services/auth-service
git diff v1.0.0..v1.1.0 -- server/prisma
```

## 3. Choose an upgrade lane

### Full upgrade

Merge the tag (or rebase your branch onto it), resolve conflicts, then run the
checklist below. This brings features and fixes together.

```sh
git merge v1.1.0
```

### Security-only upgrade

If you cannot take a feature release, cherry-pick the security commits from the
`security/*` branch or the patch tag. Security fixes are kept small and isolated
for exactly this case.

```sh
git fetch upstream
git cherry-pick <security-commit-sha>
```

Do not cherry-pick a schema change without reading its migration note. If the
fix changes the database, copy the migration and run it through your normal
review process.

### Package upgrade

`@baseware/security` is a workspace package in this repository. When it is
published, upgrade it independently:

```sh
npm install @baseware/security@latest
npm run build:packages
```

Read the package changelog before a minor/major bump. The package never owns the
database, HTTP or UI, so its upgrades should not require a Prisma migration.

## 4. Verify the upgrade

Run the same gates CI runs, inside Docker (the supported path):

```sh
docker compose up --build -d
docker compose exec server npm --workspace server test
docker compose exec server npx prisma migrate deploy
node scripts/audit-gate.mjs
```

Then smoke-test the critical paths:

- login, refresh, logout and refresh-token reuse;
- MFA setup/confirm/disable and backup-code login;
- invite → accept → role change → remove member;
- Stripe checkout, portal and a replayed webhook;
- API-key scopes and plan gates;
- admin page access with `configured:false` and an allowlist.

## 5. Database migrations

Never run a production migration without a backup and a review of the SQL.

```sh
docker compose exec server npx prisma migrate deploy
```

If the migration is destructive, add a rollback note to your fork's runbook.
Upstream migrations are written for the reference schema; your custom columns
and relations may need a manual merge.

## 6. Keep customizations diff-friendly

- Put product-specific logic in new services/pages; avoid editing core auth,
  refresh, webhook and RBAC files.
- Keep external integrations behind adapters (`stripe`, `resend`, `s3`, `oauth`).
  API changes then stay in one file instead of spreading through services.
- Do not import Prisma/Express/env into `packages/security`; add app-specific
  binding in `server/src/lib/*`.
- Keep custom Prisma models in separate tables when possible; avoid rewriting
  `User`, `Organization`, `Membership` and `Subscription` unless necessary.
- Record every upstream merge and every manual conflict resolution in your own
  `CHANGELOG` or runbook.

## 7. Support policy

The latest `1.x` minor gets security fixes. Older minors get best-effort critical
fixes; upgrade to the latest minor to stay supported. See
[`docs/en/releases.md`](./docs/en/releases.md) for the full model.

## 8. If an upgrade breaks you

Open an issue with:

- the source and target tags;
- the exact command and error;
- the diff of your customizations in the affected area;
- whether the failure is in the reference code or in your integration.

That is enough to decide between a fix, a migration note or a documented
incompatibility.
