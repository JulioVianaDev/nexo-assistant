import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DataSource } from 'typeorm';
import { findSessionUser } from 'src/infra/postgres-databases/main/session-user';

type SocketAuthData = {
  userId: string;
  role: string;
};

type TrackedSocket = {
  socketId: string;
  clientId: string | null;
  auth: SocketAuthData | null;
};
@WebSocketGateway({
  path: '/ws/socket.io',
  cors: {
    origin: '*',
  },
})
@Injectable()
export class SocketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  private readonly clients = new Map<string, TrackedSocket>();

  afterInit() {
    this.server.setMaxListeners(Infinity);
    // eslint-disable-next-line no-console
    console.log('Gateway Initialized');
  }

  async handleConnection(client: Socket) {
    client.setMaxListeners(Infinity);
    const token = this.normalizeToken(client.handshake.query.token);
    const clientId = this.normalizeToken(
      client.handshake.query.clientId,
    );
    this.clients.set(client.id, {
      socketId: client.id,
      clientId,
      auth: null,
    });

    if (token) {
      const auth = await this.getAuthFromToken(token);
      if (auth) {
        this.registerAuthenticatedClient(client, auth);
      }
    }
  }

  handleDisconnect(client: Socket) {
    this.clients.delete(client.id);
  }

  private normalizeToken(value: unknown): string {
    if (!value) return '';
    if (Array.isArray(value)) {
      return String(value[0] || '');
    }
    return String(value);
  }

  private async getAuthFromToken(
    token: string,
  ): Promise<SocketAuthData | null> {
    try {
      const payload = this.jwtService.verify<{
        userId?: string;
        role?: string;
        iat?: number;
      }>(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
      if (!payload?.userId || !payload?.role) {
        return null;
      }
      const user = await findSessionUser(this.dataSource, payload);
      return user ? { userId: user.id, role: user.role } : null;
    } catch {
      return null;
    }
  }

  private registerAuthenticatedClient(
    client: Socket,
    auth: SocketAuthData,
  ) {
    if (!client?.id) {
      return;
    }

    const tracked = this.clients.get(client.id);
    if (tracked) {
      tracked.auth = auth;
      this.clients.set(client.id, tracked);
    }

    client.join(this.getUserRoom(auth.userId));

    client.emit('authenticated', {
      userId: auth.userId,
      rooms: [this.getUserRoom(auth.userId)],
    });
  }

  private getUserRoom(userId: string) {
    return `user:${userId}`;
  }

  dropUser(userId: string) {
    const room = this.getUserRoom(userId);
    this.server.in(room).socketsLeave(room);
  }

  emitToUser(userId: string, event: string, data: any) {
    this.server.to(this.getUserRoom(userId)).emit(event, data);
  }

  bindAuthenticatedSessionBySocketIdentifier(
    socketIdentifier: string,
    auth: SocketAuthData,
  ): boolean {
    const directMatch =
      this.server.sockets.sockets.get(socketIdentifier);
    if (directMatch) {
      this.registerAuthenticatedClient(directMatch, auth);
      return true;
    }

    let boundAtLeastOne = false;
    for (const tracked of this.clients.values()) {
      if (tracked.clientId === socketIdentifier) {
        const socket = this.server.sockets.sockets.get(
          tracked.socketId,
        );
        if (socket) {
          this.registerAuthenticatedClient(socket, auth);
          boundAtLeastOne = true;
        }
      }
    }

    return boundAtLeastOne;
  }

  private clearAuthenticatedSession(client: Socket) {
    const tracked = this.clients.get(client.id);
    if (!tracked?.auth) {
      return;
    }

    client.leave(this.getUserRoom(tracked.auth.userId));

    tracked.auth = null;
    this.clients.set(client.id, tracked);
  }

  @SubscribeMessage('deauthenticate')
  handleDeauthenticate(
    @ConnectedSocket() client: Socket,
  ): { success: boolean; error?: string } {
    if (!client?.id) {
      return { success: false, error: 'Socket client unavailable' };
    }

    this.clearAuthenticatedSession(client);
    return { success: true };
  }

  @SubscribeMessage('authenticate')
  async handleAuthenticate(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { token?: string },
  ): Promise<{ success: boolean; error?: string }> {
    if (!client?.id) {
      return { success: false, error: 'Socket client unavailable' };
    }

    const token = payload?.token;
    if (!token) {
      return { success: false, error: 'Token not provided' };
    }

    const auth = await this.getAuthFromToken(token);
    if (!auth) {
      return { success: false, error: 'Invalid token' };
    }

    this.registerAuthenticatedClient(client, auth);
    return { success: true };
  }
}
