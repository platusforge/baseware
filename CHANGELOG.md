# Changelog

All notable changes to Baseware are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
The reference app uses semver tags; `@baseware/security` has its own version and
follows the policy in [`SECURITY.md`](./SECURITY.md).

## [1.1.0] - 2026-12-26

### Added

- `@baseware/security` workspace package: TOTP, backup codes, PKCE/OAuth helpers,
  type-tagged JWT factory, hashing and page-level RBAC policy. The server now
  consumes it through thin app wrappers.
- `SECURITY.md`: supported versions, private disclosure, scope and security
  release process.
- `UPGRADING.md`: fork-first upgrade workflow, security-only cherry-picks,
  migration checklist and customization hygiene.
- `docs/en/releases.md` and `docs/pt-BR/releases.md`: release and support model.
- `npm run build:packages`, package typecheck/tests in CI, and a package build
  step in the Docker development image.
- `HOST` env var (default `0.0.0.0`) to configure the bind address of the API
  and Vite dev servers.
- Explicit `container_name` values for the Compose services (`baseware-*`).

### Changed

- `AGENTS.md` now requires renaming the Compose project and container names to
  the derived project name.
- Auth/MFA/OAuth/JWT/RBAC primitives moved out of `server/src/lib` into
  `@baseware/security`; `server/src/lib/*` now binds configuration and re-exports
  the stable app-facing API.
- `ResolvedPermissions` is owned by the package and re-exported by the server
  repository contract.
- Root `npm test` now runs package tests before server tests.

## [1.0.0] - 2026-10-28

### Added

- Initial public Baseware release: Express 5 + Prisma 7 + PostgreSQL API, React 19
  + Vite web app, cookie auth with rotating refresh tokens, TOTP MFA, multi-tenancy
  with roles/invites, per-organization Stripe billing with idempotent webhooks,
  API keys, audit logs, admin/RBAC, Docker Compose (dev/prod), CI and bilingual docs.
