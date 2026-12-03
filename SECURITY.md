# Security policy

Baseware is a fork-first starter. This policy covers the upstream repository and
the `@baseware/security` package. Once you fork and customize the code, your fork
is your deployment; upstream fixes are provided as small, test-backed patches
that you can cherry-pick.

## Supported versions

| Version | Security fixes |
|---|---|
| Latest `1.x` minor | ✅ |
| Previous `1.x` minor | ⚠️ critical fixes, best effort, 90 days |
| Older `1.x` minors | ❌ upgrade required |
| `< 1.0` | ❌ |

`@baseware/security` follows the same rule: the latest `0.x` minor is supported
while the API is experimental. Once `1.0` is published, the latest major gets
security patches and the previous major gets critical fixes for 90 days.

## Reporting a vulnerability

**Do not open a public issue.** Use GitHub private vulnerability reporting:

<https://github.com/platusforge/baseware/security/advisories/new>

Please include:

- affected version/tag and the file or package;
- a minimal reproduction or proof of concept;
- impact (auth bypass, tenant isolation, privilege escalation, secret leak, …);
- whether the issue is already public.

You will get an acknowledgement within 3 business days. Triage and a remediation
plan follow within 10 business days. We coordinate disclosure with you and credit
you in the advisory unless you prefer to stay anonymous. There is no bug bounty.

## In scope

- Authentication and session handling: login, refresh rotation, token typing,
  cookie flags, logout, password reset, email verification.
- MFA: TOTP, backup codes, lockout and replay handling.
- Authorization: RBAC page policy, org roles, admin checks, API-key scopes.
- Tenant isolation: cross-organization reads/writes and IDOR.
- Billing: Stripe webhook signature verification, idempotency, plan/seat gating.
- Secret handling: JWT secret, OAuth client secrets, Stripe keys, logs.
- Injection and browser issues in first-party code: SQL/NoSQL injection, XSS,
  CSRF, open redirects, unsafe uploads.

## Out of scope

- Vulnerabilities in dependencies or third-party services. Report them upstream;
  this repository tracks them with `npm audit` + Trivy in CI.
- Misconfiguration of your deployment (TLS, DNS, database exposure, leaked `.env`).
- Denial of service, rate-limit bypass through many IPs, or social engineering.
- Findings that require a compromised host, browser extension, or admin account.
- Missing hardening headers without a demonstrated impact.

## Security release process

1. A private advisory is opened and the issue is reproduced with a failing test.
2. The fix lands on a short-lived `security/*` branch, with the smallest possible
   diff and no unrelated refactors.
3. A patch release is tagged and a GitHub Security Advisory is published.
4. The fix is backported to the supported minor when feasible.
5. `CHANGELOG.md` gets a `Security` entry and `UPGRADING.md` gets a migration note
   when the fix changes schema, cookies, env vars or public behavior.

The goal is not "zero work" for forks. The goal is a fix that is small, tested,
documented and safe to cherry-pick without pulling unrelated features.

## Hardening checklist for forks

- Rotate `JWT_SECRET` and all provider secrets; never reuse the example values.
- Keep `REQUIRE_VERIFIED_EMAIL=true` unless you have a deliberate reason.
- Run behind TLS; keep the API off the public host (the shipped Compose stack
  routes through nginx/Traefik).
- Keep `npm run security:audit` in CI and do not let exceptions expire.
- Review the `Security` entries in `CHANGELOG.md` on every upgrade.
