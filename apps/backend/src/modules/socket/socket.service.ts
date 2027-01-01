import { Injectable } from '@nestjs/common';
import { SocketGateway } from './socket.gateway';

@Injectable()
export class SocketService {
  constructor(private readonly socketGateway: SocketGateway) {}

  emitToUser(userId: string, event: string, data: unknown) {
    return this.socketGateway.emitToUser(userId, event, data);
  }

  /** Stops real-time notices for someone who lost access. */
  dropUser(userId: string) {
    this.socketGateway.dropUser(userId);
  }

  bindAuthenticatedSessionBySocketIdentifier(
    socketIdentifier: string | undefined,
    auth: { userId: string; role: string },
  ) {
    if (!socketIdentifier) {
      return false;
    }
    return this.socketGateway.bindAuthenticatedSessionBySocketIdentifier(
      socketIdentifier,
      auth,
    );
  }
}
