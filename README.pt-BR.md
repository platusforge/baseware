# Baseware

[![Licença: MIT](https://img.shields.io/badge/Licen%C3%A7a-MIT-yellow.svg)](./LICENSE.md)
[![Patrocinar o Baseware](https://img.shields.io/badge/Patrocinar-Baseware-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/ClaudioBzrr)

**Starter SaaS open-source e pronto para produção** — Express + React (Vite) + PostgreSQL, com tudo que os boilerplates pagos entregam — e nada do que eles omitem para B2B. Licença MIT.

> 🇺🇸 English? Read [README.md](./README.md).
> 🤖 Vai construir com agente de IA? Leia [AGENTS.md](./AGENTS.md) primeiro — é o manual oficial de construção.

## Por que o Baseware

| O que os boilerplates pagos fazem | Baseware (MIT) |
|---|---|
| Auth (email + OAuth) | ✅ Email/senha + OAuth Google/GitHub (state + PKCE, vínculo por email verificado) |
| Organizações / times / convites / RBAC | ✅ Multi-tenancy first-class, billing por organização |
| Assinaturas Stripe + portal + webhooks | ✅ Checkout, portal, webhooks robustos (verificação fail-closed, idempotência, dunning) |
| Landing + preços + FAQ + blog | ✅ Landing, tabela de preços, FAQ, blog em arquivos, meta SEO/OG |
| Painel admin, audit logs, API keys | ✅ Os três incluídos |
| Email transacional | ✅ Adapter Resend (HTTP API, sem CVEs de SMTP) |
| Docker + CI/CD | ✅ Compose em 3 arquivos, Dockerfiles multi-stage, Traefik TLS, GH Actions |
| Testes + docs + regras de IA | ✅ Testes Jest, docs bilíngues, AGENTS.md |

**Licença:** MIT — livre para uso comercial, modificação, distribuição e revenda. Sem tiers por projeto, sem limite de seats, sem license keys. Boilerplates pagos cobram $199–$349; o Baseware é grátis.

## Especificações do projeto

> **Seção de template.** O Baseware é um starter, então não tem requisitos
> específicos de produto: as capacidades herdadas estão em
> [Por que o Baseware](#por-que-o-baseware). Quando derivar um projeto deste
> template, substitua os placeholders abaixo e mantenha esta seção como a fonte
> única da verdade para o escopo. Arquitetura do produto: [`architecture.md`](./architecture.md).

### Visão do produto

- **Problema:** `<o problema que o produto resolve>`
- **Usuários-alvo:** `<personas e segmentos>`
- **Proposta de valor:** `<por que este produto, por que agora>`
- **Fora de escopo:** `<o que o produto deliberadamente não faz>`

### Requisitos funcionais

| ID | Requisito | Prioridade | Status |
|---|---|---|---|
| RF-1 | `<...>` | Obrigatório | Planejado |
| RF-2 | `<...>` | Desejável | Planejado |

### Requisitos não funcionais

| ID | Área | Requisito |
|---|---|---|
| RNF-1 | Segurança | Auth só por cookie, bcrypt-12, rate limits, nenhum segredo em log (herdado) |
| RNF-2 | Performance | `<metas de latência p95 / throughput>` |
| RNF-3 | Disponibilidade | `<SLO / RTO / RPO>` |
| RNF-4 | Compliance | `<LGPD / GDPR / SOC 2>` |
| RNF-5 | i18n | `<locales suportados>` |

### Restrições e premissas

- `<orçamento, prazo, equipe, integrações, restrições regulatórias>`

### Métricas de sucesso

- `<métrica, meta, janela de medição>`

## Stack

- **server**: Express 5, TypeScript strict, Prisma 7 (driver adapter), PostgreSQL 16, Zod 4, Winston + Morgan, Helmet, rate-limit, Stripe, Resend, node-cron.
- **packages/security**: TOTP/backup codes, helpers PKCE/OAuth, factory de JWT type-tagged, hashing e política RBAC de página, sem framework.
- **web**: React 19, Vite 8, React Router 7, CSS Modules + variáveis CSS (dark/light), i18n EN + PT-BR.
- **infra**: Node 24, Docker Compose (base/override/prod), Nginx SPA + proxy `/api`, Traefik TLS, deploy via GH Actions.

## Início rápido (Docker — único caminho suportado)

```sh
cp .env.example .env   # defina JWT_SECRET (>=32 chars) + DB_PASSWORD
docker compose up --build
# web → http://localhost:5173 · api → http://localhost:3000/health
docker compose exec server npx prisma migrate dev
docker compose exec server npm run db:seed   # admin@example.com / Change-me-123!
```

Produção:

```sh
docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file .env up -d --build
```

## Arquitetura (cadeia de 5 camadas)

```
Route → Controller → Service → Repository (interface) → Implementation
```

- Routes só têm paths + middlewares. Controllers fazem parse → call → respond (sem lógica, sem log). Services têm validação (Zod), regra de negócio e logs. Repositories têm acesso a dados atrás de interfaces. DI manual em `server/src/repositories/index.ts` e `server/src/adapters/index.ts`. `@/` aponta para `src/` nos dois lados. Arquivos sempre em kebab-case minúsculo. Commits em inglês, Conventional Commits.

Referência completa: [`docs/pt-BR/`](./docs/pt-BR/inicio-rapido.md) e [`docs/en/`](./docs/en/getting-started.md). Decisões do produto: [`architecture.md`](./architecture.md).

## Modelo de manutenção (fork-first)

O Baseware é fork-first por design: o repositório é a unidade de upgrade, porque
`User`, `Organization`, `Membership` e `Subscription` são exatamente os modelos
que você customiza. Prisma não tem herança de model, então um pacote dono do
schema viraria framework; um pacote que não é dono não entrega migrations.

As primitivas sem schema foram extraídas para [`@baseware/security`](./packages/security/README.md):
TOTP/backup codes, helpers PKCE/OAuth, factory de JWT type-tagged, hashing e
política RBAC de página. O app faz o binding de configuração em
`server/src/lib/*`; o pacote nunca importa Prisma, Express, React ou `process.env`.

- Guia de upgrade: [`UPGRADING.md`](./UPGRADING.md)
- Política de segurança: [`SECURITY.md`](./SECURITY.md)
- Changelog: [`CHANGELOG.md`](./CHANGELOG.md)
- Modelo de release/suporte: [`docs/pt-BR/releases.md`](./docs/pt-BR/releases.md)

## Segurança de auth (obrigatória)

- Access 15min + refresh rotativo 7 dias em cookies `HttpOnly + Secure + SameSite`; tokens marcados por tipo (`access`/`refresh`), então um refresh nunca vale como access. Nunca `localStorage`.
- Erro genérico `Invalid credentials.` (sem enumeração), compare com dummy-hash, `active` + lockout (`failedLoginAttempts`/`lockedUntil` — falhas de senha e MFA), bcrypt custo 12.
- Rate-limit em `/login` (10/15min) e `/reset/*` (3/h), com Redis quando `REDIS_URL` definido.
- MFA TOTP (`/auth/mfa/*`, backup codes), sessões, `mustChangePassword` do seed. E-mail verificado exigido para checkout/convites/api-keys/uploads.
- Tokens de reset com hash SHA-256, uso único, 1h. Helmet + CORS allowlist + TLS em prod; a API nunca é publicada no host (sem entrypoint HTTP puro — Traefik `:443` → nginx `/api` → `server:3000` interno). Nunca logar segredos.

## Modelo de cobrança

- `Organization` é dona do customer Stripe + `Subscription` (plano, status, seats, período, trial de 14 dias).
- `POST /billing/checkout` → Checkout; `POST /billing/portal` → Portal; `GET /billing/invoices` → faturas; webhook verificado + idempotente.
- Gates retornam 402: `api-keys`/`uploads` exigem Starter+, `audit` exige Pro. Uso medido via `POST /usage/events`.
- `GET /auth/oauth/:provider` → login Google/GitHub. Modo mock sem `STRIPE_SECRET_KEY`.
- Planos em `stripe-billing-adapter.ts` (`PLANS`) espelhados no `pricing-table`.

## Estrutura

```
packages/security/                 # primitivas de segurança sem schema (workspace)
server/src/{routes,controllers,services,repositories,adapters,types,common,constants,lib}
web/src/{pages,dashboard,components,contexts,routes,services,styles,types}
docs/{en,pt-BR}/ · AGENTS.md · architecture.md · docker-compose*.yml · .github/workflows/ci.yml
```

## Scripts

| Comando | Para quê |
|---|---|
| `docker compose up` | Dev (hot reload nos dois apps) |
| `npm run build:packages` | Build do `@baseware/security` |
| `npm --workspace @baseware/security test` | Testes unitários do pacote |
| `npm --workspace server test` | Testes unitários Jest do server |
| `npm --workspace server run db:seed` | Org demo + admin + roles |
| `docker compose exec server npx prisma migrate dev` | Nova migration |
| `docker compose exec server npx prisma generate` | Obrigatório após mudar schema |

## Documentação

- Arquitetura: [`architecture.md`](./architecture.md) · [`docs/pt-BR/architecture.md`](./docs/pt-BR/architecture.md) · [`docs/en/architecture.md`](./docs/en/architecture.md)
- Português: [`inicio-rapido.md`](./docs/pt-BR/inicio-rapido.md) · [`billing.md`](./docs/pt-BR/billing.md) · [`auth.md`](./docs/pt-BR/auth.md) · [`deploy.md`](./docs/pt-BR/deploy.md) · [`customizacao.md`](./docs/pt-BR/customizacao.md) · [`releases.md`](./docs/pt-BR/releases.md) · [`atualizacao.md`](./docs/pt-BR/atualizacao.md)
- English: [`docs/en/`](./docs/en/getting-started.md) · [`releases.md`](./docs/en/releases.md)
- Manutenção: [`atualizacao.md`](./docs/pt-BR/atualizacao.md) · [`UPGRADING.md`](./UPGRADING.md) (EN) · [`SECURITY.md`](./SECURITY.md) · [`CHANGELOG.md`](./CHANGELOG.md)
- Agentes de IA: [`AGENTS.md`](./AGENTS.md) (leitura obrigatória antes de gerar features)

## Contribuindo

Issues e pull requests são bem-vindos — veja [github.com/platusforge/baseware](https://github.com/platusforge/baseware).

## Licença

MIT — veja [`LICENSE.md`](./LICENSE.md). Você pode usar, modificar, distribuir e vender produtos construídos sobre este boilerplate; mantenha o aviso de copyright e o texto da licença nas cópias do código-fonte.
