import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AnthropicLanguageModelOptions,
  createAnthropic,
} from '@ai-sdk/anthropic';
import {
  createOpenAI,
  OpenAILanguageModelResponsesOptions,
} from '@ai-sdk/openai';
import type {
  AssistEffort,
  AssistProvider,
} from '@global-types/entities/assist-settings.entity-type';
import { providerBaseUrl } from './assist-model.catalog';

/** The call fails as a normal, handled provider error. */
const NO_KEY = 'missing-key';
/** Families that accept the server-side retry of a declined turn. */
const ANTHROPIC_WITH_FALLBACK = /^claude-(opus-5|sonnet-5-|fable-5-)/;

type ProviderOptions = Record<
  string,
  Record<string, string | boolean | null>
>;
type EffortLevel = 'low' | 'medium' | 'high';

function toLevel(effort: AssistEffort): EffortLevel | undefined {
  return effort === 'DEFAULT'
    ? undefined
    : (effort.toLowerCase() as EffortLevel);
}

/** Everything that differs from one model provider to another. */
@Injectable()
export class AssistModelFactory {
  constructor(private readonly config: ConfigService) {}

  createModel(
    provider: AssistProvider,
    model: string,
    apiKey: string | null,
  ) {
    const options = {
      apiKey: apiKey ?? NO_KEY,
      baseURL: providerBaseUrl(this.config, provider),
    };
    return provider === 'ANTHROPIC'
      ? createAnthropic(options)(model)
      : createOpenAI(options).responses(model);
  }

  providerOptions(
    provider: AssistProvider,
    model: string,
    effort: AssistEffort,
  ): ProviderOptions {
    const level = toLevel(effort);
    if (provider === 'ANTHROPIC') {
      return {
        anthropic: {
          ...(level ? { effort: level } : {}),
          structuredOutputMode: 'outputFormat',
          ...(ANTHROPIC_WITH_FALLBACK.test(model)
            ? { fallbacks: 'default' as const }
            : {}),
        } satisfies AnthropicLanguageModelOptions,
      };
    }
    return {
      openai: {
        ...(level ? { reasoningEffort: level } : {}),
        // Never shown, and some accounts are not allowed to ask for it.
        reasoningSummary: null,
        strictJsonSchema: true,
        // Conversations live in our database, not at the provider.
        store: false,
        // Same instructions and tools every time: reuse the cache.
        promptCacheKey: 'nexo-assist',
      } satisfies OpenAILanguageModelResponsesOptions,
    };
  }
}
