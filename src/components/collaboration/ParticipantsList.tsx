'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { useEditorStore } from '@/store/editor-store';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  return (name.slice(0, 2) || 'G').toUpperCase();
}

export function ParticipantsList() {
  const participants = useEditorStore((state) => state.participants);
  const sessionId = useEditorStore((state) => state.sessionId);
  const [open, setOpen] = useState(false);

  if (participants.length === 0) {
    return null;
  }

  const visible = participants.slice(0, 3);
  const overflow = participants.length - visible.length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={`${participants.length} active participant${participants.length === 1 ? '' : 's'}`}
        className="flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <div className="flex -space-x-1.5">
          {visible.map((peer) => (
            <span
              key={peer.sessionId}
              style={{ backgroundColor: peer.color }}
              title={`${peer.displayName}${peer.sessionId === sessionId ? ' (You)' : ''}`}
              className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--bg-panel)] text-[9px] font-bold text-white"
            >
              {getInitials(peer.displayName)}
            </span>
          ))}
          {overflow > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--bg-panel)] bg-[var(--bg-elevated)] text-[9px] font-semibold text-[var(--text-secondary)]">
              +{overflow}
            </span>
          )}
        </div>
        <span className="hidden items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] sm:inline-flex">
          <Users className="h-3 w-3" />
          {participants.length}
        </span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute right-0 z-40 mt-1.5 w-60 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-xl">
            <div className="mb-1.5 flex items-center justify-between border-b border-[var(--border-subtle)] px-1.5 pb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Participants
              </span>
              <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                {participants.length} online
              </span>
            </div>

            <ul className="max-h-56 space-y-1 overflow-y-auto">
              {participants.map((peer) => {
                const isYou = peer.sessionId === sessionId;
                return (
                  <li
                    key={peer.sessionId}
                    className="flex items-center justify-between rounded px-1.5 py-1.5 text-xs hover:bg-[var(--bg-hover)]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        style={{ backgroundColor: peer.color }}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      >
                        {getInitials(peer.displayName)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--text-primary)]">
                          {peer.displayName}{' '}
                          {isYou && (
                            <span className="text-[10px] font-normal text-[var(--text-muted)]">
                              (you)
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-emerald-400"
                      title={peer.status}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
