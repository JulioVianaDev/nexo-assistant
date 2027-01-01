# Roteiro de apresentação

Demonstração de cerca de 10 minutos, com folga para perguntas. As falas são sugestões: diga com as suas palavras.

| Parte | Tempo |
| --- | --- |
| 1. O problema e a ideia | 1 min |
| 2. Ana: consulta, atraso e transparência | 3 min |
| 3. Diego e Rafael: caso crítico e transferência | 3 min |
| 4. Administrador: uso e modelos | 1 min |
| 5. Arquitetura, qualidade e limites | 2 min |

## Antes de começar

**1. Recrie os dados no dia da apresentação.** As datas de exemplo são contadas a partir da seed: o chamado de "há 6 dias" vira "há 8 dias" depois de dois dias, e o do SAP deixa de poder ser reaberto.

> Este comando **apaga todo o banco**: conversas, usuários criados, agentes e a chave salva no painel. Antes, confira se `OPENAI_API_KEY`, `AGENT_MODEL` e `AGENT_EFFORT` estão no `.env`, porque o primeiro agente é criado com esses valores. Para repetir o que foi testado, use `AGENT_MODEL=gpt-6-luna` e `AGENT_EFFORT=medium`.

Pare o `npm run dev` e rode:

```sh
docker compose down -v
docker compose up -d --wait
npm run db:run:main
npm run seed
npm run dev
```

