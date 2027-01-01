import type { IAssistStep } from '@global-types/entities/assist-conversation.entity-type';

/**
 * Records what was really executed in a turn. The status line and the details
 * panel are built from here, never from what the model says it did.
 */
export class AssistStepRecorder {
  private readonly startedAt = Date.now();
  readonly steps: IAssistStep[] = [];

  constructor(private readonly onStep: (label: string) => void) {}

  async run<T>(
    step: { key: string; label: string },
    operation: () => Promise<T>,
    describe?: (result: T) => string,
  ): Promise<T> {
    const startedAt = Date.now();
    try {
      const result = await operation();
      this.push(step, 'DONE', describe?.(result) ?? null, startedAt);
      return result;
    } catch (error) {
      this.push(
        step,
        'FAILED',
        'O sistema não respondeu depois de novas tentativas.',
        startedAt,
      );
      throw error;
    }
  }

  add(
    key: string,
    label: string,
    detail: string | null = null,
  ): void {
    this.push({ key, label }, 'DONE', detail, Date.now());
  }

  get elapsedMs(): number {
    return Date.now() - this.startedAt;
  }

  private push(
    step: { key: string; label: string },
    status: IAssistStep['status'],
    detail: string | null,
    startedAt: number,
  ): void {
    this.steps.push({
      ...step,
      status,
      detail,
      durationMs: Date.now() - startedAt,
    });
    this.onStep(step.label);
  }
}
