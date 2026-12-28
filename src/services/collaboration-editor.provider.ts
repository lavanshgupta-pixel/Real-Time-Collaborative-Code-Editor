'use client';

import type { editor as MonacoEditorType } from 'monaco-editor';
import * as Y from 'yjs';
import {
  Awareness,
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
  removeAwarenessStates,
} from 'y-protocols/awareness';
import { collaborationSocket } from './collaboration.socket';
import type {
  AckError,
  CollaborationStatus,
  Participant,
  SharedFileMetadata,
} from '@/types/collaboration.types';
import type { ProjectFile } from '@/types/file.types';

const FILES_MAP_KEY = 'files';
const REMOTE_ORIGIN = 'collab-remote';

export interface CollaborationCallbacks {
  onStatusChange: (status: CollaborationStatus, error?: string | null) => void;
  onParticipantsChange: (participants: Participant[]) => void;
  onFilesMetadataChange: (files: ProjectFile[]) => void;
  onUserEvent: (message: string, tone: 'info' | 'success' | 'error') => void;
}

interface MonacoBindingLike {
  destroy(): void;
}

/**
 * Dedicated collaboration lifecycle controller.
 * Manages:
 * - Room Y.Doc
 * - Shared Y.Map for room-level file metadata
 * - Per-file Y.Text instances (`file:<fileId>`)
 * - Yjs Awareness for live cursors, selections, and guest identity
 * - y-monaco MonacoBinding (lazily imported on client only)
 * - Socket.IO incremental synchronization & reconnect state-vector reconciliation
 */
export class CollaborationEditorProvider {
  private doc: Y.Doc | null = null;
  private awareness: Awareness | null = null;
  private binding: MonacoBindingLike | null = null;
  private boundFileId: string | null = null;
  private roomId: string | null = null;
  private sessionId: string | null = null;
  private displayName = 'Guest';
  private userColor = '#3b82f6';
  private callbacks: CollaborationCallbacks | null = null;
  private listenersAttached = false;
  private awarenessTimer: number | null = null;
  private pendingAwarenessClients = new Set<number>();

