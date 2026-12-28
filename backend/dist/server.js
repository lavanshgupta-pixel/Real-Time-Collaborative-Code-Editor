"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCollaborationServer = createCollaborationServer;
const node_http_1 = __importDefault(require("node:http"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const socket_io_1 = require("socket.io");
const env_js_1 = require("./config/env.js");
const collaboration_service_js_1 = require("./services/collaboration.service.js");
const room_controller_js_1 = require("./controllers/room.controller.js");
const registerSocketHandlers_js_1 = require("./sockets/registerSocketHandlers.js");
const errorHandler_js_1 = require("./middleware/errorHandler.js");
function createCollaborationServer() {
    const app = (0, express_1.default)();
    const allowedOrigins = env_js_1.env.clientOrigin
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
    app.use((0, cors_1.default)({
        origin: allowedOrigins,
        credentials: true,
    }));
    app.use(express_1.default.json({ limit: '1mb' }));
    const collaborationService = new collaboration_service_js_1.DefaultCollaborationService();
    const roomController = (0, room_controller_js_1.createRoomController)(collaborationService);
    app.get('/health', roomController.health);
    app.get('/api/rooms/:roomId', roomController.getRoom);
    app.use(errorHandler_js_1.errorHandler);
    const httpServer = node_http_1.default.createServer(app);
    const io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: allowedOrigins,
            methods: ['GET', 'POST'],
            credentials: true,
        },
        maxHttpBufferSize: 5 * 1024 * 1024, // 5 MB
    });
    (0, registerSocketHandlers_js_1.registerSocketHandlers)(io, collaborationService);
    return { app, httpServer, io, collaborationService };
}
const isMainModule = typeof process !== 'undefined' &&
    process.argv[1] !== undefined &&
    (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));
if (isMainModule) {
    const { httpServer } = createCollaborationServer();
    httpServer.listen(env_js_1.env.port, () => {
        console.log(`[CollabCode Backend] Listening on http://localhost:${env_js_1.env.port} (CORS origin: ${env_js_1.env.clientOrigin})`);
    });
}
