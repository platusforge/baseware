# Releases and support

Baseware has two release surfaces:

1. **The reference app** — versioned by git tags (`v1.0.0`, `v1.1.0`, …). It is
   the thing you fork. Upgrades are merges/cherry-picks, not `npm update`.
2. **`@baseware/security`** — a semver package for schema-free primitives (TOTP,
   backup codes, PKCE/OAuth helpers, JWT factory, hashing, RBAC page policy).
   It is consumed by the app and can be published independently.

## What is versioned where

| Surface | Versioned by | Upgrade unit |
|---|---|---|
| Reference app | git tag + `CHANGELOG.md` | merge / cherry-pick |
| `@baseware/security` | package version | `npm install` |
| Prisma schema/migrations | reference app tag | reviewed SQL + `prisma migrate deploy` |
| HTTP/cookies/env | reference app tag | merge + migration notes |
| UI/pages | reference app tag | merge |

The split is deliberate. Packaging the schema would turn Baseware into a
framework and prevent the schema customization that a B2B starter exists to
allow. Packaging the schema-free primitives gives you a real dependency boundary
where it is safe.

## Semver rules

- **Reference app tags**: `MAJOR` for breaking changes to public routes, cookie
  names/flags, env contracts or the Prisma schema; `MINOR` for additive features;
  `PATCH` for fixes and security patches.
- **`@baseware/security`**: `MAJOR` for breaking API changes; `MINOR` for new
  primitives; `PATCH` for fixes and security patches. `0.x` is experimental.

A tag is not a promise that your fork merges cleanly. It is a promise that the
change is documented and that security fixes are kept small enough to cherry-pick.

## Support window

| Line | Support |
|---|---|
| Latest `1.x` minor | security fixes + critical bug fixes |
| Previous `1.x` minor | critical security fixes, best effort, for 90 days |
| Older `1.x` | upgrade required |
| `< 1.0` | unsupported |

`@baseware/security` follows the same model after `1.0`. While it is `0.x`, only
the latest minor is supported.

## Security releases

A security release includes:

- a GitHub Security Advisory;
- a `Security` entry in `CHANGELOG.md`;
- a test that reproduces the issue;
- a migration note in `UPGRADING.md` when schema/cookies/env change;
- a backport to the supported minor when feasible.

See [`SECURITY.md`](../../SECURITY.md) for disclosure and scope.

## How to consume a release

- Full upgrade: merge the tag and run the checklist in
  [`UPGRADING.md`](../../UPGRADING.md).
- Security-only upgrade: cherry-pick the isolated security commit or the
  `security/*` patch.
- Package upgrade: `npm install @baseware/security@latest`, then rebuild and run
  the package + server tests.

## Release checklist (maintainers)

1. `npm run lint` and `npm test` pass.
2. `npm run build:packages` produces a clean `dist/`.
3. Prisma schema changes have a reviewed migration and a backup note.
4. `CHANGELOG.md` has a dated section with `Added/Changed/Fixed/Security`.
5. `UPGRADING.md` has migration notes for every breaking change.
6. `SECURITY.md` support table is accurate.
7. Tag the reference app and, when applicable, the package; publish the advisory
   before or with the tag.
