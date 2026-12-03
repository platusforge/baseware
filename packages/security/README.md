# @baseware/security

Framework-free security primitives shared by Baseware apps. The package owns the
pieces that are easy to get wrong and expensive to fork: TOTP, backup codes,
PKCE/OAuth helpers, type-tagged JWTs, hashing and page-level RBAC policy.

## Design rules

- No Prisma, Express, React, `fetch`, or `process.env` imports.
- Pure functions or explicit factories; configuration is passed in by the app.
- The app keeps HTTP, cookies, database schema and product policy.
- Every primitive ships with its own tests and a security note where relevant.

## Install

Inside this monorepo the package is wired as a workspace:

```sh
npm install
npm run build:packages
```

The package is `private` while the npm scope is not registered. To publish it,
remove `"private": true`, claim the `@baseware` scope, and follow the release
checklist in the root `CHANGELOG.md` and `SECURITY.md`.

## API

| Module | Exports |
|---|---|
| `crypto` | `sha256`, `randomToken`, `slugify` |
| `totp` | `newMfaSecret`, `generateTotp`, `verifyTotp`, `otpauthUrl`, `newBackupCodes` |
| `oauth` | `newCodeVerifier`, `codeChallenge`, `newOAuthState`, `safeEqual` |
| `jwt` | `createJwtService`, `ttlToMs` |
| `rbac` | `canAccessPage`, `ResolvedPermissions` |

## Versioning

`0.x` is experimental and may change. Once the package is published and the
API is frozen, it follows semver: patch for fixes, minor for additive changes,
major for breaking changes. Security fixes are released as patches with a note
in the root changelog.

## Test

```sh
npm --workspace @baseware/security test
```
