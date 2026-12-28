import type { Participant, RoomSummary } from '../types/collaboration.types.js';

export interface RoomRecord {
  roomId: string;
  createdAt: string;
  participants: Map<string, Participant>; // keyed by sessionId
  socketToSession: Map<string, string>; // keyed by socketId
}

/**
 * Room management abstraction.
 * Phase 2 uses InMemoryRoomService.
 * Phase 3+ can replace this with a Redis-backed implementation.
 */
export interface RoomService {
  createRoom(roomId: string): RoomRecord;
  getRoom(roomId: string): RoomRecord | undefined;
  hasRoom(roomId: string): boolean;
  deleteRoom(roomId: string): boolean;
  getSummary(roomId: string): RoomSummary | undefined;
  listRooms(): RoomSummary[];
}

export class InMemoryRoomService implements RoomService {
  private readonly rooms = new Map<string, RoomRecord>();

  createRoom(roomId: string): RoomRecord {
    const existing = this.rooms.get(roomId);
    if (existing) {
      return existing;
    }

    const record: RoomRecord = {
      roomId,
      createdAt: new Date().toISOString(),
      participants: new Map(),
      socketToSession: new Map(),
    };
    this.rooms.set(roomId, record);
    return record;
  }

  getRoom(roomId: string): RoomRecord | undefined {
    return this.rooms.get(roomId);
  }

  hasRoom(roomId: string): boolean {
    return this.rooms.has(roomId);
  }

  deleteRoom(roomId: string): boolean {
    return this.rooms.delete(roomId);
  }

  getSummary(roomId: string): RoomSummary | undefined {
    const room = this.rooms.get(roomId);
    if (!room) return undefined;
    return {
      roomId: room.roomId,
      participantCount: room.participants.size,
      createdAt: room.createdAt,
    };
  }

  listRooms(): RoomSummary[] {
    return Array.from(this.rooms.values()).map((room) => ({
      roomId: room.roomId,
      participantCount: room.participants.size,
      createdAt: room.createdAt,
    }));
  }
}