  private readonly handleDocUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === REMOTE_ORIGIN || !this.roomId) return;
    collaborationSocket.emitDocumentUpdate({
      roomId: this.roomId,
      update,
    });
  };

  private readonly handleFilesMapChange = (
    _event: Y.YMapEvent<SharedFileMetadata>,
    transaction: Y.Transaction,
  ) => {
    if (!this.doc || !this.callbacks) return;
    if (transaction.origin !== REMOTE_ORIGIN) return;
    this.callbacks.onFilesMetadataChange(this.extractProjectFiles());
  };

  private readonly handleAwarenessUpdate = (
    changes: { added: number[]; updated: number[]; removed: number[] },
    origin: unknown,
  ) => {
    if (origin === REMOTE_ORIGIN || !this.roomId || !this.awareness) return;

    const changed = [...changes.added, ...changes.updated, ...changes.removed];
    for (const id of changed) {
      this.pendingAwarenessClients.add(id);
    }

    // Throttle non-critical awareness broadcasts slightly (~40ms).
    if (this.awarenessTimer !== null) return;
    this.awarenessTimer = window.setTimeout(() => {
      this.awarenessTimer = null;
      if (!this.roomId || !this.awareness || this.pendingAwarenessClients.size === 0) {
        return;
      }
      const clients = Array.from(this.pendingAwarenessClients);
      this.pendingAwarenessClients.clear();
      const update = encodeAwarenessUpdate(this.awareness, clients);
      collaborationSocket.emitAwarenessUpdate({
        roomId: this.roomId,
        update,
      });
    }, 40);
  };

  private readonly onRemoteDocUpdate = (payload: {
    roomId: string;
    update: Uint8Array;
    senderSessionId: string;
  }) => {
    if (!this.doc || payload.roomId !== this.roomId) return;
    Y.applyUpdate(this.doc, new Uint8Array(payload.update), REMOTE_ORIGIN);
  };

  private readonly onRemoteAwarenessUpdate = (payload: {
    roomId: string;
    update: Uint8Array;
    senderSessionId: string;
  }) => {
    if (!this.awareness || payload.roomId !== this.roomId) return;
    applyAwarenessUpdate(this.awareness, new Uint8Array(payload.update), REMOTE_ORIGIN);
  };

  private readonly onParticipantsUpdate = (payload: {
    roomId: string;
    participants: Participant[];
  }) => {
    if (payload.roomId !== this.roomId) return;
    this.callbacks?.onParticipantsChange(payload.participants);
  };

  private readonly onUserJoined = (payload: {
    roomId: string;
    participant: Participant;
  }) => {
    if (payload.roomId !== this.roomId) return;
    this.callbacks?.onUserEvent(`${payload.participant.displayName} joined the room`, 'info');
  };

  private readonly onUserLeft = (payload: {
    roomId: string;
    sessionId: string;
    displayName: string;
  }) => {
    if (payload.roomId !== this.roomId) return;
    this.callbacks?.onUserEvent(`${payload.displayName} left the room`, 'info');
  };

  private readonly onRoomError = (error: AckError) => {
    this.callbacks?.onStatusChange('error', error.message);
    this.callbacks?.onUserEvent(error.message, 'error');
  };

  private readonly onSocketDisconnect = () => {
    if (!this.roomId) return;
    this.callbacks?.onStatusChange('reconnecting', null);
  };

  private readonly onSocketReconnect = () => {
    if (!this.roomId || !this.doc) return;
    void this.handleReconnect();
  };

  setCallbacks(callbacks: CollaborationCallbacks): void {
    this.callbacks = callbacks;
  }

  private initializeDoc(): { doc: Y.Doc; awareness: Awareness } {
    this.destroyDocAndBinding();

    const doc = new Y.Doc();
    const awareness = new Awareness(doc);

    doc.on('update', this.handleDocUpdate);
    doc.getMap<SharedFileMetadata>(FILES_MAP_KEY).observe(this.handleFilesMapChange);
    awareness.on('update', this.handleAwarenessUpdate);

    this.doc = doc;
    this.awareness = awareness;
    return { doc, awareness };
  }

  private attachSocketListeners(): void {
    if (this.listenersAttached) return;
    const socket = collaborationSocket.getSocket();

    socket.on('document:update', this.onRemoteDocUpdate);
    socket.on('awareness:update', this.onRemoteAwarenessUpdate);
    socket.on('room:participants', this.onParticipantsUpdate);
    socket.on('user:joined', this.onUserJoined);
    socket.on('user:left', this.onUserLeft);
    socket.on('room:error', this.onRoomError);
    socket.on('disconnect', this.onSocketDisconnect);
    socket.io.on('reconnect', this.onSocketReconnect);

    this.listenersAttached = true;
  }

  private detachSocketListeners(): void {
    if (!this.listenersAttached) return;
    const socket = collaborationSocket.getSocket();

    socket.off('document:update', this.onRemoteDocUpdate);
    socket.off('awareness:update', this.onRemoteAwarenessUpdate);
    socket.off('room:participants', this.onParticipantsUpdate);
    socket.off('user:joined', this.onUserJoined);
    socket.off('user:left', this.onUserLeft);
    socket.off('room:error', this.onRoomError);
    socket.off('disconnect', this.onSocketDisconnect);
    socket.io.off('reconnect', this.onSocketReconnect);

    this.listenersAttached = false;
  }

  private seedDocFromFiles(doc: Y.Doc, files: ProjectFile[]): void {
    doc.transact(() => {
      const filesMap = doc.getMap<SharedFileMetadata>(FILES_MAP_KEY);
      for (const file of files) {
        filesMap.set(file.id, {
          id: file.id,
          name: file.name,
          path: file.path,
          language: file.language,
          parentId: file.parentId,
          type: file.type,
          createdAt: file.createdAt,
          updatedAt: file.updatedAt,
        });
        if (file.type === 'file') {
          const yText = doc.getText(this.getFileTextKey(file.id));
          if (yText.length === 0 && file.content.length > 0) {
            yText.insert(0, file.content);
          }
        }
      }
    }, REMOTE_ORIGIN);
  }

  private getFileTextKey(fileId: string): string {
    return `file:${fileId}`;
  }

  private setLocalAwareness(participant: Participant): void {
    if (!this.awareness) return;
    this.awareness.setLocalStateField('user', {
      name: participant.displayName,
      color: participant.color,
      colorLight: `${participant.color}33`,
      sessionId: participant.sessionId,
    });
  }

  async createRoom(
    displayName: string,
    seedFiles: ProjectFile[],
  ): Promise<{ ok: true; roomId: string; sessionId: string; participant: Participant; participants: Participant[] } | { ok: false; message: string }> {
    this.callbacks?.onStatusChange('connecting', null);

    try {
      const { doc } = this.initializeDoc();
      this.seedDocFromFiles(doc, seedFiles);
      const initialState = Y.encodeStateAsUpdate(doc);

      this.attachSocketListeners();
      const res = await collaborationSocket.createRoom({
        displayName,
        initialState,
      });

      if (!res.ok) {
        this.destroyDocAndBinding();
        this.detachSocketListeners();
        this.callbacks?.onStatusChange('error', res.message);
        return { ok: false, message: res.message };
      }

      this.roomId = res.roomId;
      this.sessionId = res.sessionId;
      this.displayName = res.participant.displayName;
      this.userColor = res.participant.color;

      this.setLocalAwareness(res.participant);
      this.callbacks?.onParticipantsChange(res.participants);
      this.callbacks?.onStatusChange('connected', null);

      return {
        ok: true,
        roomId: res.roomId,
        sessionId: res.sessionId,
        participant: res.participant,
        participants: res.participants,
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to create collaboration room.';
      this.destroyDocAndBinding();
      this.detachSocketListeners();
      this.callbacks?.onStatusChange('error', message);
      return { ok: false, message };
    }
  }

  async joinRoom(
    roomId: string,
    displayName: string,
  ): Promise<
    | {
        ok: true;
        roomId: string;
        sessionId: string;
        participant: Participant;
        participants: Participant[];
        files: ProjectFile[];
      }
    | { ok: false; message: string }
  > {
    this.callbacks?.onStatusChange('connecting', null);

    try {
      const { doc } = this.initializeDoc();
      this.attachSocketListeners();

      const res = await collaborationSocket.joinRoom({
        roomId,
        displayName,
      });

      if (!res.ok) {
        this.destroyDocAndBinding();
        this.detachSocketListeners();
        this.callbacks?.onStatusChange('error', res.message);
        return { ok: false, message: res.message };
      }

      this.roomId = res.roomId;
      this.sessionId = res.sessionId;
      this.displayName = res.participant.displayName;
      this.userColor = res.participant.color;

      if (res.documentState && res.documentState.byteLength > 0) {
        Y.applyUpdate(doc, new Uint8Array(res.documentState), REMOTE_ORIGIN);
      }

      this.setLocalAwareness(res.participant);
      const syncedFiles = this.extractProjectFiles();

      this.callbacks?.onParticipantsChange(res.participants);
      this.callbacks?.onFilesMetadataChange(syncedFiles);
      this.callbacks?.onStatusChange('connected', null);

      return {
        ok: true,
        roomId: res.roomId,
        sessionId: res.sessionId,
        participant: res.participant,
        participants: res.participants,
        files: syncedFiles,
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to join collaboration room.';
      this.destroyDocAndBinding();
      this.detachSocketListeners();
      this.callbacks?.onStatusChange('error', message);
      return { ok: false, message };
    }
  }

  private async handleReconnect(): Promise<void> {
    if (!this.roomId || !this.doc) return;
    this.callbacks?.onStatusChange('reconnecting', null);

    try {
      const clientStateVector = Y.encodeStateVector(this.doc);
      const res = await collaborationSocket.joinRoom({
        roomId: this.roomId,
        displayName: this.displayName,
        stateVector: clientStateVector,
      });

      if (!res.ok) {
        this.callbacks?.onStatusChange('error', res.message);
        this.callbacks?.onUserEvent(res.message, 'error');
        return;
      }

      // Apply server diff onto our local doc without discarding unsynced local edits.
      if (res.documentState && res.documentState.byteLength > 0) {
        Y.applyUpdate(this.doc, new Uint8Array(res.documentState), REMOTE_ORIGIN);
      }

      // Push any local edits the server did not have yet.
      const localDiff = Y.encodeStateAsUpdate(
        this.doc,
        new Uint8Array(res.serverStateVector),
      );
      if (localDiff.byteLength > 2) {
        collaborationSocket.emitDocumentUpdate({
          roomId: this.roomId,
          update: localDiff,
        });
      }

      this.sessionId = res.sessionId;
      this.userColor = res.participant.color;
      this.setLocalAwareness(res.participant);
      this.callbacks?.onParticipantsChange(res.participants);
      this.callbacks?.onFilesMetadataChange(this.extractProjectFiles());
      this.callbacks?.onStatusChange('connected', null);
      this.callbacks?.onUserEvent('Reconnected and synchronized document state.', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Reconnection failed.';
      this.callbacks?.onStatusChange('error', message);
    }
  }

  async leaveRoom(): Promise<void> {
    const activeRoom = this.roomId;
    if (this.awareness && this.doc) {
      removeAwarenessStates(this.awareness, [this.doc.clientID], 'local-leave');
    }

    this.roomId = null;
    this.sessionId = null;

    this.destroyDocAndBinding();
    this.detachSocketListeners();

    if (activeRoom) {
      await collaborationSocket.leaveRoom(activeRoom);
    }

    this.callbacks?.onParticipantsChange([]);
    this.callbacks?.onStatusChange('disconnected', null);
  }

  /**
   * Binds a Monaco editor instance + text model to the Y.Text for `fileId`.
   * Destroys any previous binding cleanly to prevent duplicates.
   */
  async bindEditor(
    editor: MonacoEditorType.IStandaloneCodeEditor,
    fileId: string,
  ): Promise<void> {
    if (!this.doc || !this.awareness) return;

    const model = editor.getModel();
    if (!model) return;

    if (this.binding && this.boundFileId === fileId) {
      return;
    }

    this.unbindEditor();

    const yText = this.doc.getText(this.getFileTextKey(fileId));
    const { MonacoBinding } = await import('y-monaco');

    // Guard in case room/file changed while importing y-monaco.
    if (!this.doc || !this.awareness || editor.getModel() !== model) {
      return;
    }

    this.binding = new MonacoBinding(
      yText,
      model,
      new Set([editor]),
      this.awareness,
    );
    this.boundFileId = fileId;
  }

  unbindEditor(): void {
    if (this.binding) {
      this.binding.destroy();
      this.binding = null;
      this.boundFileId = null;
    }
  }

  syncFileCreated(file: ProjectFile): void {
    if (!this.doc || !this.roomId) return;
    this.doc.transact(() => {
      const filesMap = this.doc!.getMap<SharedFileMetadata>(FILES_MAP_KEY);
      filesMap.set(file.id, {
        id: file.id,
        name: file.name,
        path: file.path,
        language: file.language,
        parentId: file.parentId,
        type: file.type,
        createdAt: file.createdAt,
        updatedAt: file.updatedAt,
      });
      if (file.type === 'file') {
        const yText = this.doc!.getText(this.getFileTextKey(file.id));
        if (yText.length === 0 && file.content.length > 0) {
          yText.insert(0, file.content);
        }
      }
    }, 'local-file-op');
  }

  syncFilesMetadata(files: ProjectFile[]): void {
    if (!this.doc || !this.roomId) return;
    this.doc.transact(() => {
      const filesMap = this.doc!.getMap<SharedFileMetadata>(FILES_MAP_KEY);
      const validIds = new Set(files.map((f) => f.id));

      for (const existingId of Array.from(filesMap.keys())) {
        if (!validIds.has(existingId)) {
          filesMap.delete(existingId);
        }
      }

      for (const file of files) {
        filesMap.set(file.id, {
          id: file.id,
          name: file.name,
          path: file.path,
          language: file.language,
          parentId: file.parentId,
          type: file.type,
          createdAt: file.createdAt,
          updatedAt: file.updatedAt,
        });
      }
    }, 'local-file-op');
  }

  extractProjectFiles(): ProjectFile[] {
    if (!this.doc) return [];
    const filesMap = this.doc.getMap<SharedFileMetadata>(FILES_MAP_KEY);
    const result: ProjectFile[] = [];

    filesMap.forEach((meta) => {
      const content =
        meta.type === 'file'
          ? this.doc!.getText(this.getFileTextKey(meta.id)).toString()
          : '';
      result.push({ ...meta, content });
    });

    return result;
  }

  getActiveRoomId(): string | null {
    return this.roomId;
  }

  getSessionId(): string | null {
    return this.sessionId;
  }

  getUserColor(): string {
    return this.userColor;
  }

  isActive(): boolean {
    return this.roomId !== null && this.doc !== null;
  }

  private destroyDocAndBinding(): void {
    this.unbindEditor();

    if (this.awarenessTimer !== null) {
      window.clearTimeout(this.awarenessTimer);
      this.awarenessTimer = null;
    }
    this.pendingAwarenessClients.clear();

    if (this.awareness) {
      this.awareness.off('update', this.handleAwarenessUpdate);
      this.awareness.destroy();
      this.awareness = null;
    }

    if (this.doc) {
      this.doc.getMap<SharedFileMetadata>(FILES_MAP_KEY).unobserve(this.handleFilesMapChange);
      this.doc.off('update', this.handleDocUpdate);
      this.doc.destroy();
      this.doc = null;
    }
  }
}

export const collaborationProvider = new CollaborationEditorProvider();
