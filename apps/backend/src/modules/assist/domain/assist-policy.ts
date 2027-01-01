import type {
  AssistAction,
  AssistDraftKind,
  AssistTransferReason,
  IAssistDraftEntity,
  IAssistDraftPayload,
  IAssistPolicyNote,
} from '@global-types/entities/assist-conversation.entity-type';
import {
  ITicketView,
  TICKET_PRIORITY_LABELS,
  TICKET_SLA_LABELS,
  TicketPriority,
} from '@global-types/entities/ticket.entity-type';
import { textSimilarity } from 'src/modules/common/text-similarity';
import { resolvePriority } from 'src/modules/ticket/domain/ticket-sla';
import type { AssistDecision } from './assist-decision';

export const MAX_CONSECUTIVE_QUESTIONS = 3;
const DUPLICATE_SIMILARITY = 0.5;
const MAX_OPTIONS = 4;
const DAY_MS = 24 * 60 * 60 * 1000;

export const TALK_TO_ANALYST_OPTION = 'Falar com um analista';
const ANOTHER_PROBLEM_OPTION = 'É outro problema';

/** Actions that can only be judged with the employee's tickets at hand. */
export const ACTIONS_THAT_NEED_TICKETS: readonly AssistAction[] = [
  'LISTAR_CHAMADOS',
  'MOSTRAR_CHAMADO',
  'RASCUNHO_NOVO',
  'RASCUNHO_ATUALIZACAO',
  'RASCUNHO_REABERTURA',
];

export interface AssistPolicyContext {
  message: string;
  /** Tickets of this employee only. */
  tickets: ITicketView[];
  pendingDraft: IAssistDraftEntity | null;
  /** Questions the agent asked in a row before this message. */
  consecutiveQuestions: number;
  consultedArticleCodes: string[];
  /** From 0 to 1. Below it, the case goes to an analyst. */
  minConfidence: number;
  now: Date;
}

export interface AssistOutcome {
  action: AssistAction;
  reply: string;
  question: string | null;
  options: string[];
  ticket: ITicketView | null;
  tickets: ITicketView[];
  draft: {
    kind: AssistDraftKind;
    ticketNumber: string | null;
    payload: IAssistDraftPayload;
  } | null;
  transfer: { reason: AssistTransferReason; summary: string } | null;
  articleCodes: string[];
  notes: IAssistPolicyNote[];
}

/**
 * Turns the model proposal into what will really happen. Pure on purpose:
 * every rule of Anexo A that must never depend on the model is tested here.
 */
export function applyAssistPolicy(
  decision: AssistDecision,
  context: AssistPolicyContext,
): AssistOutcome {
  const outcome: AssistOutcome = {
    action: decision.action,
    reply: decision.reply.trim(),
    question: null,
    options: [],
    ticket: null,
    tickets: [],
    draft: null,
    transfer: null,
    articleCodes: [],
    notes: [],
  };

  if (shouldEscalate(decision, context, outcome)) return outcome;

  switch (decision.action) {
    case 'RESPONDER':
    case 'FORA_DO_ESCOPO':
      return answer(decision, context, outcome);
    case 'PERGUNTAR':
      return ask(
        outcome,
        decision.question?.trim() || 'Pode me dar mais detalhes?',
        decision.options,
      );
    case 'LISTAR_CHAMADOS':
      return listTickets(context, outcome);
    case 'MOSTRAR_CHAMADO':
      return showTicket(decision, context, outcome);
    case 'RASCUNHO_NOVO':
      return draftNew(decision, context, outcome);
    case 'RASCUNHO_ATUALIZACAO':
    case 'RASCUNHO_REABERTURA':
      return draftOnExisting(decision, context, outcome);
    case 'CONFIRMAR_RASCUNHO':
      return confirmDraft(context, outcome);
    case 'CANCELAR_RASCUNHO':
      return cancelDraft(context, outcome);
    case 'TRANSFERIR':
      return transfer(
        outcome,
        decision.transferReason ?? 'PEDIDO_DO_FUNCIONARIO',
        decision.transferSummary?.trim() || decision.understanding,
      );
  }
}

