import * as Y from 'yjs';

/**
 * Yjs document lifecycle manager.
 * Maintains one Y.Doc per active collaboration room.
 * Replaceable or augmentable with Redis pub/sub + PostgreSQL snapshots in Phase 3+.
 */
export interface DocumentService {
  getOrCreateDoc(roomId: string): Y.Doc;
  getDoc(roomId: string): Y.Doc | undefined;
  applyUpdate(roomId: string, update: Uint8Array, origin?: unknown): void;
  encodeStateAsUpdate(roomId: string, encodedStateVector?: Uint8Array): Uint8Array;
  encodeStateVector(roomId: string): Uint8Array;
  destroyDoc(roomId: string): void;
}

export class YjsDocumentService implements DocumentService {
  private readonly docs = new Map<string, Y.Doc>();

  getOrCreateDoc(roomId: string): Y.Doc {
    const existing = this.docs.get(roomId);
    if (existing) {
      return existing;
    }

    const doc = new Y.Doc();
    this.docs.set(roomId, doc);
    return doc;
  }

  getDoc(roomId: string): Y.Doc | undefined {
    return this.docs.get(roomId);
  }

  applyUpdate(roomId: string, update: Uint8Array, origin: unknown = 'remote'): void {
    const doc = this.getOrCreateDoc(roomId);
    Y.applyUpdate(doc, update, origin);
  }

  encodeStateAsUpdate(roomId: string, encodedStateVector?: Uint8Array): Uint8Array {
    const doc = this.getOrCreateDoc(roomId);
    if (encodedStateVector && encodedStateVector.byteLength > 0) {
      return Y.encodeStateAsUpdate(doc, encodedStateVector);
    }
    return Y.encodeStateAsUpdate(doc);
  }

  encodeStateVector(roomId: string): Uint8Array {
    const doc = this.getOrCreateDoc(roomId);
    return Y.encodeStateVector(doc);
  }

  destroyDoc(roomId: string): void {
    const doc = this.docs.get(roomId);
    if (!doc) return;
    doc.destroy();
    this.docs.delete(roomId);
  }
}
