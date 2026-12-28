import type { Participant, RoomSummary } from '../types/collaboration.types.js';
import { InMemoryParticipantService, type ParticipantService } from './participant.service.js';
import { InMemoryRoomService, type RoomService } from './room.service.js';
import { YjsDocumentService, type DocumentService } from './document.service.js';
import { generateRoomId } from '../utils/ids.js';

export interface CollaborationService {
  createRoom(socketId: string, displayName: string, initialState?: Uint8Array): {
    roomId: string;
    participant: Participant;
    participants: Participant[];
    documentState: Uint8Array;
  };
  joinRoom(roomId: string, socketId: string, displayName: string, clientStateVector?: Uint8Array): {
    participant: Participant;
    participants: Participant[];
    documentState: Uint8Array;
    serverStateVector: Uint8Array;
  } | null;
  leaveRoom(roomId: string, socketId: string): {
    removed?: Participant;
    participants: Participant[];
    roomDestroyed: boolean;
  };
  applyDocumentUpdate(roomId: string, socketId: string, update: Uint8Array): Participant | null;
  syncDocument(roomId: string, socketId: string, stateVector: Uint8Array): {
    diffUpdate: Uint8Array;
    serverStateVector: Uint8Array;
  } | null;
  validateMembership(roomId: string, socketId: string): Participant | null;
  findRoomsForSocket(socketId: string): string[];
  getRoomSummary(roomId: string): RoomSummary | undefined;
  listRooms(): RoomSummary[];
}

export class DefaultCollaborationService implements CollaborationService {
  constructor(
    private readonly rooms: RoomService = new InMemoryRoomService(),
    private readonly participants: ParticipantService = new InMemoryParticipantService(),
    private readonly documents: DocumentService = new YjsDocumentService(),
  ) {}

  createRoom(socketId: string, displayName: string, initialState?: Uint8Array) {
    let roomId = generateRoomId();
    while (this.rooms.hasRoom(roomId)) {
      roomId = generateRoomId();
    }

    const room = this.rooms.createRoom(roomId);
    this.documents.getOrCreateDoc(roomId);

    if (initialState && initialState.byteLength > 0) {
      this.documents.applyUpdate(roomId, initialState, socketId);
    }

    const participant = this.participants.addParticipant(room, socketId, displayName);
    const participants = this.participants.listParticipants(room);
    const documentState = this.documents.encodeStateAsUpdate(roomId);

    return { roomId, participant, participants, documentState };
  }

  joinRoom(
    roomId: string,
    socketId: string,
    displayName: string,
    clientStateVector?: Uint8Array,
  ) {
    const room = this.rooms.getRoom(roomId);
    if (!room) return null;

    // Prevent duplicate registration for the same socket in the same room.
    let participant = this.participants.getBySocket(room, socketId);
    if (!participant) {
      participant = this.participants.addParticipant(room, socketId, displayName);
    }

    const participants = this.participants.listParticipants(room);
    const documentState = this.documents.encodeStateAsUpdate(roomId, clientStateVector);
    const serverStateVector = this.documents.encodeStateVector(roomId);

    return { participant, participants, documentState, serverStateVector };
  }

  leaveRoom(roomId: string, socketId: string) {
    const room = this.rooms.getRoom(roomId);
    if (!room) {
      return { participants: [], roomDestroyed: false };
    }

    const removed = this.participants.removeBySocket(room, socketId);
    const participants = this.participants.listParticipants(room);

    if (participants.length === 0) {
      this.documents.destroyDoc(roomId);
      this.rooms.deleteRoom(roomId);
      return { removed, participants: [], roomDestroyed: true };
    }

    return { removed, participants, roomDestroyed: false };
  }

  applyDocumentUpdate(roomId: string, socketId: string, update: Uint8Array): Participant | null {
    const participant = this.validateMembership(roomId, socketId);
    if (!participant) return null;

    this.documents.applyUpdate(roomId, update, socketId);
    return participant;
  }

  syncDocument(roomId: string, socketId: string, stateVector: Uint8Array) {
    const participant = this.validateMembership(roomId, socketId);
    if (!participant) return null;

    const diffUpdate = this.documents.encodeStateAsUpdate(roomId, stateVector);
    const serverStateVector = this.documents.encodeStateVector(roomId);
    return { diffUpdate, serverStateVector };
  }

  validateMembership(roomId: string, socketId: string): Participant | null {
    const room = this.rooms.getRoom(roomId);
    if (!room) return null;
    return this.participants.getBySocket(room, socketId) ?? null;
  }

  findRoomsForSocket(socketId: string): string[] {
    const summaries = this.rooms.listRooms();
    const joined: string[] = [];
    for (const summary of summaries) {
      const room = this.rooms.getRoom(summary.roomId);
      if (room && room.socketToSession.has(socketId)) {
        joined.push(summary.roomId);
      }
    }
    return joined;
  }

  getRoomSummary(roomId: string): RoomSummary | undefined {
    return this.rooms.getSummary(roomId);
  }

  listRooms(): RoomSummary[] {
    return this.rooms.listRooms();
  }
}
