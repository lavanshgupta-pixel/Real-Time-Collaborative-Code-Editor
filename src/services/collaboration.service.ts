/**
 * Future collaboration integration boundary (Phase 2).
 *
 * Designed so a Socket.IO + Yjs (y-monaco) provider can attach to a Monaco
 * model instance without coupling transport or CRDT logic to React UI components.
 *
 * Intentionally unimplemented in Phase 1 (no mock sockets or fake events).
 */

export type CollaborationConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export interface CollaboratorPresence {
  clientId: string;
  displayName: string;
  color: string;
  activeFileId: string | null;
}

export interface CollaborationProviderConfig {
  serverUrl: string;
  projectId: string;
  authToken?: string;
}

export interface CollaborationProvider {
  readonly state: CollaborationConnectionState;
  connect(config: CollaborationProviderConfig): Promise<void>;
  disconnect(): void;
  bindFile(fileId: string): void;
  unbindFile(fileId: string): void;
  onPresenceChange(listener: (peers: CollaboratorPresence[]) => void): () => void;
}
