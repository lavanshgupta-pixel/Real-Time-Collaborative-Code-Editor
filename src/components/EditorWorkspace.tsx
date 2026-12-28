'use client';

import { useEffect, useRef } from 'react';
import { CheckCircle2, Info, Loader2, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import { useLocalPersistence } from '@/hooks/useLocalPersistence';
import { TopBar } from '@/components/layout/TopBar';
import { Sidebar } from '@/components/layout/Sidebar';
import { StatusBar } from '@/components/layout/StatusBar';
import { EditorTabs } from '@/components/editor/EditorTabs';
import { EditorToolbar } from '@/components/editor/EditorToolbar';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { EditorSettings } from '@/components/editor/EditorSettings';
import { BottomPanel } from '@/components/panels/BottomPanel';
import { JoinRoomDialog } from '@/components/collaboration/JoinRoomDialog';

interface EditorWorkspaceProps {
  initialRoomId?: string;
}

export function EditorWorkspace({ initialRoomId }: EditorWorkspaceProps) {
  useLocalPersistence();

  const isHydrated = useEditorStore((state) => state.isHydrated);
  const theme = useEditorStore((state) => state.settings.theme);
  const sidebarOpen = useEditorStore((state) => state.sidebarOpen);
  const setSidebarOpen = useEditorStore((state) => state.setSidebarOpen);
  const roomId = useEditorStore((state) => state.roomId);
  const joinCollabRoom = useEditorStore((state) => state.joinCollabRoom);
  const notification = useEditorStore((state) => state.notification);
  const clearNotification = useEditorStore((state) => state.clearNotification);
  const attemptedAutoJoinRef = useRef<string | null>(null);

  // Auto-join room when navigating directly to /editor/room/[roomId]
  useEffect(() => {
    if (!isHydrated || !initialRoomId) return;
    if (roomId === initialRoomId) return;
    if (attemptedAutoJoinRef.current === initialRoomId) return;
    attemptedAutoJoinRef.current = initialRoomId;

    const guestName = `Guest-${Math.floor(100 + Math.random() * 900)}`;
    void joinCollabRoom(initialRoomId, guestName);
  }, [isHydrated, initialRoomId, roomId, joinCollabRoom]);

  // Sync theme attribute to <html> so CSS variables apply cleanly across portals/modals.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Global keyboard shortcut: Ctrl/Cmd+B toggles Explorer sidebar.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setSidebarOpen(!sidebarOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen, setSidebarOpen]);

  if (!isHydrated) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[var(--bg-app)] text-xs text-[var(--text-secondary)]">
        <Loader2 className="mb-2 h-5 w-5 animate-spin text-[var(--accent)]" />
        Initializing workspace...
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      <TopBar />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <Sidebar />

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <EditorTabs />
          <EditorToolbar />
          <CodeEditor />
          <BottomPanel />
        </main>
      </div>

      <StatusBar />
      <EditorSettings />
      <JoinRoomDialog />

      {/* Transient toast notification */}
      {notification && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            'fixed right-4 bottom-9 z-40 flex max-w-sm items-start gap-2 rounded-md border px-3 py-2 text-xs shadow-lg',
            notification.tone === 'success' &&
              'border-emerald-500/40 bg-[var(--bg-surface)] text-emerald-300',
            notification.tone === 'error' &&
              'border-red-500/40 bg-[var(--bg-surface)] text-red-300',
            notification.tone === 'info' &&
              'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
          )}
        >
          {notification.tone === 'success' && (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          )}
          {notification.tone === 'error' && (
            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
          )}
          {notification.tone === 'info' && (
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          )}
          <span className="min-w-0 flex-1 leading-relaxed">{notification.message}</span>
          <button
            type="button"
            onClick={clearNotification}
            aria-label="Dismiss notification"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
