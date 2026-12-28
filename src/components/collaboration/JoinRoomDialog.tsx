'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Users, X } from 'lucide-react';
import { useEditorStore } from '@/store/editor-store';
import { Button } from '@/components/ui/Button';

export function JoinRoomDialog() {
  const router = useRouter();
  const open = useEditorStore((state) => state.joinDialogOpen);
  const setOpen = useEditorStore((state) => state.setJoinDialogOpen);
  const defaultName = useEditorStore((state) => state.displayName);
  const joinCollabRoom = useEditorStore((state) => state.joinCollabRoom);

  const [roomId, setRoomId] = useState('');
  const [displayName, setDisplayName] = useState(defaultName === 'Guest' ? '' : defaultName);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRoomId = roomId.trim();
    const cleanName = displayName.trim();

    if (!cleanRoomId) {
      setError('Please enter a room ID.');
      return;
    }
    if (!/^[a-zA-Z0-9_-]{4,36}$/.test(cleanRoomId)) {
      setError('Room ID must be 4-36 letters, numbers, dashes, or underscores.');
      return;
    }
    if (!cleanName) {
      setError('Please enter your display name.');
      return;
    }

    setError(null);
    setSubmitting(true);
    const res = await joinCollabRoom(cleanRoomId, cleanName);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Could not join room.');
      return;
    }

    router.push(`/editor/room/${cleanRoomId}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Join Collaboration Room"
    >
      <div
        className="w-full max-w-sm rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Join Room
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen(false)}
            aria-label="Close join dialog"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 p-4 text-xs">
          <div>
            <label htmlFor="join-room-id" className="mb-1 block font-medium text-[var(--text-primary)]">
              Room ID
            </label>
            <input
              id="join-room-id"
              value={roomId}
              onChange={(e) => {
                setRoomId(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. a1b2-c3d4"
              autoFocus
              className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-app)] px-2.5 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label htmlFor="join-display-name" className="mb-1 block font-medium text-[var(--text-primary)]">
              Display Name
            </label>
            <input
              id="join-display-name"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Alex"
              maxLength={32}
              className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-app)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          {error && (
            <p className="rounded border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={submitting}>
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Join Room
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
