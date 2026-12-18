# intranet-api

Backend NestJS da intranet de auditorias. Esta etapa: usuários, login e regras de visibilidade.

## Rodando

```bash
npm install
cp .env.example .env      # edite JWT_SECRET e os dados do admin
npx prisma generate
npm run db:push           # cria o arquivo SQLite com a tabela usuarios
npm run db:seed           # cria o primeiro admin
npm run start:dev         # http://localhost:3000/api
npm run test:regras       # testa as regras de visibilidade
npm run test:ecgu         # testa o módulo do e-CGU (sem acessar a API)
npm run ecgu:amostra      # busca 1 registro de cada endpoint e salva em amostra/ (não vai para o Git)
```

## Endpoints

| Método | Rota | Quem |
|---|---|---|
| POST | /api/auth/login `{rf, senha}` | público (5 tentativas/min) |
| POST | /api/auth/trocar-senha `{senhaAtual, novaSenha}` | logado |
| GET | /api/auth/me | logado |
| GET/POST | /api/users | admin |
| PATCH | /api/users/:id | admin |
| POST | /api/users/:id/redefinir-senha | admin |

Enquanto `deveTrocarSenha` for true, todas as outras rotas respondem 403 `TROCA_DE_SENHA_OBRIGATORIA`.

## Regras (src/audits/visibility.service.ts)

- **equipe**: vê a auditoria se o `nome` do usuário estiver em `equipeAuditoria` ou `supervisores`.
  O papel (equipe / supervisor) é calculado por auditoria.
- **diretor**: vê as auditorias com `unidadeResponsavel` igual à sua `unidade`.
- **auditor_geral** e **admin**: veem tudo.
- **recomendação**: visível a quem vê a auditoria mãe, ou a quem tiver o RF entre `{}` nas `tags`
  (nesse caso, só a recomendação).

Nomes e unidades são comparados sem acento e sem diferença de maiúscula/minúscula.

## e-CGU

Defina `ECGU_API_KEY` no `.env`. O backend carrega tudo ao iniciar e atualiza a cada `ECGU_REFRESH_MINUTES`.

| Método | Rota | Quem |
|---|---|---|
| GET | /api/auditorias?busca=&situacao=&pagina=&porPagina= | logado (filtrado por permissão) |
| GET | /api/auditorias/:id (com etapas) | logado, se puder ver (senão 404) |
| GET | /api/ecgu/status | admin |
| POST | /api/ecgu/atualizar | admin |

As etapas ficam em `src/ecgu/ecgu.config.ts`. Para esconder auditorias de teste, use `ECGU_IDS_OCULTOS` no `.env`.
