import { z } from 'zod';

export const ROOM_ID_PATTERN = /^[a-zA-Z0-9_-]{4,36}$/;

export const roomIdSchema = z
  .string()
  .trim()
  .regex(ROOM_ID_PATTERN, 'Room ID must be 4-36 alphanumeric, dash, or underscore characters.');

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Display name is required.')
  .max(32, 'Display name must be 32 characters or fewer.');

export function isBinaryUpdate(value: unknown): value is Uint8Array {
  return value instanceof Uint8Array || Buffer.isBuffer(value);
}

export function toUint8Array(value: Uint8Array | Buffer): Uint8Array {
  if (Buffer.isBuffer(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  return value;
}

export const MAX_BINARY_UPDATE_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
