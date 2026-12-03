# Atualizando o Baseware

O Baseware é **fork-first**: o repositório é a unidade de upgrade. Não existe
atualizador automático nem um `@baseware/core` completo. O `@baseware/security`
cobre as primitivas sem schema; serviços de auth/billing/tenancy, schema Prisma,
HTTP/cookies e UI continuam seus.

Este guia é para quem mantém um fork. Ele existe para deixar correções de
segurança baratas de consumir mesmo depois de customizar o produto.

## 1. Mantenha um remote upstream

```sh
git remote add upstream https://github.com/platusforge/baseware.git
git fetch upstream --tags
```

Use uma branch dedicada para upgrade, para um merge ruim nunca bloquear o deploy:

```sh
git switch -c chore/upgrade-baseware
```

## 2. Leia antes de mergear

1. Leia o [`CHANGELOG.md`](../../CHANGELOG.md) e as release notes da tag alvo.
2. Leia o [`SECURITY.md`](../../SECURITY.md) se o release tiver entrada `Security`.
3. Veja notas de migration no `UPGRADING.md` para schema, cookie ou env.
4. Faça diff das áreas que você customizou:

```sh
git log --oneline v1.0.0..v1.1.0
git diff v1.0.0..v1.1.0 -- server/src/services/auth-service
git diff v1.0.0..v1.1.0 -- server/prisma
```

## 3. Escolha a via de upgrade

### Upgrade completo

Merge da tag (ou rebase da sua branch nela), resolva conflitos e rode o checklist
abaixo. Isso traz features e correções juntas.

```sh
git merge v1.1.0
```

### Apenas segurança

Se não puder pegar um release de feature, faça cherry-pick dos commits de
segurança da branch `security/*` ou da tag de patch. Correções de segurança são
mantidas pequenas e isoladas exatamente para isso.

```sh
git fetch upstream
git cherry-pick <security-commit-sha>
```

Não faça cherry-pick de mudança de schema sem ler a nota de migration. Se a
correção muda o banco, copie a migration e rode no seu processo normal de review.

### Upgrade do pacote

`@baseware/security` é um workspace deste repositório. Quando for publicado,
atualize de forma independente:

```sh
npm install @baseware/security@latest
npm run build:packages
```

Leia o changelog do pacote antes de um bump minor/major. O pacote nunca é dono do
banco, do HTTP ou da UI, então o upgrade não deve exigir migration Prisma.

## 4. Verifique o upgrade

Rode os mesmos gates da CI, dentro do Docker (o caminho suportado):

```sh
docker compose up --build -d
docker compose exec server npm --workspace server test
docker compose exec server npx prisma migrate deploy
node scripts/audit-gate.mjs
```

Depois faça smoke test dos caminhos críticos:

- login, refresh, logout e reuso de refresh token;
- setup/confirm/disable de MFA e login com backup code;
- convite → aceite → mudança de papel → remoção de membro;
- checkout, portal e webhook Stripe reenviado;
- escopos de API key e gates de plano;
- acesso a página admin com `configured:false` e com allowlist.

## 5. Migrations de banco

Nunca rode migration em produção sem backup e sem revisar o SQL.

```sh
docker compose exec server npx prisma migrate deploy
```

Se a migration for destrutiva, adicione nota de rollback no runbook do seu fork.
Migrations do upstream são escritas para o schema de referência; suas colunas e
relações customizadas podem exigir merge manual.

## 6. Mantenha customizações fáceis de diferenciar

- Coloque lógica de produto em novos services/pages; evite editar os arquivos
  centrais de auth, refresh, webhook e RBAC.
- Mantenha integrações externas atrás de adapters (`stripe`, `resend`, `s3`,
  `oauth`). Mudanças de API ficam em um arquivo, não espalhadas.
- Não importe Prisma/Express/env em `packages/security`; faça o binding específico
  do app em `server/src/lib/*`.
- Mantenha modelos Prisma customizados em tabelas separadas quando possível;
  evite reescrever `User`, `Organization`, `Membership` e `Subscription` sem
  necessidade.
- Registre cada merge do upstream e cada conflito resolvido no seu próprio
  `CHANGELOG` ou runbook.

## 7. Política de suporte

A última minor `1.x` recebe correções de segurança. Minors anteriores recebem
correções críticas em best effort; atualize para a última minor para ficar
suportado. Veja [`releases.md`](./releases.md) para o modelo completo.

## 8. Se um upgrade quebrar

Abra uma issue com:

- tags de origem e destino;
- comando exato e erro;
- diff das suas customizações na área afetada;
- se a falha está no código de referência ou na sua integração.

Isso basta para decidir entre correção, nota de migration ou incompatibilidade
documentada.
