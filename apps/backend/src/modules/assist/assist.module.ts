import { Module } from '@nestjs/common';
import { EmployeeModule } from 'src/modules/employee/employee.module';
import { HelpCenterModule } from 'src/modules/help-center/help-center.module';
import { TicketModule } from 'src/modules/ticket/ticket.module';
import { IAssistAgentContract } from './agent/assist-agent.contract';
import { MastraAssistAgentService } from './agent/mastra-assist-agent.service';
import { AssistModelCatalog } from './agent/assist-model.catalog';
import { AssistModelFactory } from './agent/assist-model.factory';
import { AssistConsoleController } from './controllers/assist-console.controller';
import { AssistConversationController } from './controllers/assist-conversation.controller';
import { AssistSettingsController } from './controllers/assist-settings.controller';
import { AssistUsageController } from './controllers/assist-usage.controller';
import { AssistConsoleService } from './services/assist-console.service';
import { AssistConversationService } from './services/assist-conversation.service';
import { AssistDraftService } from './services/assist-draft.service';
import { AssistNotifierService } from './services/assist-notifier.service';
import { AssistSettingsService } from './services/assist-settings.service';
import { AssistTransferService } from './services/assist-transfer.service';
import { AssistTurnService } from './services/assist-turn.service';
import { AssistUsageService } from './services/assist-usage.service';

/** Nexo Assist: employee chat, agent and analyst console. */
@Module({
  imports: [EmployeeModule, HelpCenterModule, TicketModule],
  providers: [
    {
      provide: IAssistAgentContract,
      useClass: MastraAssistAgentService,
    },
    AssistModelCatalog,
    AssistModelFactory,
    AssistSettingsService,
    AssistUsageService,
    AssistNotifierService,
    AssistTransferService,
    AssistDraftService,
    AssistTurnService,
    AssistConversationService,
    AssistConsoleService,
  ],
  controllers: [
    AssistConversationController,
    AssistConsoleController,
    AssistSettingsController,
    AssistUsageController,
  ],
  exports: [AssistConsoleService],
})
export class AssistModule {}
