"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSocketHandlers = registerSocketHandlers;
const validation_js_1 = require("../utils/validation.js");
function makeError(code, message) {
    return { ok: false, code, message };
}
function registerSocketHandlers(io, collaborationService) {
    io.on('connection', (socket) => {
        const leaveAllRooms = () => {
            const activeRooms = collaborationService.findRoomsForSocket(socket.id);
            for (const roomId of activeRooms) {
                const result = collaborationService.leaveRoom(roomId, socket.id);
                void socket.leave(roomId);
                if (result.removed) {
                    socket.to(roomId).emit('user:left', {
                        roomId,
                        sessionId: result.removed.sessionId,
                        displayName: result.removed.displayName,
                    });
                }
                if (!result.roomDestroyed) {
                    io.to(roomId).emit('room:participants', {
                        roomId,
                        participants: result.participants,
                    });
                }
            }
        };
        socket.on('room:create', (payload, ack) => {
            if (typeof ack !== 'function')
                return;
            try {
                const nameResult = validation_js_1.displayNameSchema.safeParse(payload?.displayName ?? 'Guest');
                if (!nameResult.success) {
                    ack(makeError('INVALID_PAYLOAD', nameResult.error.issues[0]?.message ?? 'Invalid display name.'));
                    return;
                }
                let initialState;
                if (payload?.initialState !== undefined) {
                    if (!(0, validation_js_1.isBinaryUpdate)(payload.initialState)) {
                        ack(makeError('INVALID_PAYLOAD', 'Initial document state must be binary.'));
                        return;
                    }
                    const normalized = (0, validation_js_1.toUint8Array)(payload.initialState);
                    if (normalized.byteLength > validation_js_1.MAX_BINARY_UPDATE_BYTES) {
                        ack(makeError('INVALID_PAYLOAD', 'Initial document state exceeds maximum size.'));
                        return;
                    }
                    initialState = normalized;
                }
                // Leave any previous room before creating/entering a new one.
                leaveAllRooms();
                const created = collaborationService.createRoom(socket.id, nameResult.data, initialState);
                void socket.join(created.roomId);
                socket.emit('room:created', {
                    roomId: created.roomId,
                    participantCount: created.participants.length,
                    createdAt: created.participant.joinedAt,
                });
                ack({
                    ok: true,
                    roomId: created.roomId,
                    sessionId: created.participant.sessionId,
                    participant: created.participant,
                    participants: created.participants,
                    documentState: created.documentState,
                });
            }
            catch (err) {
                console.error('[room:create]', err);
                ack(makeError('INTERNAL_ERROR', 'Failed to create collaboration room.'));
            }
        });
        socket.on('room:join', (payload, ack) => {
            if (typeof ack !== 'function')
                return;
            try {
                const roomResult = validation_js_1.roomIdSchema.safeParse(payload?.roomId);
                if (!roomResult.success) {
                    ack(makeError('INVALID_ROOM_ID', roomResult.error.issues[0]?.message ?? 'Invalid room ID.'));
                    return;
                }
                const nameResult = validation_js_1.displayNameSchema.safeParse(payload?.displayName ?? 'Guest');
                if (!nameResult.success) {
                    ack(makeError('INVALID_PAYLOAD', nameResult.error.issues[0]?.message ?? 'Invalid display name.'));
                    return;
                }
                let stateVector;
                if (payload?.stateVector !== undefined) {
                    if (!(0, validation_js_1.isBinaryUpdate)(payload.stateVector)) {
                        ack(makeError('INVALID_PAYLOAD', 'State vector must be binary.'));
                        return;
                    }
                    stateVector = (0, validation_js_1.toUint8Array)(payload.stateVector);
                }
                const roomId = roomResult.data;
                // If switching from a different room, leave it cleanly.
                const currentRooms = collaborationService.findRoomsForSocket(socket.id);
                for (const existingRoomId of currentRooms) {
                    if (existingRoomId !== roomId) {
                        const leaveResult = collaborationService.leaveRoom(existingRoomId, socket.id);
                        void socket.leave(existingRoomId);
                        if (leaveResult.removed) {
                            socket.to(existingRoomId).emit('user:left', {
                                roomId: existingRoomId,
                                sessionId: leaveResult.removed.sessionId,
                                displayName: leaveResult.removed.displayName,
                            });
                        }
                        if (!leaveResult.roomDestroyed) {
                            io.to(existingRoomId).emit('room:participants', {
                                roomId: existingRoomId,
                                participants: leaveResult.participants,
                            });
                        }
                    }
                }
                const joined = collaborationService.joinRoom(roomId, socket.id, nameResult.data, stateVector);
                if (!joined) {
                    ack(makeError('ROOM_NOT_FOUND', `Room "${roomId}" does not exist or has expired.`));
                    return;
                }
                void socket.join(roomId);
                socket.to(roomId).emit('user:joined', {
                    roomId,
                    participant: joined.participant,
                });
                io.to(roomId).emit('room:participants', {
                    roomId,
                    participants: joined.participants,
                });
                socket.emit('room:joined', {
                    roomId,
                    participant: joined.participant,
                });
                ack({
                    ok: true,
                    roomId,
                    sessionId: joined.participant.sessionId,
                    participant: joined.participant,
                    participants: joined.participants,
                    documentState: joined.documentState,
                    serverStateVector: joined.serverStateVector,
                });
            }
            catch (err) {
                console.error('[room:join]', err);
                ack(makeError('INTERNAL_ERROR', 'Failed to join collaboration room.'));
            }
        });
        socket.on('room:leave', (payload, ack) => {
            try {
                const roomResult = validation_js_1.roomIdSchema.safeParse(payload?.roomId);
                if (!roomResult.success) {
                    if (typeof ack === 'function') {
                        ack(makeError('INVALID_ROOM_ID', 'Invalid room ID.'));
                    }
                    return;
                }
                const roomId = roomResult.data;
                const result = collaborationService.leaveRoom(roomId, socket.id);
                void socket.leave(roomId);
                if (result.removed) {
                    socket.to(roomId).emit('user:left', {
                        roomId,
                        sessionId: result.removed.sessionId,
                        displayName: result.removed.displayName,
                    });
                }
                if (!result.roomDestroyed) {
                    io.to(roomId).emit('room:participants', {
                        roomId,
                        participants: result.participants,
                    });
                }
                if (typeof ack === 'function') {
                    ack({ ok: true, roomId });
                }
            }
            catch (err) {
                console.error('[room:leave]', err);
                if (typeof ack === 'function') {
                    ack(makeError('INTERNAL_ERROR', 'Failed to leave room.'));
                }
            }
        });
        socket.on('document:update', (payload) => {
            try {
                const roomResult = validation_js_1.roomIdSchema.safeParse(payload?.roomId);
                if (!roomResult.success || !(0, validation_js_1.isBinaryUpdate)(payload?.update)) {
                    socket.emit('room:error', makeError('INVALID_PAYLOAD', 'Malformed document update.'));
                    return;
                }
                const update = (0, validation_js_1.toUint8Array)(payload.update);
                if (update.byteLength === 0 || update.byteLength > validation_js_1.MAX_BINARY_UPDATE_BYTES) {
                    socket.emit('room:error', makeError('INVALID_PAYLOAD', 'Invalid document update size.'));
                    return;
                }
                const sender = collaborationService.applyDocumentUpdate(roomResult.data, socket.id, update);
                if (!sender) {
                    socket.emit('room:error', makeError('NOT_IN_ROOM', 'You are not a member of this collaboration room.'));
                    return;
                }
                // Broadcast incremental update only to OTHER participants in the same room.
                socket.to(roomResult.data).emit('document:update', {
                    roomId: roomResult.data,
                    update,
                    senderSessionId: sender.sessionId,
                });
            }
            catch (err) {
                console.error('[document:update]', err);
                socket.emit('room:error', makeError('INTERNAL_ERROR', 'Could not process document update.'));
            }
        });
        socket.on('document:sync', (payload, ack) => {
            if (typeof ack !== 'function')
                return;
            try {
                const roomResult = validation_js_1.roomIdSchema.safeParse(payload?.roomId);
                if (!roomResult.success || !(0, validation_js_1.isBinaryUpdate)(payload?.stateVector)) {
                    ack(makeError('INVALID_PAYLOAD', 'Invalid sync request.'));
                    return;
                }
                const stateVector = (0, validation_js_1.toUint8Array)(payload.stateVector);
                const synced = collaborationService.syncDocument(roomResult.data, socket.id, stateVector);
                if (!synced) {
                    ack(makeError('NOT_IN_ROOM', 'You are not a member of this collaboration room.'));
                    return;
                }
                ack({
                    ok: true,
                    diffUpdate: synced.diffUpdate,
                    serverStateVector: synced.serverStateVector,
                });
            }
            catch (err) {
                console.error('[document:sync]', err);
                ack(makeError('INTERNAL_ERROR', 'Document synchronization failed.'));
            }
        });
        socket.on('awareness:update', (payload) => {
            try {
                const roomResult = validation_js_1.roomIdSchema.safeParse(payload?.roomId);
                if (!roomResult.success || !(0, validation_js_1.isBinaryUpdate)(payload?.update)) {
                    return;
                }
                const update = (0, validation_js_1.toUint8Array)(payload.update);
                if (update.byteLength === 0 || update.byteLength > 256 * 1024) {
                    return;
                }
                const sender = collaborationService.validateMembership(roomResult.data, socket.id);
                if (!sender)
                    return;
                socket.to(roomResult.data).emit('awareness:update', {
                    roomId: roomResult.data,
                    update,
                    senderSessionId: sender.sessionId,
                });
            }
            catch (err) {
                console.error('[awareness:update]', err);
            }
        });
        socket.on('disconnect', () => {
            leaveAllRooms();
        });
    });
}
