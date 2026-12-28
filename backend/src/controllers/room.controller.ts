import type { Request, Response } from 'express';
import type { CollaborationService } from '../services/collaboration.service.js';
import { roomIdSchema } from '../utils/validation.js';

export function createRoomController(collaborationService: CollaborationService) {
  return {
    health(_req: Request, res: Response): void {
      res.json({
        status: 'ok',
        service: 'collabcode-backend',
        phase: 2,
        activeRooms: collaborationService.listRooms().length,
        timestamp: new Date().toISOString(),
      });
    },

    getRoom(req: Request, res: Response): void {
      const parsed = roomIdSchema.safeParse(req.params.roomId);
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
