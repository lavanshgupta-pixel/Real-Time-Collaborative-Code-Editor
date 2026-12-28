'use client';

import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import { useEditor } from '@/hooks/useEditor';
import { FileIcon } from '@/components/ui/FileIcon';

export function EditorTabs() {
  const openFile = useEditorStore((state) => state.openFile);
  const closeTab = useEditorStore((state) => state.closeTab);
  const { openTabs, activeFile, dirtySet } = useEditor();

  if (openTabs.length === 0) {
    return (
      <div className="h-9 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]" />
    );
  }

  return (
    <div
      role="tablist"
      aria-label="Open files"
      className="flex h-9 shrink-0 items-stretch overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] select-none"
    >
      {openTabs.map((tab) => {
        const isActive = activeFile?.id === tab.id;
        const isDirty = dirtySet.has(tab.id);

        return (
          <div
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => openFile(tab.id)}
            title={tab.path}
            className={cn(
              'group relative flex max-w-[200px] min-w-[116px] shrink-0 cursor-pointer items-center gap-2 border-r border-[var(--border-subtle)] px-3 text-xs transition-colors',
              isActive
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
            )}
          >
            {isActive && (
              <span
                className="absolute inset-x-0 top-0 h-0.5 bg-[var(--accent)]"
                aria-hidden="true"
              />
            )}

            <FileIcon
              type="file"
              language={tab.language}
              className="h-3.5 w-3.5 shrink-0"
            />

            <span className="min-w-0 flex-1 truncate font-mono text-[12px]">
              {tab.name}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              aria-label={`Close ${tab.name}`}
              title={`Close ${tab.name}`}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {isDirty ? (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] group-hover:hidden" />
                  <X className="hidden h-3 w-3 group-hover:block" />
                </>
              ) : (
                <X className="h-3 w-3 opacity-0 group-hover:opacity-100" />
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}
