'use client';

import { useRef } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Terminal as TerminalIcon,
  TerminalSquare,
  X,
} from 'lucide-react';
import { PANEL_HEIGHT_LIMITS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import { Button } from '@/components/ui/Button';
import type { BottomPanelTab } from '@/types/editor.types';

const TABS: { id: BottomPanelTab; label: string; icon: typeof TerminalIcon }[] = [
  { id: 'output', label: 'Output', icon: TerminalSquare },
  { id: 'problems', label: 'Problems', icon: AlertCircle },
  { id: 'terminal', label: 'Terminal', icon: TerminalIcon },
];

export function BottomPanel() {
  const bottomPanelOpen = useEditorStore((state) => state.bottomPanelOpen);
  const bottomPanelTab = useEditorStore((state) => state.bottomPanelTab);
  const bottomPanelHeight = useEditorStore((state) => state.bottomPanelHeight);
  const setBottomPanelOpen = useEditorStore((state) => state.setBottomPanelOpen);
  const setBottomPanelTab = useEditorStore((state) => state.setBottomPanelTab);
  const setBottomPanelHeight = useEditorStore((state) => state.setBottomPanelHeight);

  const dragStartY = useRef<number | null>(null);
  const dragStartHeight = useRef<number>(bottomPanelHeight);

  if (!bottomPanelOpen) {
    return null;
  }

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragStartY.current = e.clientY;
    dragStartHeight.current = bottomPanelHeight;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    const delta = dragStartY.current - e.clientY;
    const nextHeight = Math.min(
      PANEL_HEIGHT_LIMITS.max,
      Math.max(PANEL_HEIGHT_LIMITS.min, dragStartHeight.current + delta),
    );
    setBottomPanelHeight(nextHeight);
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartY.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <section
      aria-label="Bottom panel"
      style={{ height: `${bottomPanelHeight}px` }}
      className="flex shrink-0 flex-col border-t border-[var(--border-subtle)] bg-[var(--bg-panel)]"
    >
      {/* Resize handle */}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize bottom panel"
        onPointerDown={handleResizePointerDown}
        onPointerMove={handleResizePointerMove}
        onPointerUp={handleResizePointerUp}
        className="h-1 w-full cursor-row-resize bg-transparent transition-colors hover:bg-[var(--accent)]/60"
      />

      {/* Panel Tabs */}
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-2 select-none">
        <div className="flex items-center gap-1" role="tablist">
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = bottomPanelTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setBottomPanelTab(id)}
                className={cn(
                  'relative flex h-8 items-center gap-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wide transition-colors cursor-pointer',
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => setBottomPanelOpen(false)}
            title="Collapse panel"
            aria-label="Collapse bottom panel"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => setBottomPanelOpen(false)}
            title="Close panel"
            aria-label="Close bottom panel"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Placeholder Content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3 font-mono text-xs text-[var(--text-secondary)]">
        {bottomPanelTab === 'output' && (
          <div className="space-y-1.5">
            <p className="text-[var(--text-primary)]">
              Output panel placeholder (Phase 1)
            </p>
            <p className="text-[var(--text-muted)]">
              Code execution is intentionally disabled in Phase 1. Execution logs
              from the future sandboxed runner service will appear here.
            </p>
          </div>
        )}

        {bottomPanelTab === 'problems' && (
          <div className="space-y-1.5">
            <p className="text-[var(--text-primary)]">
              Problems panel placeholder (Phase 1)
            </p>
            <p className="text-[var(--text-muted)]">
              No diagnostics are collected yet. Language server diagnostics and
              build issues will be surfaced here in a future phase.
            </p>
          </div>
        )}

        {bottomPanelTab === 'terminal' && (
          <div className="space-y-1.5">
            <p className="text-[var(--text-primary)]">
              Terminal panel placeholder (Phase 1)
            </p>
            <p className="text-[var(--text-muted)]">
              Interactive shell access is not enabled in Phase 1. A remote
              sandboxed PTY session will be integrated with the backend service.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
