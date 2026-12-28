"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const parsedPort = Number(process.env.PORT ?? 4000);
exports.env = {
    port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 4000,
    clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:3000',
    nodeEnv: process.env.NODE_ENV ?? 'development',
    isDev: (process.env.NODE_ENV ?? 'development') === 'development',
};
