import { Injectable } from '@nestjs/common';
import type { IAssistConversationEntity } from '@global-types/entities/assist-conversation.entity-type';
import {
  ASSIST_SOCKET_EVENTS,
  IAssistConversationUpdatedSocketPayload,
  IAssistStepSocketPayload,
} from '@global-types/socket/assist.socket';
import { EmployeeService } from 'src/modules/employee/services/employee.service';
import { SocketService } from 'src/modules/socket/socket.service';

/**
 * Real-time notices. They go to user rooms only and carry identifiers, never
 * content: the client reads the data through the authorized API.
 */
@Injectable()
export class AssistNotifierService {
  constructor(
    private readonly socketService: SocketService,
    private readonly employeeService: EmployeeService,
  ) {}

  step(conversation: IAssistConversationEntity, label: string): void {
    const payload: IAssistStepSocketPayload = {
      conversationId: conversation.id,
      label,
    };
    this.socketService.emitToUser(
      conversation.requesterId,
      ASSIST_SOCKET_EVENTS.STEP,
      payload,
    );
  }

  async conversationUpdated(
    conversation: Pick<
      IAssistConversationEntity,
      'id' | 'requesterId'
    >,
  ): Promise<void> {
    const payload: IAssistConversationUpdatedSocketPayload = {
      conversationId: conversation.id,
    };
    const analysts = await this.employeeService.getAnalystUserIds();
    for (const userId of new Set([
      conversation.requesterId,
      ...analysts,
    ])) {
      this.socketService.emitToUser(
        userId,
        ASSIST_SOCKET_EVENTS.CONVERSATION_UPDATED,
        payload,
      );
    }
  }
}
