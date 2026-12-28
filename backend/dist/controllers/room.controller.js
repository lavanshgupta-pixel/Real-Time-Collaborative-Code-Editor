"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRoomController = createRoomController;
const validation_js_1 = require("../utils/validation.js");
function createRoomController(collaborationService) {
    return {
        health(_req, res) {
            res.json({
                status: 'ok',
                service: 'collabcode-backend',
                phase: 2,
                activeRooms: collaborationService.listRooms().length,
                timestamp: new Date().toISOString(),
            });
        },
        getRoom(req, res) {
            const parsed = validation_js_1.roomIdSchema.safeParse(req.params.roomId);
            if (!parsed.success) {
                res.status(400).json({
                    ok: false,
                    code: 'INVALID_ROOM_ID',
                    message: parsed.error.issues[0]?.message ?? 'Invalid room ID.',
                });
                return;
            }
            const summary = collaborationService.getRoomSummary(parsed.data);
            if (!summary) {
                res.status(404).json({
                    ok: false,
                    code: 'ROOM_NOT_FOUND',
                    message: 'Collaboration room not found.',
                });
                return;
            }
            res.json({ ok: true, room: summary });
        },
    };
}