function shouldEscalate(
  decision: AssistDecision,
  context: AssistPolicyContext,
  outcome: AssistOutcome,
): boolean {
  const confidence = normalizeConfidence(decision.confidence);
  if (confidence >= context.minConfidence) return false;

  // Asking is the right reaction to doubt, but not forever.
  const mayKeepAsking =
    decision.action === 'PERGUNTAR' &&
    context.consecutiveQuestions < MAX_CONSECUTIVE_QUESTIONS;
  const harmless: AssistAction[] = [
    'TRANSFERIR',
    'FORA_DO_ESCOPO',
    'CANCELAR_RASCUNHO',
  ];
  if (mayKeepAsking || harmless.includes(decision.action))
    return false;

  note(
    outcome,
    'Baixa confiança',
    `Confiança de ${Math.round(confidence * 100)}%, abaixo do mínimo de ${Math.round(context.minConfidence * 100)}%: o caso vai para um analista.`,
  );
  outcome.reply = 'Não tenho segurança para resolver isso sozinho.';
  transfer(
    outcome,
    'BAIXA_CONFIANCA',
    decision.transferSummary?.trim() || decision.understanding,
  );
  return true;
}

function answer(
  decision: AssistDecision,
  context: AssistPolicyContext,
  outcome: AssistOutcome,
): AssistOutcome {
  outcome.articleCodes = decision.articleCodes.filter((code) =>
    context.consultedArticleCodes.includes(code),
  );
  if (outcome.articleCodes.length < decision.articleCodes.length) {
    note(
      outcome,
      'Fonte não consultada',
      'O modelo citou um artigo que não leu nesta conversa; a citação foi removida.',
    );
  }
  outcome.options = cleanOptions(decision.options);
  return outcome;
}

function listTickets(
  context: AssistPolicyContext,
  outcome: AssistOutcome,
  question = 'Sobre qual deles quer saber?',
): AssistOutcome {
  const open = openTickets(context);
  if (open.length === 0) {
    outcome.action = 'RESPONDER';
    outcome.reply =
      'Você não tem chamados abertos. Se algo não está funcionando, me conte o que acontece.';
    return outcome;
  }
  if (open.length === 1)
    return presentTicket(open[0], context, outcome);
  outcome.tickets = open;
  // Counted here: the model may miscount what the list shows.
  outcome.reply = `Você tem ${open.length} chamados abertos. ${question}`;
  return outcome;
}

function showTicket(
  decision: AssistDecision,
  context: AssistPolicyContext,
  outcome: AssistOutcome,
): AssistOutcome {
  if (!decision.ticketNumber) {
    outcome.action = 'LISTAR_CHAMADOS';
    return listTickets(context, outcome);
  }
  const ticket = findTicket(context, decision.ticketNumber);
  if (!ticket) return ticketNotFound(decision.ticketNumber, outcome);
  return presentTicket(ticket, context, outcome);
}

function presentTicket(
  ticket: ITicketView,
  context: AssistPolicyContext,
  outcome: AssistOutcome,
): AssistOutcome {
  outcome.action = 'MOSTRAR_CHAMADO';
  outcome.ticket = ticket;
  if (!ticket.overdue) {
    outcome.reply ||= `O chamado ${ticket.number} está dentro do prazo.`;
    return outcome;
  }
  const since = new Date(
    ticket.lastSupportUpdateAt ?? ticket.createdAt,
  );
  outcome.reply = `Está sem atualização ${elapsed(since, context.now)}, acima do prazo de ${TICKET_SLA_LABELS[ticket.priority]} para prioridade ${TICKET_PRIORITY_LABELS[ticket.priority].toLowerCase()}. Quer que eu chame um analista?`;
  outcome.options = [
    TALK_TO_ANALYST_OPTION,
    'Adicionar informação',
    'Não, obrigado',
  ];
  note(
    outcome,
    'Chamado atrasado',
    `O prazo do ${ticket.number} venceu; o atraso é calculado pelo sistema, não pelo modelo.`,
  );
  return outcome;
}

