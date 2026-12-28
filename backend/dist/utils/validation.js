"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_BINARY_UPDATE_BYTES = exports.displayNameSchema = exports.roomIdSchema = exports.ROOM_ID_PATTERN = void 0;
exports.isBinaryUpdate = isBinaryUpdate;
exports.toUint8Array = toUint8Array;
const zod_1 = require("zod");
exports.ROOM_ID_PATTERN = /^[a-zA-Z0-9_-]{4,36}$/;
exports.roomIdSchema = zod_1.z
    .string()
    .trim()
    .regex(exports.ROOM_ID_PATTERN, 'Room ID must be 4-36 alphanumeric, dash, or underscore characters.');
exports.displayNameSchema = zod_1.z
    .string()
    .trim()
    .min(1, 'Display name is required.')
    .max(32, 'Display name must be 32 characters or fewer.');
function isBinaryUpdate(value) {
    return value instanceof Uint8Array || Buffer.isBuffer(value);
}
function toUint8Array(value) {
    if (Buffer.isBuffer(value)) {
        return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    }
    return value;
}
exports.MAX_BINARY_UPDATE_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
