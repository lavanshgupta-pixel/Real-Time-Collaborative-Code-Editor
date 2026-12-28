import type { Participant } from '../types/collaboration.types.js';
import type { RoomRecord } from './room.service.js';
import { generateSessionId, pickParticipantColor } from '../utils/ids.js';

export interface ParticipantService {
  addParticipant(room: RoomRecord, socketId: string, displayName: string): Participant;
  removeBySocket(room: RoomRecord, socketId: string): Participant | undefined;
  getBySocket(room: RoomRecord, socketId: string): Participant | undefined;
  listParticipants(room: RoomRecord): Participant[];
}

export class InMemoryParticipantService implements ParticipantService {
  private colorSequence = new Map<string, number>();

  addParticipant(room: RoomRecord, socketId: string, displayName: string): Participant {
    const sessionId = generateSessionId();
    const seq = this.colorSequence.get(room.roomId) ?? 0;
    this.colorSequence.set(room.roomId, seq + 1);

    const participant: Participant = {
      sessionId,
      socketId,
      displayName,
      color: pickParticipantColor(seq),
      status: 'online',
      joinedAt: new Date().toISOString(),
    };

    room.participants.set(sessionId, participant);
    room.socketToSession.set(socketId, sessionId);
    return participant;
  }

  removeBySocket(room: RoomRecord, socketId: string): Participant | undefined {
    const sessionId = room.socketToSession.get(socketId);
    if (!sessionId) return undefined;

    room.socketToSession.delete(socketId);
    const participant = room.participants.get(sessionId);
    room.participants.delete(sessionId);

    if (room.participants.size === 0) {
      this.colorSequence.delete(room.roomId);
    }

    return participant;
  }

  getBySocket(room: RoomRecord, socketId: string): Participant | undefined {
    const sessionId = room.socketToSession.get(socketId);
    if (!sessionId) return undefined;
    return room.participants.get(sessionId);
  }

  listParticipants(room: RoomRecord): Participant[] {
    return Array.from(room.participants.values());
  }
}
