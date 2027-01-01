import type {
    TicketPriority,
    TicketStatus,
} from "@global-types/entities/ticket.entity-type";

const DAY_MS = 24 * 60 * 60 * 1000;

export function formatTime(value: Date | string): string {
    return new Date(value).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

/** "16 out" */
export function formatDay(value: Date | string): string {
    return new Date(value)
        .toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
        .replace(" de ", " ")
        .replace(".", "");
}

/** "16 out, 14:20" */
export function formatDayTime(value: Date | string): string {
    return `${formatDay(value)}, ${formatTime(value)}`;
}

export function daysSince(value: Date | string): number {
    return Math.floor((Date.now() - new Date(value).getTime()) / DAY_MS);
}

export function isSameDay(
    a: Date | string,
    b: Date | string,
): boolean {
    return new Date(a).toDateString() === new Date(b).toDateString();
}

/** Time for today, day for anything else. */
export function formatDeadline(value: Date | string): string {
    return isSameDay(value, new Date())
        ? formatTime(value)
        : formatDayTime(value);
}

export function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
    return `${parts[0]?.[0] ?? ""}${last}`.toUpperCase();
}

export function getFirstName(name: string): string {
    return name.trim().split(/\s+/)[0];
}

export const PRIORITY_DOT: Record<TicketPriority, string> = {
    CRITICA: "bg-nx-danger",
    ALTA: "bg-nx-warning",
    MEDIA: "bg-nx-brand",
    BAIXA: "bg-nx-ink-3",
};

export const STATUS_TONE: Record<
    TicketStatus,
    { dot: string; text: string }
> = {
    ABERTO: { dot: "bg-nx-brand", text: "text-nx-brand-text" },
    AGUARDANDO_ANALISTA: {
        dot: "bg-nx-warning",
        text: "text-nx-warning-text",
    },
    EM_ANDAMENTO: { dot: "bg-nx-brand", text: "text-nx-brand-text" },
    APROVADO: { dot: "bg-nx-success", text: "text-nx-success-text" },
    RESOLVIDO: { dot: "bg-nx-ink-3/40", text: "text-nx-ink-3" },
};
