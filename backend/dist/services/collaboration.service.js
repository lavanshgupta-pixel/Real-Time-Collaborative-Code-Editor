"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefaultCollaborationService = void 0;
const participant_service_js_1 = require("./participant.service.js");
const room_service_js_1 = require("./room.service.js");
const document_service_js_1 = require("./document.service.js");
const ids_js_1 = require("../utils/ids.js");
class DefaultCollaborationService {
    rooms;
    participants;
    documents;
    constructor(rooms = new room_service_js_1.InMemoryRoomService(), participants = new participant_service_js_1.InMemoryParticipantService(), documents = new document_service_js_1.YjsDocumentService()) {
        this.rooms = rooms;
        this.participants = participants;
        this.documents = documents;
    }
    createRoom(socketId, displayName, initialState) {
        let roomId = (0, ids_js_1.generateRoomId)();
        while (this.rooms.hasRoom(roomId)) {
            roomId = (0, ids_js_1.generateRoomId)();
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
    joinRoom(roomId, socketId, displayName, clientStateVector) {
        const room = this.rooms.getRoom(roomId);
        if (!room)
            return null;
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
    leaveRoom(roomId, socketId) {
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
    applyDocumentUpdate(roomId, socketId, update) {
        const participant = this.validateMembership(roomId, socketId);
        if (!participant)
            return null;
        this.documents.applyUpdate(roomId, update, socketId);
        return participant;
    }
    syncDocument(roomId, socketId, stateVector) {
        const participant = this.validateMembership(roomId, socketId);
        if (!participant)
            return null;
        const diffUpdate = this.documents.encodeStateAsUpdate(roomId, stateVector);
        const serverStateVector = this.documents.encodeStateVector(roomId);
        return { diffUpdate, serverStateVector };
    }
    validateMembership(roomId, socketId) {
        const room = this.rooms.getRoom(roomId);
        if (!room)
            return null;
        return this.participants.getBySocket(room, socketId) ?? null;
    }
    findRoomsForSocket(socketId) {
        const summaries = this.rooms.listRooms();
        const joined = [];
        for (const summary of summaries) {
            const room = this.rooms.getRoom(summary.roomId);
            if (room && room.socketToSession.has(socketId)) {
                joined.push(summary.roomId);
            }
        }
        return joined;
    }
    getRoomSummary(roomId) {
        return this.rooms.getSummary(roomId);
    }
    listRooms() {
        return this.rooms.listRooms();
    }
}
exports.DefaultCollaborationService = DefaultCollaborationService;
