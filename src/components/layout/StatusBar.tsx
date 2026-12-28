'use client';

import { CheckCircle2, CircleDot, Loader2, PanelBottom } from 'lucide-react';
import { FILE_ENCODING, LINE_ENDING } from '@/lib/constants';
import { getLanguageById } from '@/lib/language-config';
import { useEditorStore } from '@/store/editor-store';
import { useEditor } from '@/hooks/useEditor';

export function StatusBar() {
  const bottomPanelOpen = useEditorStore((state) => state.bottomPanelOpen);
  const setBottomPanelOpen = useEditorStore((state) => state.setBottomPanelOpen);
  const { activeFile, cursorPosition, settings, saveStatus } = useEditor();

  const languageLabel = activeFile ? getLanguageById(activeFile.language).label : 'Plain Text';

  const statusIndicator = (() => {
    switch (saveStatus) {
      case 'saving':
        return (
          <span className="inline-flex items-center gap-1 text-[var(--accent)]">
            <Loader2 className="h-3 w-3 animate-spin" />
            Saving
          </span>
        );
      case 'unsaved':
        return (
          <span className="inline-flex items-center gap-1 text-amber-400">
            <CircleDot className="h-3 w-3" />
            Unsaved
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            Saved locally
          </span>
        );
    }
  })();

  return (
    <footer className="flex h-6 shrink-0 items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 text-[11px] text-[var(--text-secondary)] select-none">
      {/* Left status items */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setBottomPanelOpen(!bottomPanelOpen)}
          className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          title={bottomPanelOpen ? 'Collapse bottom panel' : 'Expand bottom panel'}
        >
          <PanelBottom className="h-3 w-3" />
          <span className="hidden sm:inline">Panel</span>
        </button>

        <span className="hidden text-[var(--text-muted)] sm:inline">|</span>
        {statusIndicator}
      </div>

      {/* Right editor metadata */}
      <div className="flex items-center gap-3 font-mono">
        <span>
          Ln {cursorPosition.lineNumber}, Col {cursorPosition.column}
        </span>
        <span className="hidden sm:inline">Spaces: {settings.tabSize}</span>
        <span className="hidden md:inline">{FILE_ENCODING}</span>
        <span className="hidden md:inline">{LINE_ENDING}</span>
        <span className="font-sans font-medium text-[var(--text-primary)]">{languageLabel}</span>
      </div>
    </footer>
  );
}