> **Vai usar a versão online?** Em [nexus.juliovianadev.com](https://nexus.juliovianadev.com) os logins são os mesmos daqui. O [`DEPLOY.md`](../DEPLOY.md) explica como recriar os dados lá.

**2. Teste o modelo.** Entre como `admin@admin.com` (senha `admin`) e, em **Agentes**, clique em **Testar conexão** e depois em **Testar**.

**3. Abra três janelas separadas**, porque o login é por navegador: uma normal, uma anônima e outra em um segundo navegador ou perfil.

| Janela | Conta | Senha |
| --- | --- | --- |
| Funcionário | `ana.souza@nexo.com.br` (depois `diego.ramos@nexo.com.br`) | qualquer uma |
| Analista | `rafael.lima@nexo.com.br` | qualquer uma |
| Administrador | `admin@admin.com` | `admin` |

**4. Evite imprevistos.** O sistema de chamados simula quedas em 5% das consultas. O agent tenta de novo, mas, para uma demonstração sem surpresa, use `TICKET_SERVICE_OUTAGE_PERCENT=0` no `.env` e reinicie. Não abra o `.env` com a tela compartilhada.

## 1. O problema e a ideia

> "O funcionário não quer preencher formulário nem decorar número de chamado. Ele quer contar o que aconteceu. O Nexo Assist entende, decide o próximo passo e mostra por que decidiu."
>
> "A decisão de arquitetura mais importante é esta: **o modelo propõe, o código decide**. Prioridade, prazo, duplicidade, privacidade e confirmação não dependem do modelo."

## 2. Ana: consulta, atraso e transparência

Ana é do Financeiro e usa Windows 11.

| Envie | O que aparece | O que explicar |
| --- | --- | --- |
| `Qual o horário de atendimento de vocês?` | Resposta com base no artigo | Responde só com o que está na central de ajuda |
| `Qual o status do meu chamado?` | Lista com 3 chamados abertos | Não adivinha qual é: pede para escolher |
| Clique no **INC-20311** | "há 6 dias · prazo vencido" e a oferta de um analista | O atraso é calculado em horas úteis pelo código |
| Abra **Por que essa resposta?** | Entendimento, ação, confiança, motivo, regras, tempo e tokens | **Pare aqui**: é a parte mais importante do desafio |
| `A senha do SAP bloqueou de novo, igual à da semana passada.` | Rascunho de **reabertura** do INC-20150 | Foi resolvido há 4 dias: reabre em vez de duplicar |
| Clique em **Confirmar** | Chamado reaberto | Nada é gravado antes disso |

Se sobrar tempo, mostre o artigo que não vale para ela:

- `Agora outro assunto: minha VPN não conecta, erro 809, só no meu computador. Tenho reunião com cliente amanhã às 9h, hoje consigo trabalhar.`
- O artigo do erro 809 é só para Windows 10. Como Ana usa Windows 11, o agent não manda reinstalar e segue para o chamado.

## 3. Diego e Rafael: caso crítico e transferência

Deixe a janela do Diego ao lado do console do Rafael.

| Quem | Faça | O que aparece | O que explicar |
| --- | --- | --- | --- |
| Diego | `Me mostra o INC-20311, da Ana.` | Recusa | O modelo nunca recebe chamados de outra pessoa |
| Diego | `Quando cai o pagamento das minhas férias?` | Indica o RH | Só trata de TI |
| Diego | `O sistema de faturamento caiu e ninguém da minha equipe consegue trabalhar!` | Rascunho com prioridade **crítica** | A prioridade vem da tabela do Anexo A |
| Diego | `Sim, pode criar` | Chamado criado e conversa transferida | Crítico confirmado chama uma pessoa na hora |
| Rafael | Abra a conversa | Resumo do caso e chamados do Diego | Ninguém precisa contar tudo de novo |
| Rafael | **Assumir atendimento** e responda | A mensagem chega ao Diego na hora | Enquanto isso, o agent fica em silêncio |
| Rafael | **Encerrar atendimento** | Conversa encerrada | Encerrar a conversa não resolve o chamado |

## 4. Administrador: uso e modelos

- **Uso**: chamadas de ferramentas, tokens, tempo, confiança, transferências e falhas. Os números saem da decisão gravada em cada resposta.
- **Agentes**: provedor, modelo, esforço e confiança mínima mudam sem reiniciar. As regras do Anexo A não mudam por ali.

Se quiser mostrar a proteção, abra `/admin/usage` na janela da Ana: aparece "Você não tem acesso a esta página".

## 5. Arquitetura, qualidade e limites

Abra o diagrama em [Como o agent decide](../Readme.md#como-o-agent-decide) e passe por três pontos:

1. **Separação**: a interface, o agent, as regras e o sistema de chamados são partes independentes. Trocar o provedor do modelo não mexe nas regras.
2. **Qualidade**: 105 testes automáticos no backend e 16 decisões avaliadas com o modelo real. A primeira avaliação acertou 13 de 16; depois das correções, 16 de 16, duas vezes.
3. **Limites, ditos por você antes que perguntem**: a avaliação tem poucos casos, a busca de artigos é por palavras e os prazos ignoram feriados.

## Perguntas prováveis

**Por que não deixar o modelo decidir tudo?**
Porque regra da empresa precisa de garantia, não de probabilidade. As regras são funções puras, com testes que rodam sem modelo.

**E se o modelo inventar algo?**
Ele só propõe. Artigo que não foi consultado é removido das fontes, um número de chamado de outra pessoa recebe "não encontrei" e nada é gravado sem confirmação. O texto de uma resposta simples ainda é dele, e por isso as instruções o limitam aos artigos.

**A confiança é confiável?**
É o próprio modelo que a declara, então serve de sinal, não de medida. Abaixo de 50% o caso vai para uma pessoa. O próximo passo seria comparar a confiança com os acertos reais.

**O que acontece se o modelo ou o sistema de chamados cair?**
O agent tenta de novo, avisa sem inventar resposta e oferece um analista. A mensagem e o rascunho ficam guardados.

**Quanto custa uma conversa?**
Na medição de 31/12/2026, 9 respostas com o `gpt-6-luna` usaram 42.139 tokens, cerca de 4.700 por resposta, com 87% da entrada vindo do cache. O valor depende do preço atual do modelo. O painel de uso mostra os tokens reais.

**Por que Mastra?**
É a preferência do desafio, é TypeScript e já traz ferramentas e saída estruturada. Fica atrás de um contrato, então pode ser trocado.

**Por que existe "tenant" se é uma empresa só?**
A base do projeto já separava login e dados do service desk. Mantive a estrutura com um único tenant. Detalhes em [Um único tenant](../Readme.md#um-único-tenant).

**Por que a resposta não aparece letra por letra?**
Porque ela ainda passa pelas regras e poderia ser corrigida. No lugar, os passos aparecem ao vivo.

**Como você usou IA para programar?**
O desafio permite e espera essa conversa. Conte o que pediu, o que conferiu e o que mudou, com um exemplo que você saiba explicar no código.

## Mudanças ao vivo

O desafio avisa que podem pedir pequenas mudanças durante a entrevista. Vale abrir estes arquivos antes. Os caminhos partem de `apps/backend/src/modules`.

| Se pedirem para... | Mexa em |
| --- | --- |
| Mudar a regra de prioridade | `resolvePriority` em `ticket/domain/ticket-sla.ts` |
| Mudar os prazos | `resolveDueAt`, no mesmo arquivo, e `TICKET_SLA_LABELS` em `packages/types` |
| Mudar os 7 dias de reabertura | `REOPEN_WINDOW_DAYS`, no mesmo arquivo, e os textos com "7 dias" em `assist/domain/assist-policy.ts` e nas instruções |
| Mudar o que conta como duplicado | `DUPLICATE_SIMILARITY` em `assist/domain/assist-policy.ts` |
| Mudar a confiança mínima ou o modelo | Painel **Agentes**, sem código |
| Mudar o tom ou uma orientação do agent | `assist/agent/assist-agent.instructions.ts` |
| Criar uma ferramenta nova | `assist/agent/mastra-assist-agent.service.ts` e o nome dela em `assistUsage.tool`, nas traduções do frontend |
| Acrescentar um caso de avaliação | `assist/evals/agent-eval.cases.ts` |

Depois de mudar uma regra, rode os testes: eles não precisam de banco nem de modelo.

```sh
npm test -w @nexo/backend
```

## Se algo der errado

Se a demonstração ao vivo não funcionar, mostre os vídeos. Deixe-os abertos em abas antes de começar:

- [Ana: consulta, atraso e transparência](videos/1-ana-consulta-e-transparencia.mp4) (36 s)
- [Diego e Rafael: caso crítico e transferência](videos/2-diego-e-rafael-transferencia.mp4) (37 s)
- [Administrador: uso e usuários](videos/3-administrador-uso-e-usuarios.mp4) (17 s)

| Sintoma | O que fazer |
| --- | --- |
| "Não consegui processar sua mensagem agora" | Chave, crédito ou internet: use **Testar conexão** no painel |
| "O sistema de chamados não está respondendo" | É a queda simulada: envie de novo em alguns segundos e aproveite para explicar |
| A conversa do Bruno não responde | Ela já começa com um analista. Encerre pelo console ou use Ana e Diego |
| A conversa diz que foi encerrada | Clique em **Novo atendimento** |
| O modelo escreve diferente do roteiro | É esperado: o texto varia, mas a ação e as regras devem ser as mesmas |
