import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { io as createClient, type Socket } from 'socket.io-client';
import * as Y from 'yjs';
import { createCollaborationServer } from '../src/server.js';
import type {
  ClientToServerEvents,
  RoomCreateSuccess,
  RoomJoinSuccess,
  ServerToClientEvents,
} from '../src/types/collaboration.types.js';

type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

function waitForEvent<T>(socket: TestSocket, event: keyof ServerToClientEvents): Promise<T> {
  return new Promise((resolve) => {
    socket.once(event, (data: unknown) => resolve(data as T));
  });
}

describe('Phase 2 Collaboration Engine', () => {
  const serverBundle = createCollaborationServer();
  let serverUrl = '';
  const openSockets: TestSocket[] = [];

  function connectClient(): TestSocket {
    const client: TestSocket = createClient(serverUrl, {
      transports: ['websocket'],
      forceNew: true,
    });
    openSockets.push(client);
    return client;
  }

  before(async () => {
    await new Promise<void>((resolve) => {
      serverBundle.httpServer.listen(0, () => resolve());
    });
    const addr = serverBundle.httpServer.address();
    assert.ok(addr && typeof addr === 'object');
    serverUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    for (const s of openSockets) {
      s.disconnect();
    }
    serverBundle.io.close();
    await new Promise<void>((resolve) => {
      serverBundle.httpServer.close(() => resolve());
    });
  });

  it('creates a room, joins a second user, and rejects invalid/missing rooms', async () => {
    const userA = connectClient();
    const userB = connectClient();

    const docA = new Y.Doc();
    docA.getText('file:index').insert(0, 'console.log("hello");');

    const created = await new Promise<RoomCreateSuccess>((resolve, reject) => {
      userA.emit(
        'room:create',
        { displayName: 'Alice', initialState: Y.encodeStateAsUpdate(docA) },
        (res) => {
          if (res.ok) resolve(res);
          else reject(new Error(res.message));
        },
      );
    });

    assert.ok(created.roomId);
    assert.equal(created.participants.length, 1);

    // Invalid room ID rejected
    const invalidRes = await new Promise<{ ok: boolean; code?: string }>((resolve) => {
      userB.emit('room:join', { roomId: '!!', displayName: 'Bob' }, (res) => resolve(res));
    });
    assert.equal(invalidRes.ok, false);
    assert.equal(invalidRes.code, 'INVALID_ROOM_ID');

    // Non-existent room rejected
    const missingRes = await new Promise<{ ok: boolean; code?: string }>((resolve) => {
      userB.emit('room:join', { roomId: 'zzzz-9999', displayName: 'Bob' }, (res) => resolve(res));
    });
    assert.equal(missingRes.ok, false);
    assert.equal(missingRes.code, 'ROOM_NOT_FOUND');

    // Valid join receives initial Yjs state
    const joined = await new Promise<RoomJoinSuccess>((resolve, reject) => {
      userB.emit('room:join', { roomId: created.roomId, displayName: 'Bob' }, (res) => {
        if (res.ok) resolve(res);
        else reject(new Error(res.message));
      });
    });

    const docB = new Y.Doc();
    Y.applyUpdate(docB, new Uint8Array(joined.documentState));
    assert.equal(docB.getText('file:index').toString(), 'console.log("hello");');
    assert.equal(joined.participants.length, 2);

    // Leave cleans up room when empty
    await new Promise<void>((resolve) => {
      userB.emit('room:leave', { roomId: created.roomId }, () => resolve());
    });
    assert.equal(serverBundle.collaborationService.getRoomSummary(created.roomId)?.participantCount, 1);

    await new Promise<void>((resolve) => {
      userA.emit('room:leave', { roomId: created.roomId }, () => resolve());
    });
    assert.equal(serverBundle.collaborationService.getRoomSummary(created.roomId), undefined);

    docA.destroy();
    docB.destroy();
  });

  it('merges concurrent Yjs edits without overwriting and isolates rooms', async () => {
    const alice = connectClient();
    const bob = connectClient();
    const charlie = connectClient();

    const docAlice = new Y.Doc();
    const docBob = new Y.Doc();
    const docCharlie = new Y.Doc();

    docAlice.getText('file:main').insert(0, 'Hello World');

    const room1 = await new Promise<RoomCreateSuccess>((resolve) => {
      alice.emit(
        'room:create',
        { displayName: 'Alice', initialState: Y.encodeStateAsUpdate(docAlice) },
        (res) => resolve(res as RoomCreateSuccess),
      );
    });

    const room2 = await new Promise<RoomCreateSuccess>((resolve) => {
      charlie.emit(
        'room:create',
        { displayName: 'Charlie', initialState: Y.encodeStateAsUpdate(docCharlie) },
        (res) => resolve(res as RoomCreateSuccess),
      );
    });

    const bobJoined = await new Promise<RoomJoinSuccess>((resolve) => {
      bob.emit('room:join', { roomId: room1.roomId, displayName: 'Bob' }, (res) =>
        resolve(res as RoomJoinSuccess),
      );
    });

    Y.applyUpdate(docBob, new Uint8Array(bobJoined.documentState));

    // Wire incremental updates
    const aliceUpdateReceived = waitForEvent<{ update: Uint8Array }>(alice, 'document:update');
    const bobUpdateReceived = waitForEvent<{ update: Uint8Array }>(bob, 'document:update');

    let charlieGotLeak = false;
    charlie.on('document:update', () => {
      charlieGotLeak = true;
    });

    let updateFromAlice: Uint8Array = new Uint8Array();
    let updateFromBob: Uint8Array = new Uint8Array();

    docAlice.on('update', (u) => {
      updateFromAlice = u;
    });
    docBob.on('update', (u) => {
      updateFromBob = u;
    });

    // Simultaneous edits at different positions
    docAlice.getText('file:main').insert(0, '// A\n');
    docBob.getText('file:main').insert(11, '!');

    alice.emit('document:update', { roomId: room1.roomId, update: updateFromAlice });
    bob.emit('document:update', { roomId: room1.roomId, update: updateFromBob });

    const [toAlice, toBob] = await Promise.all([aliceUpdateReceived, bobUpdateReceived]);

    Y.applyUpdate(docAlice, new Uint8Array(toAlice.update));
    Y.applyUpdate(docBob, new Uint8Array(toBob.update));

    assert.equal(docAlice.getText('file:main').toString(), docBob.getText('file:main').toString());
    assert.ok(docAlice.getText('file:main').toString().includes('// A\n'));
    assert.ok(docAlice.getText('file:main').toString().includes('!'));
    assert.equal(charlieGotLeak, false, 'Room 2 must not receive Room 1 updates');

    // State-vector sync test (reconnect reconciliation)
    const lateDoc = new Y.Doc();
    const syncRes = await new Promise<{ ok: boolean; diffUpdate?: Uint8Array }>((resolve) => {
      alice.emit(
        'document:sync',
        { roomId: room1.roomId, stateVector: Y.encodeStateVector(lateDoc) },
        (res) => resolve(res),
      );
    });
    assert.equal(syncRes.ok, true);
    assert.ok(syncRes.diffUpdate);
    Y.applyUpdate(lateDoc, new Uint8Array(syncRes.diffUpdate));
    assert.equal(lateDoc.getText('file:main').toString(), docAlice.getText('file:main').toString());

    alice.emit('room:leave', { roomId: room1.roomId }, () => {});
    bob.emit('room:leave', { roomId: room1.roomId }, () => {});
    charlie.emit('room:leave', { roomId: room2.roomId }, () => {});

    docAlice.destroy();
    docBob.destroy();
    docCharlie.destroy();
    lateDoc.destroy();
  });
});
