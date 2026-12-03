# Releases e suporte

O Baseware tem duas superfícies de release:

1. **O app de referência** — versionado por tags git (`v1.0.0`, `v1.1.0`, …). É o
   que você forka. Upgrade é merge/cherry-pick, não `npm update`.
2. **`@baseware/security`** — pacote semver para primitivas sem schema (TOTP,
   backup codes, helpers PKCE/OAuth, factory de JWT, hashing, política RBAC de
   página). É consumido pelo app e pode ser publicado de forma independente.

## O que é versionado onde

| Superfície | Versionada por | Unidade de upgrade |
|---|---|---|
| App de referência | tag git + `CHANGELOG.md` | merge / cherry-pick |
| `@baseware/security` | versão do pacote | `npm install` |
| Schema/migrations Prisma | tag do app | SQL revisado + `prisma migrate deploy` |
| HTTP/cookies/env | tag do app | merge + notas de migration |
| UI/páginas | tag do app | merge |

A divisão é deliberada. Empacotar o schema transformaria o Baseware em framework
e impediria a customização de schema que um starter B2B existe para permitir.
Empacotar as primitivas sem schema dá uma fronteira de dependência real onde ela
é segura.

## Regras de semver

- **Tags do app**: `MAJOR` para mudanças que quebram rotas públicas, nomes/flags
  de cookie, contratos de env ou schema Prisma; `MINOR` para features aditivas;
  `PATCH` para correções e patches de segurança.
- **`@baseware/security`**: `MAJOR` para quebra de API; `MINOR` para novas
  primitivas; `PATCH` para correções e segurança. `0.x` é experimental.

Uma tag não promete que seu fork vai mergear sem conflito. Promete que a mudança
está documentada e que correções de segurança são pequenas o bastante para
cherry-pick.

## Janela de suporte

| Linha | Suporte |
|---|---|
| Última minor `1.x` | correções de segurança + bugs críticos |
| Minor anterior `1.x` | correções críticas de segurança, best effort, por 90 dias |
| `1.x` mais antigo | upgrade obrigatório |
| `< 1.0` | sem suporte |

`@baseware/security` segue o mesmo modelo depois de `1.0`. Enquanto está em `0.x`,
só a última minor é suportada.

## Releases de segurança

Um release de segurança inclui:

- GitHub Security Advisory;
- entrada `Security` no `CHANGELOG.md`;
- teste que reproduz a falha;
- nota de migration no `UPGRADING.md` quando schema/cookies/env mudam;
- backport para a minor suportada quando viável.

Veja [`SECURITY.md`](../../SECURITY.md) para escopo e divulgação.

## Como consumir um release

- Upgrade completo: merge da tag e checklist do
  [`UPGRADING.md`](../../UPGRADING.md).
- Apenas segurança: cherry-pick do commit isolado ou do patch `security/*`.
- Pacote: `npm install @baseware/security@latest`, rebuild e testes do pacote +
  server.

## Checklist de release (mantenedores)

1. `npm run lint` e `npm test` passam.
2. `npm run build:packages` gera um `dist/` limpo.
3. Mudanças de schema Prisma têm migration revisada e nota de backup.
4. `CHANGELOG.md` tem seção datada com `Added/Changed/Fixed/Security`.
5. `UPGRADING.md` tem notas de migration para toda quebra.
6. A tabela de suporte do `SECURITY.md` está correta.
7. Tag do app e, quando aplicável, do pacote; publique o advisory antes ou junto
   da tag.
