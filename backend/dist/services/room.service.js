"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InMemoryRoomService = void 0;
class InMemoryRoomService {
    rooms = new Map();
    createRoom(roomId) {
        const existing = this.rooms.get(roomId);
        if (existing) {
            return existing;
        }
        const record = {
            roomId,
            createdAt: new Date().toISOString(),
            participants: new Map(),
            socketToSession: new Map(),
        };
        this.rooms.set(roomId, record);
        return record;
    }
    getRoom(roomId) {
        return this.rooms.get(roomId);
    }
    hasRoom(roomId) {
        return this.rooms.has(roomId);
    }
    deleteRoom(roomId) {
        return this.rooms.delete(roomId);
    }
    getSummary(roomId) {
        const room = this.rooms.get(roomId);
        if (!room)
            return undefined;
        return {
            roomId: room.roomId,
            participantCount: room.participants.size,
            createdAt: room.createdAt,
        };
    }
    listRooms() {
        return Array.from(this.rooms.values()).map((room) => ({
            roomId: room.roomId,
            participantCount: room.participants.size,
            createdAt: room.createdAt,
        }));
    }
}
exports.InMemoryRoomService = InMemoryRoomService;
