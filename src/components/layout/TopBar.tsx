'use client';

import {
  Code2,
  Moon,
  PanelLeft,
  Play,
  Settings,
  Share2,
  Sun,
} from 'lucide-react';
import { APP_NAME, APP_PHASE_LABEL } from '@/lib/constants';
import { getLanguageById } from '@/lib/language-config';
import { useEditorStore } from '@/store/editor-store';
import { useEditor } from '@/hooks/useEditor';
import { Button } from '@/components/ui/Button';
import { CollaborationToolbar } from '@/components/collaboration/CollaborationToolbar';

export function TopBar() {
  const projectName = useEditorStore((state) => state.project.name);
  const sidebarOpen = useEditorStore((state) => state.sidebarOpen);
  const setSidebarOpen = useEditorStore((state) => state.setSidebarOpen);
  const toggleTheme = useEditorStore((state) => state.toggleTheme);
  const setSettingsOpen = useEditorStore((state) => state.setSettingsOpen);
  const showNotification = useEditorStore((state) => state.showNotification);
  const { activeFile, isActiveFileDirty, settings } = useEditor();

  const languageMeta = activeFile ? getLanguageById(activeFile.language) : null;

  const handleRunClick = () => {
    showNotification(
      'Code execution is not enabled in Phase 1. A sandboxed runner service will be connected in a later phase.',
      'info',
    );
  };

  const handleShareClick = () => {
    const activeRoomId = useEditorStore.getState().roomId;
    if (activeRoomId) {
      const url = `${window.location.origin}/editor/room/${activeRoomId}`;
      void navigator.clipboard?.writeText(url);
      showNotification('Invitation link copied to clipboard.', 'success');
      return;
    }
    useEditorStore.getState().setJoinDialogOpen(true);
  };

  return (
    <header className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 select-none">
      {/* Left: Sidebar toggle, Brand, Project & Active File */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          title={sidebarOpen ? 'Hide Explorer (Ctrl+B)' : 'Show Explorer (Ctrl+B)'}
          aria-label="Toggle file explorer"
        >
          <PanelLeft className="h-4 w-4" />
        </Button>

        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded bg-[var(--accent)]/15 text-[var(--accent)]">
            <Code2 className="h-4 w-4" />
          </div>
          <span className="hidden text-sm font-semibold tracking-tight text-[var(--text-primary)] sm:inline">
            {APP_NAME}
          </span>
          <span className="hidden rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)] md:inline">
            {APP_PHASE_LABEL}
          </span>
        </div>

        <span className="h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

        <div className="flex min-w-0 items-center gap-1.5 text-xs">
          <span className="hidden truncate font-medium text-[var(--text-secondary)] sm:inline">
            {projectName}
          </span>
          {activeFile && (
            <>
              <span className="hidden text-[var(--text-muted)] sm:inline">/</span>
              <span className="flex items-center gap-1.5 truncate font-mono text-[var(--text-primary)]">
                {activeFile.name}
                {isActiveFileDirty && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                    title="Unsaved changes"
                  />
                )}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right: Collaboration, Language badge, Run, Share, Theme, Settings */}
      <div className="flex shrink-0 items-center gap-1.5">
        <CollaborationToolbar />

        <span className="mx-0.5 hidden h-4 w-px bg-[var(--border-subtle)] sm:inline" aria-hidden="true" />

        {languageMeta && (
          <span
            className="hidden items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] lg:inline-flex"
            title={`Active language: ${languageMeta.label}`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: languageMeta.color }}
            />
            {languageMeta.label}
          </span>
        )}

        <Button
          variant="primary"
          size="sm"
          onClick={handleRunClick}
          title="Run code (UI placeholder in Phase 1)"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span className="hidden sm:inline">Run</span>
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleShareClick}
          title="Share or join a collaboration room"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Share</span>
        </Button>

        <span className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          title={settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label="Toggle editor theme"
        >
          {settings.theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSettingsOpen(true)}
          title="Editor settings"
          aria-label="Open editor settings"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
