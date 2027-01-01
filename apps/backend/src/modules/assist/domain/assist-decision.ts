import { z } from 'zod';
import {
  ASSIST_ACTIONS,
  ASSIST_TRANSFER_REASONS,
  AssistAction,
  AssistTransferReason,
} from '@global-types/entities/assist-conversation.entity-type';
import {
  TICKET_AFFECTED,
  TICKET_CATEGORIES,
  TICKET_IMPACTS,
  TICKET_TYPES,
  TicketAffected,
  TicketCategory,
  TicketImpact,
  TicketType,
} from '@global-types/entities/ticket.entity-type';

/** Facts the model extracts for a new ticket. Priority is not one of them. */
export interface AssistDecisionDraft {
  type: TicketType;
  title: string;
  description: string;
  category: TicketCategory;
  impact: TicketImpact;
  sameDayCommitment: boolean;
  affected: TicketAffected | null;
}

/** What the model proposes for one message. Nothing here is executed as is. */
export interface AssistDecision {
  understanding: string;
  reason: string;
  action: AssistAction;
  confidence: number;
  ticketNumber: string | null;
  draft: AssistDecisionDraft | null;
  updateText: string | null;
  distinctFromTickets: string[];
  transferReason: AssistTransferReason | null;
  transferSummary: string | null;
  articleCodes: string[];
  resolved: boolean;
  reply: string;
  question: string | null;
  options: string[];
}

/** Everything is required (nullable when absent) to keep the schema strict. */
export const assistDecisionSchema = z.object({
  understanding: z
    .string()
    .describe('O que o funcionário quer, em uma frase.'),
  reason: z
    .string()
    .describe('Por que esta ação, citando os fatos usados.'),
  action: z.enum(ASSIST_ACTIONS),
  confidence: z
    .number()
    .describe('Confiança na decisão, de 0 a 100.'),
  ticketNumber: z
    .string()
    .nullable()
    .describe('Número do chamado envolvido, ex.: INC-20311.'),
  draft: z
    .object({
      type: z.enum(TICKET_TYPES),
      title: z.string(),
      description: z.string(),
      category: z.enum(TICKET_CATEGORIES),
      impact: z.enum(TICKET_IMPACTS),
      sameDayCommitment: z.boolean(),
      affected: z.enum(TICKET_AFFECTED).nullable(),
    })
    .nullable()
    .describe('Somente para RASCUNHO_NOVO.'),
  updateText: z
    .string()
    .nullable()
    .describe(
      'Texto a acrescentar em RASCUNHO_ATUALIZACAO/REABERTURA.',
    ),
  distinctFromTickets: z
    .array(z.string())
    .describe(
      'Chamados que o funcionário afirmou serem de outro problema.',
    ),
  transferReason: z.enum(ASSIST_TRANSFER_REASONS).nullable(),
  transferSummary: z
    .string()
    .nullable()
    .describe('Resumo do caso para o analista.'),
  articleCodes: z
    .array(z.string())
    .describe('Códigos dos artigos usados na resposta.'),
  resolved: z
    .boolean()
    .describe(
      'true se o funcionário indicou que o assunto terminou.',
    ),
  reply: z.string().describe('Texto mostrado ao funcionário.'),
  question: z
    .string()
    .nullable()
    .describe('Pergunta única, quando action = PERGUNTAR.'),
  options: z
    .array(z.string())
    .describe('Até 4 respostas rápidas para a pergunta.'),
});
