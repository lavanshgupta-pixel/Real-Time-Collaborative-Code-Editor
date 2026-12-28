'use client';

import { io, type Socket } from 'socket.io-client';
import type {
  AckError,
  AwarenessUpdatePayload,
  ClientToServerEvents,
  DocumentSyncPayload,
  DocumentSyncSuccess,
  DocumentUpdatePayload,
  RoomCreatePayload,
  RoomCreateSuccess,
  RoomJoinPayload,
  RoomJoinSuccess,
  RoomLeaveSuccess,
  ServerToClientEvents,
} from '@/types/collaboration.types';

export type TypedCollaborationSocket = Socket<
  ServerToClientEvents,
  ClientToServerEvents
>;

const DEFAULT_COLLAB_SERVER_URL = 'http://localhost:4000';
const ACK_TIMEOUT_MS = 10_000;

export function getCollaborationServerUrl(): string {
  const configured = process.env.NEXT_PUBLIC_COLLAB_SERVER_URL;
  return configured && configured.trim().length > 0
    ? configured.trim()
    : DEFAULT_COLLAB_SERVER_URL;
}

/**
 * Typed singleton Socket.IO client wrapper.
 * Prevents duplicate socket connections and keeps raw socket.emit calls
 * out of React components.
 */
class CollaborationSocketClient {
  private socket: TypedCollaborationSocket | null = null;

  getSocket(): TypedCollaborationSocket {
    if (!this.socket) {
      this.socket = io(getCollaborationServerUrl(), {
        autoConnect: false,
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: ACK_TIMEOUT_MS,
      });
    }
    return this.socket;
  }

  async ensureConnected(): Promise<TypedCollaborationSocket> {
    const socket = this.getSocket();
    if (socket.connected) {
      return socket;
    }

    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        cleanup();
        reject(new Error('Connection timeout. Is the collaboration server running?'));
      }, ACK_TIMEOUT_MS);

      const handleConnect = () => {
        cleanup();
        resolve(socket);
      };

      const handleError = (err: Error) => {
        cleanup();
        reject(
          new Error(
            err.message || 'Unable to reach the collaboration server.',
          ),
        );
      };

      const cleanup = () => {
        window.clearTimeout(timer);
        socket.off('connect', handleConnect);
        socket.off('connect_error', handleError);
      };

      socket.once('connect', handleConnect);
      socket.once('connect_error', handleError);
      socket.connect();
    });
  }

  async createRoom(
    payload: RoomCreatePayload,
  ): Promise<RoomCreateSuccess | AckError> {
    const socket = await this.ensureConnected();
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new Error('Timed out waiting for room creation.'));
      }, ACK_TIMEOUT_MS);

      socket.emit('room:create', payload, (res) => {
        window.clearTimeout(timer);
        resolve(res);
      });
    });
  }

  async joinRoom(
    payload: RoomJoinPayload,
  ): Promise<RoomJoinSuccess | AckError> {
    const socket = await this.ensureConnected();
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new Error('Timed out waiting to join the room.'));
      }, ACK_TIMEOUT_MS);

      socket.emit('room:join', payload, (res) => {
        window.clearTimeout(timer);
        resolve(res);
      });
    });
  }

  async leaveRoom(roomId: string): Promise<RoomLeaveSuccess | AckError> {
    const socket = this.getSocket();
    if (!socket.connected) {
      return { ok: true, roomId };
    }

    return new Promise((resolve) => {
      const timer = window.setTimeout(() => {
        resolve({ ok: true, roomId });
      }, 3000);

      socket.emit('room:leave', { roomId }, (res) => {
        window.clearTimeout(timer);
        resolve(res);
      });
    });
  }

  emitDocumentUpdate(payload: DocumentUpdatePayload): void {
    const socket = this.getSocket();
    if (!socket.connected) return;
    socket.emit('document:update', payload);
  }

  async syncDocument(
    payload: DocumentSyncPayload,
  ): Promise<DocumentSyncSuccess | AckError> {
    const socket = await this.ensureConnected();
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new Error('Document sync timed out.'));
      }, ACK_TIMEOUT_MS);

      socket.emit('document:sync', payload, (res) => {
        window.clearTimeout(timer);
        resolve(res);
      });
    });
  }

  emitAwarenessUpdate(payload: AwarenessUpdatePayload): void {
    const socket = this.getSocket();
    if (!socket.connected) return;
    socket.emit('awareness:update', payload);
  }

  disconnect(): void {
    if (this.socket && this.socket.connected) {
      this.socket.disconnect();
    }
  }
}

export const collaborationSocket = new CollaborationSocketClient();
