# Collaboration Architecture — CollabCode (Phase 2)

This document describes the real-time collaboration engine added in Phase 2 using **Yjs**, **y-monaco**, **y-protocols/awareness**, **Socket.IO**, and **Express/Node.js**.

---

## 1. High-Level Architecture

```mermaid
flowchart LR
    subgraph ClientA["Browser Client A (Next.js + Monaco)"]
        M1["Monaco Editor"]
        B1["y-monaco Binding"]
        P1["CollaborationEditorProvider"]
        Y1["Room Y.Doc + Awareness"]
        S1["Socket.IO Client"]
        M1 <--> B1 <--> Y1 <--> P1 <--> S1
    end

    subgraph Backend["Collaboration Backend (Node.js + Express + Socket.IO)"]
        SH["Socket Handlers"]
        CS["CollaborationService"]
        RS["RoomService (In-Memory)"]
        PS["ParticipantService"]
        DS["YjsDocumentService (1 Y.Doc / room)"]
        SH --> CS
        CS --> RS
        CS --> PS
        CS --> DS
    end

    subgraph ClientB["Browser Client B (Next.js + Monaco)"]
        S2["Socket.IO Client"]
        P2["CollaborationEditorProvider"]
        Y2["Room Y.Doc + Awareness"]
        B2["y-monaco Binding"]
        M2["Monaco Editor"]
        S2 <--> P2 <--> Y2 <--> B2 <--> M2
    end

    S1 <-->|"Incremental Binary Updates"| SH
    SH <-->|"Incremental Binary Updates"| S2
```

---

## 2. How Yjs Works in This Application

- **One `Y.Doc` per room** on both the backend (`YjsDocumentService`) and each connected client (`CollaborationEditorProvider`).
- **Shared file metadata:** `doc.getMap<SharedFileMetadata>('files')` keeps file/folder creation, renaming, deletion, and language selection consistent across all peers in a room.
- **Per-file content:** Each file uses its own `Y.Text` keyed as `file:<fileId>`. Editing one file never interferes with another.
- **Incremental CRDT updates:** Only binary delta updates from `doc.on('update')` are sent over Socket.IO. Full file contents are never broadcast on keystrokes.
- **Loop prevention:** Remote updates are applied with origin `'collab-remote'`, and the local `update` listener ignores updates originating from `'collab-remote'`.

---

## 3. Room Lifecycle

1. **Create (`room:create`):** Backend generates a unique room ID (`xxxx-xxxx`), creates a `Y.Doc`, applies optional initial state from the creator, assigns a server-generated `sessionId` and cursor color, joins the socket to the room, and returns the initial state.
2. **Join (`room:join`):** Validates room ID format and existence, registers a new participant, notifies peers (`user:joined`, `room:participants`), and sends the room's current Yjs document state (or delta if a client state vector is supplied) to the joining client.
3. **Edit (`document:update`):** Validates room membership and binary size (`<= 5 MB`), applies the update to the room's `Y.Doc`, and broadcasts to all *other* sockets in the room.
4. **Awareness (`awareness:update`):** Broadcasts throttled (~40ms) binary `y-protocols/awareness` updates containing remote cursor positions, selections, guest name, and assigned color.
5. **Leave / Disconnect (`room:leave`, `disconnect`):** Removes the participant, updates remaining peers (`user:left`, `room:participants`), and destroys the room's `Y.Doc` and map entry when the last participant leaves.

---

## 4. Reconnection Strategy

When Socket.IO reconnects after a transient network interruption:

1. `CollaborationEditorProvider` encodes the client's local Yjs state vector (`Y.encodeStateVector(doc)`).
2. It emits `room:join` with that `stateVector`.
3. The server replies with only the missing binary delta (`Y.encodeStateAsUpdate(serverDoc, clientStateVector)`) plus the server's own state vector.
4. The client applies the server delta **without discarding local unsynchronized edits**, and pushes back any local delta missing on the server (`Y.encodeStateAsUpdate(doc, serverStateVector)`).
5. Local awareness state is re-published so peers immediately see the reconnected cursor.

---

## 5. Socket.IO Event Reference

### Client -> Server

| Event | Payload | Acknowledgement |
| --- | --- | --- |
| `room:create` | `{ displayName, initialState? }` | `{ ok, roomId, sessionId, participant, participants, documentState }` |
| `room:join` | `{ roomId, displayName, stateVector? }` | `{ ok, roomId, sessionId, participant, participants, documentState, serverStateVector }` |
| `room:leave` | `{ roomId }` | `{ ok, roomId }` |
| `document:update` | `{ roomId, update }` | — |
| `document:sync` | `{ roomId, stateVector }` | `{ ok, diffUpdate, serverStateVector }` |
| `awareness:update` | `{ roomId, update }` | — |

### Server -> Client

| Event | Payload |
| --- | --- |
| `room:created` | `{ roomId, participantCount, createdAt }` |
| `room:joined` | `{ roomId, participant }` |
| `room:participants` | `{ roomId, participants }` |
| `room:error` | `{ ok: false, code, message }` |
| `document:update` | `{ roomId, update, senderSessionId }` |
| `awareness:update` | `{ roomId, update, senderSessionId }` |
| `user:joined` | `{ roomId, participant }` |
| `user:left` | `{ roomId, sessionId, displayName }` |

---

## 6. REST Endpoints (Backend)

- `GET /health` — Server status and active room count.
- `GET /api/rooms/:roomId` — Returns room summary (`roomId`, `participantCount`, `createdAt`) or `404`.

---

## 7. Running Frontend & Backend

### Backend (port 4000)

```powershell
cd backend
npm.cmd install
npm.cmd run dev
```

### Frontend (port 3000)

```powershell
npm.cmd run dev
```

Visit `http://localhost:3000`, click **New Room**, then copy and open the generated `/editor/room/<roomId>` link in a second browser tab or window.

---

## 8. Future Migration to Redis & PostgreSQL (Phase 3+)

- **Redis:** Replace `InMemoryRoomService` with a Redis-backed implementation and add `@socket.io/redis-adapter` + Redis pub/sub for multi-instance horizontal scaling.
- **PostgreSQL:** Persist periodic Yjs document snapshots (`Y.encodeStateAsUpdate`) and project metadata so rooms survive server restarts.
- **Auth:** Attach JWT/session verification in Socket.IO middleware before allowing `room:create` or `room:join`.
