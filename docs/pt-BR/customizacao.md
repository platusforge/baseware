# Customização

## Nova entidade CRUD (ex. "Project" por org)

1. Model Prisma + `migrate dev` + `generate`.
2. Interface `types/repositories/project-repository.ts` → `repositories/prisma/prisma-project-repository.ts` → exportar em `repositories/index.ts`.
3. Services `services/project-service/*.ts` (Zod + logs), controller, `routes/project-routes.ts` com `requireOrgRole()`, montar após `authMiddleware`.
4. Teste Jest por service (mock `@/logger`, repos mockados via construtor).
5. Frontend `pages/dashboard/projects/` + `NAV_ITEMS` + chaves i18n.

## Primitivas compartilhadas de segurança

TOTP, backup codes, helpers PKCE/OAuth, a factory de JWT type-tagged, hashing e a
política RBAC de página ficam em `packages/security` (`@baseware/security`).
Adicione uma primitiva lá apenas se ela for livre de framework (sem
Prisma/Express/React/env), rode `npm run build:packages` e faça o binding de
configuração em `server/src/lib/*`. Não mova schema, services ou UI para o pacote;
veja `docs/pt-BR/releases.md`.

- Tema: variáveis CSS em `web/src/styles/global.css` (`--color-primary`, …), override com `data-theme="light"`.
- Idiomas: `web/src/contexts/i18n-context.tsx` (`STRINGS`); adicione chaves em `en` e `pt-BR`.

## Email / storage / analytics

- Email: `adapters/resend/` (HTTP API do Resend). Templates inline nos services.
- Uploads: `POST /uploads/url` retorna URL pré-assinada via `S3StorageAdapter`.
- Analytics/erros: defina `POSTHOG_KEY` / `SENTRY_DSN` — o front lê as gêmeas `VITE_*`.
