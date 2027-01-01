import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AssistProvider } from '@global-types/entities/assist-settings.entity-type';

/** Below the 10 s the frontend waits, so the person gets our message. */
const MODELS_TIMEOUT_MS = 8_000;
const OPENAI_CHAT = /^(gpt-|chatgpt-|o\d)/;
const OPENAI_NOT_CHAT =
  /audio|realtime|transcribe|tts|image|search|live|instruct|translat/;

/** Set only to go through a proxy; undefined means the official address. */
export function providerBaseUrl(
  config: ConfigService,
  provider: AssistProvider,
): string | undefined {
  return config.get<string>(
    provider === 'ANTHROPIC'
      ? 'serviceDesk.anthropicBaseUrl'
      : 'serviceDesk.openaiBaseUrl',
  );
}

export class ProviderHttpError extends Error {
  constructor(readonly status: number) {
    super(`Provider answered HTTP ${status}`);
    this.name = 'ProviderHttpError';
  }
}

/** Asks each provider which models a key can use. */
@Injectable()
export class AssistModelCatalog {
  constructor(private readonly config: ConfigService) {}

  /** Chat models this key can use. Also proves that the key works. */
  async listModels(
    provider: AssistProvider,
    apiKey: string,
  ): Promise<string[]> {
    const isAnthropic = provider === 'ANTHROPIC';
    const base =
      providerBaseUrl(this.config, provider) ??
      (isAnthropic
        ? 'https://api.anthropic.com/v1'
        : 'https://api.openai.com/v1');
    const response = await fetch(
      `${base}/models${isAnthropic ? '?limit=1000' : ''}`,
      {
        headers: isAnthropic
          ? { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' }
          : { authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(MODELS_TIMEOUT_MS),
      },
    );
    if (!response.ok) throw new ProviderHttpError(response.status);
    const { data } = (await response.json()) as {
      data: { id: string }[];
    };
    return data
      .map(({ id }) => id)
      .filter(
        (id) =>
          isAnthropic ||
          (OPENAI_CHAT.test(id) && !OPENAI_NOT_CHAT.test(id)),
      )
      .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  }
}
