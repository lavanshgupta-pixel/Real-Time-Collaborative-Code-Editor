import type { FileNodeType, SupportedLanguage } from './file.types';

export type CollaborationStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export type ParticipantStatus = 'online' | 'reconnecting';

export interface Participant {
  sessionId: string;
  socketId: string;
  displayName: string;
  color: string;
  status: ParticipantStatus;
  joinedAt: string;
}

export interface RoomSummary {
  roomId: string;
  participantCount: number;
  createdAt: string;
}

export interface SharedFileMetadata {
  id: string;
  name: string;
  path: string;
  language: SupportedLanguage;
  parentId: string | null;
  type: FileNodeType;
  createdAt: string;
  updatedAt: string;
}

export interface AckError {
  ok: false;
  code:
    | 'INVALID_ROOM_ID'
    | 'ROOM_NOT_FOUND'
    | 'INVALID_PAYLOAD'
    | 'NOT_IN_ROOM'
    | 'DUPLICATE_SESSION'
    | 'INTERNAL_ERROR';
  message: string;
}

export interface RoomCreatePayload {
  displayName: string;
  initialState?: Uint8Array;
}

export interface RoomCreateSuccess {
  ok: true;
  roomId: string;
  sessionId: string;
  participant: Participant;
  participants: Participant[];
  documentState: Uint8Array;
}

export interface RoomJoinPayload {
  roomId: string;
  displayName: string;
  stateVector?: Uint8Array;
}

export interface RoomJoinSuccess {
  ok: true;
  roomId: string;
  sessionId: string;
  participant: Participant;
  participants: Participant[];
  documentState: Uint8Array;
  serverStateVector: Uint8Array;
}

export interface RoomLeaveSuccess {
  ok: true;
  roomId: string;
}

export interface DocumentUpdatePayload {
  roomId: string;
  update: Uint8Array;
}

export interface DocumentSyncPayload {
  roomId: string;
  stateVector: Uint8Array;
}

export interface DocumentSyncSuccess {
  ok: true;
  diffUpdate: Uint8Array;
  serverStateVector: Uint8Array;
}

export interface AwarenessUpdatePayload {
  roomId: string;
  update: Uint8Array;
}

export interface ClientToServerEvents {
  'room:create': (
    payload: RoomCreatePayload,
    ack: (res: RoomCreateSuccess | AckError) => void,
  ) => void;
  'room:join': (
    payload: RoomJoinPayload,
    ack: (res: RoomJoinSuccess | AckError) => void,
  ) => void;
  'room:leave': (
    payload: { roomId: string },
    ack: (res: RoomLeaveSuccess | AckError) => void,
  ) => void;
  'document:update': (payload: DocumentUpdatePayload) => void;
  'document:sync': (
    payload: DocumentSyncPayload,
    ack: (res: DocumentSyncSuccess | AckError) => void,
  ) => void;
  'awareness:update': (payload: AwarenessUpdatePayload) => void;
}

export interface ServerToClientEvents {
  'room:created': (summary: RoomSummary) => void;
  'room:joined': (payload: { roomId: string; participant: Participant }) => void;
  'room:error': (error: AckError) => void;
  'room:participants': (payload: { roomId: string; participants: Participant[] }) => void;
  'document:update': (payload: {
    roomId: string;
    update: Uint8Array;
    senderSessionId: string;
  }) => void;
  'awareness:update': (payload: {
    roomId: string;
    update: Uint8Array;
    senderSessionId: string;
  }) => void;
  'user:joined': (payload: { roomId: string; participant: Participant }) => void;
  'user:left': (payload: { roomId: string; sessionId: string; displayName: string }) => void;
}
