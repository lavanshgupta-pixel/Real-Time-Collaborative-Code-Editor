import crypto from 'node:crypto';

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
] as const;

export function generateRoomId(): string {
  const raw = crypto.randomBytes(4).toString('hex');
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export function generateSessionId(): string {
  return `sess-${crypto.randomUUID().slice(0, 12)}`;
}

export function pickParticipantColor(index: number): string {
  return CURSOR_COLORS[Math.abs(index) % CURSOR_COLORS.length] ?? '#3b82f6';
}