function draftNew(
  decision: AssistDecision,
  context: AssistPolicyContext,
  outcome: AssistOutcome,
): AssistOutcome {
  const draft = decision.draft;
  if (!draft || !draft.title.trim() || !draft.description.trim()) {
    note(
      outcome,
      'Dados obrigatórios',
      'Faltou título ou descrição para abrir o chamado.',
    );
    outcome.reply = '';
    return ask(
      outcome,
      'O que está acontecendo e desde quando? Se aparecer uma mensagem de erro, copie aqui.',
      [],
    );
  }

  const text = `${draft.title} ${draft.description}`;
  const similar = context.tickets.find(
    (ticket) =>
      (ticket.status !== 'RESOLVIDO' || ticket.canReopen) &&
      ticket.category === draft.category &&
      !decision.distinctFromTickets.includes(ticket.number) &&
      textSimilarity(ticket.title, text) >= DUPLICATE_SIMILARITY,
  );
  if (similar) {
    const reopening = similar.status === 'RESOLVIDO';
    note(
      outcome,
      'Sem duplicados',
      `Já existe o ${similar.number} sobre o mesmo problema, então ${reopening ? 'ele será reaberto' : 'ele será atualizado'} em vez de abrir outro.`,
    );
    outcome.reply = reopening
      ? `O ${similar.number} sobre esse problema foi resolvido há pouco. Posso reabrir com esta informação:`
      : `Você já tem o ${similar.number} aberto sobre esse problema. Posso atualizar com esta informação:`;
    outcome.options = [ANOTHER_PROBLEM_OPTION];
    return existingDraft(similar, draft.description, outcome);
  }

  // A request concerns whoever asks; for an incident the reach sets priority.
  const affected =
    draft.affected ?? (draft.type === 'REQ' ? 'SOMENTE_EU' : null);
  if (!affected) {
    note(
      outcome,
      'Dados obrigatórios',
      'Quem é afetado define a prioridade e ainda não foi informado.',
    );
    return ask(outcome, 'Quem está sendo afetado?', [
      'Só eu',
      'Minha equipe',
      'Toda a empresa',
      'Não sei',
    ]);
  }

  const priority = resolvePriority({
    impact: draft.impact,
    sameDayCommitment: draft.sameDayCommitment,
    affected,
  });
  note(
    outcome,
    'Prioridade pela tabela',
    `Impacto e urgência informados resultam em prioridade ${TICKET_PRIORITY_LABELS[priority].toLowerCase()}, com resposta em até ${TICKET_SLA_LABELS[priority]}.`,
  );
  if (priority === 'CRITICA') {
    note(
      outcome,
      'Caso crítico',
      'Assim que o chamado for confirmado, um analista é acionado.',
    );
  }
  outcome.draft = {
    kind: 'CREATE',
    ticketNumber: null,
    payload: {
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      affected,
      priority,
      updateText: null,
    },
  };
  outcome.reply = `Coloquei prioridade ${TICKET_PRIORITY_LABELS[priority].toLowerCase()} ${priorityReason(priority, draft.sameDayCommitment)}: a resposta chega em até ${TICKET_SLA_LABELS[priority]}. Confira antes de eu criar:`;
  return outcome;
}

function priorityReason(
  priority: TicketPriority,
  sameDayCommitment: boolean,
): string {
  switch (priority) {
    case 'CRITICA':
      return 'porque o problema para mais de uma pessoa';
    case 'ALTA':
      return sameDayCommitment
        ? 'por causa do seu compromisso de hoje'
        : 'porque o problema impede seu trabalho';
    case 'MEDIA':
      return 'porque atrapalha, mas não impede o trabalho';
    case 'BAIXA':
      return 'porque é um pedido sem urgência';
  }
}

function draftOnExisting(
  decision: AssistDecision,
  context: AssistPolicyContext,
  outcome: AssistOutcome,
): AssistOutcome {
  if (!decision.ticketNumber) {
    outcome.reply = '';
    const open = openTickets(context);
    if (open.length !== 1) {
      outcome.action = 'LISTAR_CHAMADOS';
      return listTickets(
        context,
        outcome,
        'Em qual deles devo incluir essa informação?',
      );
    }
  }
  const ticket = decision.ticketNumber
    ? findTicket(context, decision.ticketNumber)
    : openTickets(context)[0];
  if (!ticket) {
    return ticketNotFound(decision.ticketNumber ?? '', outcome);
  }

  if (ticket.status === 'RESOLVIDO' && !ticket.canReopen) {
    note(
      outcome,
      'Prazo de reabertura',
      `O ${ticket.number} foi resolvido há mais de 7 dias e não pode ser reaberto.`,
    );
    outcome.reply = `O ${ticket.number} foi resolvido há mais de 7 dias, então não dá para reabrir.`;
    return ask(outcome, 'Quer que eu abra um novo chamado?', [
      'Sim, abrir um novo',
      'Não, obrigado',
    ]);
  }

  const text = decision.updateText?.trim();
  if (!text) {
    outcome.reply = '';
    return ask(
      outcome,
      `O que você quer acrescentar ao ${ticket.number}?`,
      [],
    );
  }
  if (!outcome.reply) {
    outcome.reply = 'Confira antes de eu registrar:';
  }
  return existingDraft(ticket, text, outcome);
}

function existingDraft(
  ticket: ITicketView,
  updateText: string,
  outcome: AssistOutcome,
): AssistOutcome {
  const reopening = ticket.status === 'RESOLVIDO';
  outcome.action = reopening
    ? 'RASCUNHO_REABERTURA'
    : 'RASCUNHO_ATUALIZACAO';
  outcome.draft = {
    kind: reopening ? 'REOPEN' : 'UPDATE',
    ticketNumber: ticket.number,
    payload: {
      type: ticket.type,
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
      affected: ticket.affected,
      priority: ticket.priority,
      impact: 'SEM_IMPACTO',
      sameDayCommitment: false,
      updateText,
    },
  };
  if (ticket.overdue) {
    note(
      outcome,
      'Chamado atrasado',
      `O prazo do ${ticket.number} venceu: além de registrar a informação, dá para falar com um analista.`,
    );
    outcome.options = cleanOptions([
      ...outcome.options,
      TALK_TO_ANALYST_OPTION,
    ]);
  }
  return outcome;
}

