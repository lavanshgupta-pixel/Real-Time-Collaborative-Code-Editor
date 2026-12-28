"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRoomId = generateRoomId;
exports.generateSessionId = generateSessionId;
exports.pickParticipantColor = pickParticipantColor;
const node_crypto_1 = __importDefault(require("node:crypto"));
const CURSOR_COLORS = [
    '#3b82f6', // blue
    '#10b981', // emerald
    '#f59e0b', // amber
    '#ec4899', // pink
    '#8b5cf6', // violet
    '#06b6d4', // cyan
    '#f97316', // orange
    '#14b8a6', // teal
    '#e11d48', // rose
    '#6366f1', // indigo
];
function generateRoomId() {
    const raw = node_crypto_1.default.randomBytes(4).toString('hex');
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}
function generateSessionId() {
    return `sess-${node_crypto_1.default.randomUUID().slice(0, 12)}`;
}
function pickParticipantColor(index) {
    return CURSOR_COLORS[Math.abs(index) % CURSOR_COLORS.length] ?? '#3b82f6';
}
