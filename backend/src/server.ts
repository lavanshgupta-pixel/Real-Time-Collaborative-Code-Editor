import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { DefaultCollaborationService } from './services/collaboration.service.js';
import { createRoomController } from './controllers/room.controller.js';
import { registerSocketHandlers } from './sockets/registerSocketHandlers.js';
import { errorHandler } from './middleware/errorHandler.js';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from './types/collaboration.types.js';

export function createCollaborationServer() {
  const app = express();
  const allowedOrigins = env.clientOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  const collaborationService = new DefaultCollaborationService();
  const roomController = createRoomController(collaborationService);

  app.get('/health', roomController.health);
  app.get('/api/rooms/:roomId', roomController.getRoom);
  app.use(errorHandler);

  const httpServer = http.createServer(app);
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    maxHttpBufferSize: 5 * 1024 * 1024, // 5 MB
  });

  registerSocketHandlers(io, collaborationService);

  return { app, httpServer, io, collaborationService };
}

const isMainModule =
  typeof process !== 'undefined' &&
  process.argv[1] !== undefined &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));

if (isMainModule) {
  const { httpServer } = createCollaborationServer();
  httpServer.listen(env.port, () => {
    console.log(
      `[CollabCode Backend] Listening on http://localhost:${env.port} (CORS origin: ${env.clientOrigin})`,
    );
  });
}
