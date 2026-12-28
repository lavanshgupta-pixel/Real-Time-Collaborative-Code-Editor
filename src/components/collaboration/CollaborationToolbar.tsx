'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, LogIn, LogOut, Plus, Wifi, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import { Button } from '@/components/ui/Button';
import { ParticipantsList } from './ParticipantsList';

export function CollaborationToolbar() {
  const router = useRouter();
  const roomId = useEditorStore((state) => state.roomId);
  const status = useEditorStore((state) => state.collaborationStatus);
  const createCollabRoom = useEditorStore((state) => state.createCollabRoom);
  const leaveCollabRoom = useEditorStore((state) => state.leaveCollabRoom);
  const setJoinDialogOpen = useEditorStore((state) => state.setJoinDialogOpen);
  const showNotification = useEditorStore((state) => state.showNotification);

  const [copied, setCopied] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    setCreating(true);
    const createdRoomId = await createCollabRoom();
    setCreating(false);
    if (createdRoomId) {
      router.push(`/editor/room/${createdRoomId}`);
    }
  };

  const handleCopyInvite = async () => {
    if (!roomId) return;
    const url = `${window.location.origin}/editor/room/${roomId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showNotification('Invitation link copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showNotification(`Room URL: ${url}`, 'info');
    }
  };

  const handleLeave = async () => {
    await leaveCollabRoom();
    router.push('/');
  };

  if (!roomId) {
    return (
      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void handleCreate()}
          disabled={creating}
          title="Create a real-time collaboration room"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">{creating ? 'Creating...' : 'New Room'}</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setJoinDialogOpen(true)}
          title="Join an existing room by ID"
        >
          <LogIn className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Join</span>
        </Button>
      </div>
    );
  }

  const statusMeta = (() => {
    switch (status) {
      case 'connected':
        return { label: 'Connected', className: 'text-emerald-400', Icon: Wifi };
      case 'connecting':
        return { label: 'Connecting...', className: 'text-amber-400', Icon: Wifi };
      case 'reconnecting':
        return { label: 'Reconnecting...', className: 'text-amber-400', Icon: Wifi };
      case 'error':
        return { label: 'Error', className: 'text-red-400', Icon: WifiOff };
      default:
        return { label: 'Disconnected', className: 'text-[var(--text-muted)]', Icon: WifiOff };
    }
  })();

  const StatusIcon = statusMeta.Icon;

  return (
    <div className="flex items-center gap-1.5">
      <div
        className="hidden items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] xl:inline-flex"
        title={`Collaboration status: ${statusMeta.label}`}
      >
        <StatusIcon className={cn('h-3 w-3', statusMeta.className)} />
        <span className={statusMeta.className}>{statusMeta.label}</span>
      </div>

      <button
        type="button"
        onClick={() => void handleCopyInvite()}
        title="Copy room invitation link"
        className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 font-mono text-[11px] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <span className="hidden sm:inline">{roomId}</span>
        {copied ? (
          <Check className="h-3 w-3 text-emerald-400" />
        ) : (
          <Copy className="h-3 w-3 text-[var(--text-muted)]" />
        )}
      </button>

      <ParticipantsList />

      <Button
        variant="ghost"
        size="icon"
        onClick={() => void handleLeave()}
        title="Leave room"
        aria-label="Leave collaboration room"
      >
        <LogOut className="h-3.5 w-3.5 text-red-400" />
      </Button>
    </div>
  );
}
