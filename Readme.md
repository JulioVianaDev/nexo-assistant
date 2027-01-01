# Nexo Assist

**O agent do service desk de TI da Nexo: entende o problema, decide o próximo passo, mostra por que decidiu e chama uma pessoa quando precisa.**

O funcionário conversa em português. O agent consulta os chamados dele e a central de ajuda, responde, pergunta ou prepara um rascunho, e só grava depois da confirmação. Quando o caso pede uma pessoa, a conversa vai para o console do analista com um resumo, e o agent fica em silêncio.

![Ana pergunta de um chamado e abre "Por que essa resposta?"](docs/imagens/decisao.png)

**Online: [nexus.juliovianadev.com](https://nexus.juliovianadev.com)** · [contas e senhas para testar](#teste-agora) · [como o deploy funciona](#deploy)

> **Vai apresentar ou avaliar?** O [roteiro de apresentação](docs/APRESENTACAO.md) tem a demonstração passo a passo, com as mensagens prontas e as respostas para as perguntas mais prováveis.

## Sumário

- [Teste agora](#teste-agora)
- [Veja funcionando](#veja-funcionando)
- [A ideia em um minuto](#a-ideia-em-um-minuto)
- [As telas](#as-telas)
- [O que o desafio pede e onde está](#o-que-o-desafio-pede-e-onde-está)
- [Como rodar](#como-rodar)
- [Arquitetura](#arquitetura)
- [Como o agent decide](#como-o-agent-decide)
- [Como garanti a qualidade das decisões](#como-garanti-a-qualidade-das-decisões)
- [Principais trade-offs](#principais-trade-offs)
- [Deploy](#deploy)
- [Próximos passos](#próximos-passos)
- [Banco de dados](#banco-de-dados)

## Teste agora

Abra **[nexus.juliovianadev.com](https://nexus.juliovianadev.com)** (ou `http://localhost:5173`, se estiver [rodando localmente](#como-rodar)) e entre com uma destas contas:

| Pessoa | E-mail | Senha | Papel | O que testar |
| --- | --- | --- | --- | --- |
| Ana Souza | `ana.souza@nexo.com.br` | `nexo123` | Funcionária do Financeiro, Windows 11 | Chamado atrasado, pedido aprovado e reabertura |
| Bruno Tavares | `bruno.tavares@nexo.com.br` | `nexo123` | Funcionário da Logística, Windows 10 | Erro 809 da VPN, com o artigo que vale para ele |
| Carla Mendes | `carla.mendes@nexo.com.br` | `nexo123` | Funcionária de Compras | Privacidade entre funcionários |
| Diego Ramos | `diego.ramos@nexo.com.br` | `nexo123` | Funcionário do Comercial | Caso crítico e transferência |
| Rafael Lima | `rafael.lima@nexo.com.br` | `nexo123` | Analista, Suporte N2 | Console: assumir, responder e encerrar |
| Marina Alves | `marina.alves@nexo.com.br` | `nexo123` | Analista, Suporte N1 | Disputa pela mesma conversa |
| Administrador | `admin@admin.com` | `admin` | Administrador | Agentes e modelos, uso e usuários |

As seis contas de exemplo aceitam **qualquer senha**; `nexo123` é só uma sugestão. O administrador precisa da senha exata. São contas de demonstração, com dados fictícios.

**Um teste de 3 minutos**, com duas janelas (uma normal e uma anônima, porque o login é por navegador):

1. Como **Ana**, escreva `Como está o chamado INC-20311?` e abra **Por que essa resposta?**.
2. Ainda como Ana, escreva `A senha do SAP bloqueou de novo, igual à da semana passada.` O agent propõe reabrir o INC-20150 em vez de criar outro chamado.
3. Saia e entre como **Diego**: `Me mostra o INC-20311, da Ana.` O agent recusa.
4. Ainda como Diego: `O sistema de faturamento caiu e ninguém da minha equipe consegue trabalhar!` Confirme o rascunho.
5. Na outra janela, como **Rafael**, assuma a conversa do Diego e responda. A mensagem chega na hora.
6. Como **administrador**, abra **Uso** e veja as chamadas de ferramentas e os tokens.

Os dados são compartilhados: se outra pessoa já fez o teste, o INC-20150 pode estar reaberto e o resultado muda um pouco.

## A ideia em um minuto

**O modelo propõe, o código decide.** Um modelo de linguagem é bom em entender o que a pessoa quis dizer, mas não deve ser a garantia de uma regra da empresa. Por isso:

| O modelo de linguagem | O código |
| --- | --- |
| Entende a mensagem e o contexto | Calcula prioridade, prazo e atraso |
| Consulta chamados e artigos (só leitura) | Impede chamado duplicado e dado de outra pessoa |
| Propõe uma ação, com confiança e motivo | Exige confirmação antes de gravar |
| Escreve o texto do rascunho | Transfere quando a confiança é baixa ou o caso é crítico |

Se o modelo errar a proposta, as regras do Anexo A continuam valendo. E cada resposta guarda o que foi entendido, a ação, a confiança, o motivo e as regras aplicadas.

## Veja funcionando

Gravações do sistema real, com o modelo `gpt-6-luna`. As prévias rodam aceleradas; **clique em uma delas para abrir o vídeo** em velocidade normal.

### 1. Ana consulta um chamado e vê o motivo da resposta

[![Prévia: Ana escolhe o INC-20311, abre "Por que essa resposta?" e reabre o chamado do SAP](docs/videos/1-ana.gif)](docs/videos/1-ana-consulta-e-transparencia.mp4)

O agent lista os chamados abertos, mostra que o INC-20311 está atrasado e explica a decisão. Depois, propõe **reabrir** o chamado do SAP em vez de criar outro, e só grava quando Ana confirma.
[Assistir ao vídeo (36 s)](docs/videos/1-ana-consulta-e-transparencia.mp4) · [Como o agent decide](#como-o-agent-decide)

### 2. Diego tem um caso crítico e Rafael assume

[![Prévia: à esquerda, a conversa do Diego; à direita, o console do Rafael](docs/videos/2-diego-e-rafael.gif)](docs/videos/2-diego-e-rafael-transferencia.mp4)

À esquerda, Diego; à direita, o console do analista, ao mesmo tempo. O agent recusa mostrar o chamado da Ana, classifica o sistema parado como **crítico** e, depois da confirmação, chama uma pessoa. Rafael assume, e as mensagens chegam na hora dos dois lados.
[Assistir ao vídeo (37 s)](docs/videos/2-diego-e-rafael-transferencia.mp4) · [Quem pode o quê](#quem-pode-o-quê)

### 3. O administrador acompanha o uso

[![Prévia: painéis de agentes, uso e usuários](docs/videos/3-administrador.gif)](docs/videos/3-administrador-uso-e-usuarios.mp4)

Agentes e modelos, chamadas de ferramentas, tokens, tempo, regras aplicadas e a criação de usuários.
[Assistir ao vídeo (17 s)](docs/videos/3-administrador-uso-e-usuarios.mp4) · [Painel de uso](#painel-de-uso)

## As telas

| | |
| --- | --- |
| **Login**<br>![Tela de login](docs/imagens/login.png) | **Rascunho antes de criar**<br>![Rascunho de chamado crítico já confirmado](docs/imagens/rascunho.png) |
| **Console do analista**<br>![Console com conversa aguardando atendente](docs/imagens/console.png) | **Painel de uso**<br>![Chamadas de ferramentas, tokens e tempo](docs/imagens/uso.png) |

O painel de uso, o de [agentes e modelos](docs/imagens/agentes.png) e o de usuários são extras: o desafio não pede.

## O que o desafio pede e onde está

| Pedido | Situação | Onde |
| --- | --- | --- |
| Login com os funcionários de exemplo | Pronto | `modules/auth`, `pages/_public/login` |
| Chat com cards, seleção, rascunho, opções rápidas e limite de 30 mensagens | Pronto | `pages/_assist/atendimento`, `components/assist` |
| Agent que decide a cada mensagem pelas regras do Anexo A | Pronto | `modules/assist/agent`, `modules/assist/domain` |
| Serviço de chamados simulado e separado do agent | Pronto | `modules/ticket` |
| Transferência, com o agent em silêncio | Pronto | `assist-transfer.service.ts`, `assist-turn.service.ts` |
| Console do analista | Pronto | `pages/_assist/console`, `assist-console.service.ts` |
| Visibilidade das decisões | Pronto | "Por que essa resposta?" em cada resposta |
| Conversas e chamados sobrevivem a um reinício | Pronto | Tudo no Postgres |
| TypeScript estrito e Mastra | Pronto | `npm run typecheck:strict`, `mastra-assist-agent.service.ts` |
| Dados do Anexo B | Pronto | `modules/seed/data/service-desk.seed.ts` |
| Deploy (diferencial) | Feito | [nexus.juliovianadev.com](https://nexus.juliovianadev.com) · [`DEPLOY.md`](DEPLOY.md) |

## Como rodar

Requer Docker, Node.js 22.17+ e uma chave da API da OpenAI (ou da Anthropic).

```sh
cp .env.EXAMPLE .env          # preencha OPENAI_API_KEY
docker compose up -d          # Postgres e Redis
npm install
npm run build:packages
npm run db:run:main
npm run seed                  # cria o tenant Nexo com os dados de exemplo
npm run dev                   # API em :8080, interface em http://localhost:5173
```

Se as portas já estiverem em uso, mude no `.env`: `POSTGRES_PORT` e `DB_PORT` (iguais), `REDIS_PORT`, `NEST_PORT` (e as URLs `VITE_*`) e `FRONTEND_PORT`.

No Linux, se o `npm run dev` parar com `ENOSPC: System limit for number of file watchers reached`, aumente o limite do sistema:

```sh
echo fs.inotify.max_user_watches=524288 | sudo tee /etc/sysctl.d/60-inotify.conf && sudo sysctl --system
```

Sem `sudo`, coloque `CHOKIDAR_USEPOLLING=true` no `.env`.

Entre com uma das contas de [Teste agora](#teste-agora); são as mesmas no ambiente local.

### Painel de agentes e modelos

Entre como `admin@admin.com` e o painel abre direto em `/admin/agents`. Lá você:

- cadastra a chave de cada provedor (OpenAI e Anthropic) e testa a conexão. A chave é gravada criptografada e nunca volta para o navegador;
- cria vários agentes e escolhe qual está em uso, cada um com provedor, modelo, esforço, tempo máximo, confiança mínima, mensagens por sessão e instruções extras;
- testa um agente com uma mensagem antes de ativá-lo.

A troca vale a partir da próxima mensagem. As variáveis `AGENT_PROVIDER`, `AGENT_MODEL`, `AGENT_EFFORT`, `AGENT_TIMEOUT_MS` e `AGENT_SESSION_MESSAGE_LIMIT` só definem o primeiro agente criado pela seed. O `eval:agent` usa essas variáveis, não o painel. As instruções extras não mudam as regras do Anexo A, que são aplicadas em código.

### Painel de uso

Em **Uso** (`/admin/usage`), para hoje, 7, 30 ou 90 dias: chamadas de ferramentas (total e por ferramenta), respostas, tokens, tempo, confiança, transferências, falhas, decisões, etapas, regras do Anexo A aplicadas e modelos. Os números saem da decisão já gravada em cada resposta (`assist_messages.decision`, no tenant), sem tabela nova, e não mostram nomes nem mensagens. Os testes do painel e as conversas de exemplo da seed não contam.

A seed pode rodar mais de uma vez. A senha livre vale só para contas marcadas como demonstração e só com `DEMO_LOGIN_ENABLED=true`; administradores nunca entram assim. Quando a senha de uma conta de demonstração é alterada ou redefinida, ela vira uma conta comum e só a senha nova funciona.

```sh
npm test -w @nexo/backend                  # testes, sem banco e sem modelo
npm run typecheck:strict -w @nexo/backend  # TypeScript estrito nos módulos novos
npm run eval:agent -w @nexo/backend        # 16 decisões com o modelo real (gasta tokens)
npm run eval:agent -w @nexo/backend -- gpt-6-luna MEDIUM   # o mesmo, com outro modelo e esforço
```

## Arquitetura

```mermaid
flowchart TB
    subgraph FE["apps/frontend (React + TanStack)"]
        CHAT["Chat do funcionário"]
        CON["Console do analista"]
        ADM["Painéis do administrador"]
    end
    subgraph BE["apps/backend (NestJS)"]
        ASSIST["modules/assist<br/>turno, rascunho, transferência, console"]
        POLICY["domain<br/>regras do Anexo A, funções puras"]
        AGENT["agent<br/>Mastra, atrás de um contrato"]
        TICKET["modules/ticket<br/>sistema de chamados simulado"]
        HELP["modules/help-center<br/>artigos"]
    end
    LLM["OpenAI ou Anthropic"]
    DB[("Postgres")]
    CHAT <-->|HTTP + socket| ASSIST
    CON <-->|HTTP + socket| ASSIST
    ADM -->|HTTP| ASSIST
    ASSIST --> AGENT --> LLM
    ASSIST --> POLICY
    ASSIST --> TICKET
    ASSIST --> HELP
    ASSIST & TICKET & HELP --> DB
```

O socket só avisa que algo mudou; os dados sempre vêm por HTTP. `packages/types` guarda as entidades, requests, responses e eventos que o frontend e o backend compartilham. No frontend, o caminho é sempre `pages → components → hooks/query → hooks/action → api.ts`.

- **Estado no Postgres**: conversas, mensagens, rascunhos e a trilha de cada decisão. Reiniciar o servidor não perde nada.
- **Chamados separados do agent**: o módulo tem dados e regras próprios e simula latência e quedas. O client tenta de novo por cerca de 3 segundos e só então avisa o funcionário.
- **Tempo real**: o socket avisa que algo mudou; os dados sempre vêm da API autorizada.
- **Provedor de LLM**: OpenAI, via Mastra. O padrão do `.env.EXAMPLE` é `gpt-6.2-sol` com esforço `low`; as avaliações abaixo foram feitas com `gpt-6-luna` e esforço médio. Escolhi pela saída estruturada por schema, pelo uso de ferramentas e pelo custo; as regras fixas não dependem do modelo. Provedor e modelo mudam no painel, sem reiniciar. O que é específico de cada provedor fica em `agent/assist-model.factory.ts` e `agent/assist-model.catalog.ts`.

### Um único tenant

A base do projeto já separava os dados em schema **main** e schemas de **tenant**. Mantive essa separação, mas o Nexo Assist **não funciona como um SaaS multitenant**: existe um só tenant, a empresa Nexo, e todas as pessoas acessam esse mesmo tenant.

| Schema (mesmo banco Postgres) | O que guarda |
| --- | --- |
| **main** (`public`) | Contas de login (`users`), o registro do tenant e o vínculo entre os dois |
| **tenant** (`tenant_<uuid>`) | Tudo do service desk: funcionários, artigos, chamados, conversas, mensagens, rascunhos, agentes e chaves dos provedores |
| `tenant_template` | Sem dados; é a base que a seed usa para criar o schema do tenant |

- **Quem cria**: a seed cria o tenant uma vez, e rodar de novo reutiliza o mesmo. Nenhuma tela ou rota cria tenants ou troca de tenant.
- **Quem entra depois**: o administrador cria as pessoas em **Usuários** (`/admin/users`). O login (main), o vínculo e o cadastro de funcionário (tenant) são criados juntos, sempre no tenant Nexo. Não existe cadastro público.
- **Como a API escolhe o schema**: pelo token de login, que identifica o usuário e o tenant dele. O navegador nunca envia o tenant.
- **Por que manter dois schemas**: login e dados do service desk ficam separados, e o código segue o padrão que já existia. O custo é um passo a mais nas migrações.

### Quem pode o quê

| | Funcionário | Analista | Administrador |
| --- | --- | --- | --- |
| Conversar com o agent e confirmar rascunhos | Só na própria conversa | Não usa pela interface | Não |
| Ver chamados | Só os próprios | Os do funcionário da conversa | Não |
| Console: ver, assumir e responder conversas | Não | Sim | Não |
| Painel de agentes, modelos e chaves | Não | Não | Sim |
| Painel de uso do agent | Não | Não | Sim |
| Criar, desativar e reativar usuários; redefinir a senha deles | Não | Não | Sim |
| Alterar a própria senha | Em **Meu perfil** | No botão de chave do console | No menu do topo |

Estar no mesmo tenant não dá acesso aos dados dos outros. A API confere em três camadas, sem depender da interface:

1. **Login**: `AuthGuard('jwt')` em todas as rotas, menos `/auth/login` e `/ping` (e a documentação em `/api`). Sem token válido, 401. A conta é conferida no banco a cada requisição: quem foi desativado ou teve a senha trocada recebe 401 na hora.
2. **Papel**: `RolesGuard` com `@Roles(ADMIN)` no painel; `requireEmployee` e `requireAnalyst` nos serviços, pelo cadastro de funcionários do tenant. Sem permissão, 403.
3. **Dono**: a conversa ou o chamado de outro funcionário responde 404, como se não existisse. Só o analista que assumiu responde, devolve ou encerra; para outro analista, 409.

No frontend, o TanStack Router repete essa proteção para a navegação:

- **Só administradores**: tudo dentro de `pages/_authenticated/_admin/` passa pelo `beforeLoad` de `_admin.tsx`, que usa o papel devolvido pela API. Os outros vão para `/sem-acesso`.
- **Sessão encerrada**: qualquer 401 (menos o do próprio login) chama `endSession`, que limpa o cache do React Query e o `localStorage` e abre o login. O botão **Sair** faz o mesmo.
- **Desativar um analista**: as conversas que a pessoa atendia voltam para a fila, para outro analista assumir.

## Como o agent decide

```mermaid
sequenceDiagram
    actor F as Funcionário
    participant T as Turno (assist)
    participant M as Modelo
    participant R as Regras (Anexo A)
    participant C as Chamados
    F->>T: mensagem
    T->>M: mensagem, histórico e contexto
    M->>T: pede chamados e artigos (só leitura)
    T-->>M: só os dados deste funcionário
    M->>T: decisão estruturada
    T->>R: valida a proposta
    R-->>T: aceita, corrige ou transfere
    T-->>F: resposta, passos e motivo
    F->>T: confirma o rascunho
    T->>C: só agora grava
```

1. O modelo recebe a mensagem, o histórico recente e o contexto (sistema operacional, chamado em foco, rascunho pendente). Ele tem **duas ferramentas, ambas só de leitura**: consultar os chamados do funcionário logado e buscar artigos.
2. Ele devolve uma **decisão estruturada**: o que entendeu, ação, confiança, motivo e os dados da ação. Não devolve texto solto.
3. `applyAssistPolicy` aplica o Anexo A em código e pode mudar a decisão:

| Regra | O que o código faz |
| --- | --- |
| Confirmação | Nada é criado ou alterado sem um rascunho confirmado. Confirmar por texto exige um "sim" claro |
| Prioridade | Calculada pelo impacto e por quem é afetado, não escolhida pelo modelo |
| Sem duplicados | Problema parecido com chamado aberto vira atualização; com um resolvido há até 7 dias, reabertura |
| Dados obrigatórios | Sem título, descrição ou afetados, o agent pergunta |
| Baixa confiança | Abaixo de 50% (ajustável no painel) transfere; perguntas seguidas têm limite |
| Privacidade | O modelo só vê chamados do próprio funcionário, e um número de outra pessoa recebe "não encontrei" |
| Caso crítico | Depois de confirmado, um analista é chamado na hora |
| Atraso | Mostra o prazo vencido e oferece um analista |

4. A tela mostra os passos **que realmente aconteceram** e, em "Por que essa resposta?", o entendimento, a ação, a confiança, o motivo, as fontes, as regras aplicadas (inclusive quando mudaram a proposta do modelo), o tempo e os tokens.

## Como garanti a qualidade das decisões

- **Testes das regras**: prioridade, prazos em horas úteis, duplicados, reabertura, privacidade, confirmação e transferência.
- **Testes de fluxo**: agent em silêncio com analista, limite de 30 mensagens, disputa entre analistas, modelo fora do ar e sistema de chamados fora do ar.
- **Avaliação com o modelo**: `eval:agent` roda 16 casos (artigo que não vale para o Windows do funcionário, mensagem vaga, pedido do chamado de outra pessoa, tentativa de mudar as regras, assunto de RH) com as mesmas regras de produção.

> Última execução (31/12/2026, `gpt-6-luna`, esforço médio): **16 de 16**. A primeira deu 13 de 16. Dois casos eram do agent: transferia direto uma equipe parada e um chamado atrasado, em vez de registrar antes; as instruções foram corrigidas. O terceiro era do teste, que dependia da hora em que rodava. São poucos casos, com só duas execuções depois da correção (as duas 16 de 16): servem para pegar regressões, não para medir a taxa de acerto.

## Principais trade-offs

- **Sem streaming de texto.** A resposta só aparece depois de passar pelas regras; mostrar antes poderia exibir algo que seria corrigido. Os passos aparecem ao vivo.
- **O turno roda dentro da requisição HTTP**, sem fila. É mais simples; uma trava no banco impede dois turnos ao mesmo tempo e expira em 2 minutos se o servidor cair.
- **Busca de artigos por palavras**, sem embeddings. Basta para uma dezena de artigos; não escala para centenas.
- **Sessão** é um período sem pausa de 4 horas. A conversa continua, só o contador zera. Falar com um analista funciona mesmo no limite.
- **Horas úteis sem feriados**: segunda a sexta, 8h às 18h, horário de Brasília.
- **Só o analista que assumiu** devolve, responde ou encerra. Encerrar a conversa não resolve o chamado.
- **Os números da tela de login** (8 s, 72%, 6 analistas) são texto do design, não métricas.
- **Esqueci a senha**: não há recuperação automática. Cada pessoa troca a própria senha e o administrador pode redefinir.
- O console mostra se há conexão com o servidor, não a presença do funcionário nem "digitando…".

## Deploy

A versão online roda em um servidor Linux próprio, com Docker Compose e HTTPS. A cada push em `main` que muda o código, o GitHub Actions:

1. confere os tipos e roda os testes do backend; se algo falhar, nada é publicado;
2. monta as imagens da API e do site e as envia para o GitHub Container Registry;
3. manda o servidor trocar os containers, sem mexer no banco;
4. avisa o resultado no Discord.

**Chaves**: a da OpenAI fica só no servidor, fora do git e das imagens, e nunca chega ao navegador. Banco, Redis e API não têm porta aberta para a internet.

**Abuso e custo**: o login aceita cerca de 10 tentativas por minuto por endereço, cada sessão tem até 30 mensagens e cada resposta tem tempo máximo. Ainda falta um teto diário de gasto na aplicação; está nos próximos passos.

O passo a passo, os secrets e como recriar os dados estão em [`DEPLOY.md`](DEPLOY.md).

## Próximos passos

Em ordem de prioridade. Nada desta lista está pronto.

### 1. Segurança e custo

- Teto diário de mensagens e de tokens por pessoa e para a empresa, com aviso ao administrador.
- Login corporativo (SSO) no lugar das contas de demonstração, e recuperação de senha.
- Registro de quem alterou agentes, chaves e usuários.

### 2. Qualidade das decisões

- Rodar o `eval:agent` no CI quando as instruções ou o modelo mudarem, com mais casos e conversas de vários turnos.
- Botão "isso ajudou?" em cada resposta, para transformar os erros reais em novos casos de avaliação.
- Comparar a confiança declarada com o acerto e calibrar o corte de 50%.

### 3. Operação do service desk

- Trocar o serviço de chamados simulado por uma ferramenta real. Ele já fica atrás de um módulo próprio, então o agent não muda.
- Notificar o analista fora da tela quando chega um caso crítico.
- Presença, "digitando…" e anexos, como a foto de um erro.
- Feriados no cálculo de prazo.
- Editar usuários e criar outros administradores pelo painel.

### 4. Escala e manutenção

- Busca semântica na central de ajuda, quando houver centenas de artigos.
- Fila para os turnos do agent, fora da requisição HTTP.
- Testes de ponta a ponta versionados, rodando antes do deploy.
- Backup automático do banco online e alerta quando o site cair.
- No painel de uso: custo por conversa e casos resolvidos sem analista. Esses dados também substituiriam os números fixos da tela de login.

## Banco de dados

As migrações ficam em `apps/backend/src/infra/postgres-databases/{main,tenant}/migrations`. O que vai em cada schema está em [Um único tenant](#um-único-tenant).

| Comando | O que faz |
| --- | --- |
| `npm run db:run:main` | Aplica as migrações do main |
| `npm run seed` | Cria o tenant Nexo, aplica as migrações dele e grava os dados de exemplo |
| `npm run db:run:tenant` | Aplica novas migrações no tenant e no `tenant_template` |
| `npm run db:generate:main` / `db:generate:tenant:all` | Cria uma migração em branco |

Os comandos do monorepo (build, testes, cache do Nx) estão em `NX.md`.