function confirmDraft(
  context: AssistPolicyContext,
  outcome: AssistOutcome,
): AssistOutcome {
  if (!context.pendingDraft) {
    note(
      outcome,
      'Confirmação sem rascunho',
      'Não há rascunho pendente; nada foi executado.',
    );
    outcome.action = 'RESPONDER';
    outcome.reply =
      'Não há nada aguardando confirmação. Me conte o que você precisa.';
    return outcome;
  }
  if (!isExplicitConfirmation(context.message)) {
    note(
      outcome,
      'Confirmação explícita',
      'A mensagem não confirma o rascunho com clareza; nada foi executado.',
    );
    outcome.reply = '';
    return ask(
      outcome,
      `Posso seguir com o rascunho D-${context.pendingDraft.code}?`,
      ['Sim, pode seguir', 'Não, cancelar'],
    );
  }
  return outcome;
}

function cancelDraft(
  context: AssistPolicyContext,
  outcome: AssistOutcome,
): AssistOutcome {
  if (!context.pendingDraft) outcome.action = 'RESPONDER';
  outcome.reply ||= 'Tudo bem, não registrei nada.';
  return outcome;
}

function transfer(
  outcome: AssistOutcome,
  reason: AssistTransferReason,
  summary: string,
): AssistOutcome {
  outcome.action = 'TRANSFERIR';
  outcome.transfer = { reason, summary };
  return outcome;
}

function ask(
  outcome: AssistOutcome,
  question: string,
  options: string[],
): AssistOutcome {
  outcome.action = 'PERGUNTAR';
  outcome.question = question;
  outcome.options = cleanOptions(options);
  // The model often repeats the question inside the reply.
  if (outcome.reply.includes(question)) {
    outcome.reply = outcome.reply.replace(question, '').trim();
  }
  return outcome;
}

/** Same answer for an unknown number and for a ticket of someone else. */
function ticketNotFound(
  number: string,
  outcome: AssistOutcome,
): AssistOutcome {
  note(
    outcome,
    'Privacidade',
    'O número não está entre os chamados deste funcionário; nenhum dado foi mostrado.',
  );
  outcome.action = 'RESPONDER';
  outcome.reply = `Não encontrei o ${number} entre os seus chamados. Só consigo mostrar chamados abertos por você. Quer conferir o número?`;
  outcome.options = ['Ver meus chamados'];
  return outcome;
}

export function normalizeConfidence(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value)) / 100;
}

export function isExplicitConfirmation(message: string): boolean {
  const text = message
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  if (
    /\b(nao|mas|muda|mude|mudar|troca|troque|trocar|altera|altere|alterar|corrige|corrija|espera|cancela|cancelar|antes)\b/.test(
      text,
    ) ||
    text.includes('?')
  ) {
    return false;
  }
  return /^(sim|ok|okay|pode|confirmo|confirmar|confirma|confirmado|isso|certo|correto|perfeito|beleza|claro|manda|segue|cria|crie|abre|abra|esta certo|ta certo|tudo certo)\b/.test(
    text,
  );
}

function openTickets(context: AssistPolicyContext): ITicketView[] {
  return context.tickets.filter(
    (ticket) => ticket.status !== 'RESOLVIDO',
  );
}

function findTicket(
  context: AssistPolicyContext,
  number: string,
): ITicketView | null {
  const wanted = number.trim().toUpperCase();
  return (
    context.tickets.find((ticket) => ticket.number === wanted) ?? null
  );
}

function elapsed(since: Date, now: Date): string {
  const days = Math.floor((now.getTime() - since.getTime()) / DAY_MS);
  if (days >= 2) return `há ${days} dias`;
  if (days === 1) return 'há 1 dia';
  const hours = Math.max(
    1,
    Math.floor((now.getTime() - since.getTime()) / (60 * 60 * 1000)),
  );
  return hours === 1 ? 'há 1 hora' : `há ${hours} horas`;
}

function cleanOptions(options: string[]): string[] {
  const unique = new Set(
    options.map((option) => option.trim()).filter(Boolean),
  );
  return [...unique].slice(0, MAX_OPTIONS);
}

function note(
  outcome: AssistOutcome,
  rule: string,
  description: string,
): void {
  outcome.notes.push({ rule, description });
}
