# Deploy

A demonstração fica em **https://nexus.juliovianadev.com**, em um servidor Linux próprio, com Docker Compose, atrás de um proxy reverso com HTTPS.

```text
navegador → proxy reverso (HTTPS) → nexus_web (site) → nexus_api → nexus_db, nexus_redis
```

O `nexus_web` serve o site e repassa `/v1` e `/ws/socket.io` para a API. Nenhuma porta do banco, do Redis ou da API fica aberta.

## No servidor

| Arquivo | Para quê |
|---|---|
| `docker-compose.prod.yaml` | API, site, Postgres e Redis |
| `.env` | Senhas, chave da OpenAI, modelo e a rede do proxy (`PROXY_NETWORK`). Só o root lê, e não vai para o git |

Rode os comandos desta página na pasta do projeto no servidor:

```bash
sudo docker compose ps
sudo docker compose logs -f api
```

Os logins são os mesmos do ambiente local: `admin@admin.com` com a senha `admin`, e os funcionários com qualquer senha (`DEMO_LOGIN_ENABLED=true`).

### Recriar os dados de demonstração

As datas dos chamados contam a partir do dia da seed. Recrie no dia da apresentação. **Isto apaga o banco online inteiro**, inclusive chaves salvas no painel:

```bash
sudo docker compose down -v && sudo docker compose up -d --wait
sudo docker compose exec api node dist/tools.js
```

### Atualizar sem o GitHub

Copie o código para a pasta do projeto no servidor (sem trocar o `.env`) e rode:

```bash
sudo docker compose up -d --build --wait
```

As migrations rodam sozinhas quando a API inicia.

## Pelo GitHub (`.github/workflows/docker-build.yml`)

| Quando | O que faz |
|---|---|
| push em `main`/`master` | Roda os testes → monta as imagens → GHCR (`nexus-api` e `nexus-web`) → o servidor baixa as imagens e troca os containers → avisa no Discord, com o log anexado. Se um teste falhar, nada é publicado |
| pull request | Só roda os testes e valida a montagem |
| manual (`workflow_dispatch`) | Igual ao push |

Secrets do repositório (Settings → Secrets and variables → Actions): `DEPLOY_HOST`, `DEPLOY_PORT`, `DEPLOY_SSH_KEY`, `DEPLOY_HOST_KEY` e `DISCORD_WEBHOOK_URL`. A chave SSH só consegue rodar o comando de deploy.

O deploy troca só as imagens. Se mudar o `docker-compose.prod.yaml`, copie o arquivo novo para o servidor.
