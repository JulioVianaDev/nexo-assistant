import type { AssistAction } from "../entities/assist-conversation.entity-type";
import type {
    IAssistAgentEntity,
    IAssistProviderStatus,
} from "../entities/assist-settings.entity-type";

export interface IGetAssistSettingsResponse {
    agents: IAssistAgentEntity[];
    providers: IAssistProviderStatus[];
}

export interface IGetAssistProviderModelsResponse {
    models: string[];
}

export type IPostAssistAgentTestResponse =
    | {
          ok: true;
          action: AssistAction;
          reply: string;
          confidence: number;
          model: string;
          latencyMs: number;
          totalTokens: number;
      }
    | { ok: false; error: string };
