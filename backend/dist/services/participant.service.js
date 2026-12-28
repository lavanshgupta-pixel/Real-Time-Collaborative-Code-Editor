"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InMemoryParticipantService = void 0;
const ids_js_1 = require("../utils/ids.js");
class InMemoryParticipantService {
    colorSequence = new Map();
    addParticipant(room, socketId, displayName) {
        const sessionId = (0, ids_js_1.generateSessionId)();
        const seq = this.colorSequence.get(room.roomId) ?? 0;
        this.colorSequence.set(room.roomId, seq + 1);
        const participant = {
            sessionId,
            socketId,
            displayName,
            color: (0, ids_js_1.pickParticipantColor)(seq),
            status: 'online',
            joinedAt: new Date().toISOString(),
        };
        room.participants.set(sessionId, participant);
        room.socketToSession.set(socketId, sessionId);
        return participant;
    }
    removeBySocket(room, socketId) {
        const sessionId = room.socketToSession.get(socketId);
        if (!sessionId)
            return undefined;
        room.socketToSession.delete(socketId);
        const participant = room.participants.get(sessionId);
        room.participants.delete(sessionId);
        if (room.participants.size === 0) {
            this.colorSequence.delete(room.roomId);
        }
        return participant;
    }
    getBySocket(room, socketId) {
        const sessionId = room.socketToSession.get(socketId);
        if (!sessionId)
            return undefined;
        return room.participants.get(sessionId);
    }
    listParticipants(room) {
        return Array.from(room.participants.values());
    }
}
exports.InMemoryParticipantService = InMemoryParticipantService;
