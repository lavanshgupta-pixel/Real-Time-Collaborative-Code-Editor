'use client';

import {
  Map as MapIcon,
  Minus,
  Plus,
  Save,
  WrapText,
} from 'lucide-react';
import { FONT_SIZE_RANGE } from '@/lib/constants';
import { LANGUAGES } from '@/lib/language-config';
import { useEditorStore } from '@/store/editor-store';
import { useEditor } from '@/hooks/useEditor';
import { Button } from '@/components/ui/Button';
import type { SupportedLanguage } from '@/types/file.types';

export function EditorToolbar() {
  const setFileLanguage = useEditorStore((state) => state.setFileLanguage);
  const updateSettings = useEditorStore((state) => state.updateSettings);
  const saveFile = useEditorStore((state) => state.saveFile);
  const showNotification = useEditorStore((state) => state.showNotification);
  const { activeFile, isActiveFileDirty, settings } = useEditor();

  const handleSave = async () => {
    if (!activeFile) return;
    await saveFile(activeFile.id);
    showNotification(`Saved "${activeFile.name}" locally.`, 'success');
  };

  return (
    <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs select-none">
      {/* Breadcrumb path */}
      <div className="min-w-0 truncate font-mono text-[11px] text-[var(--text-muted)]">
        {activeFile ? activeFile.path : 'No file selected'}
      </div>

      {/* Controls */}
      <div className="flex shrink-0 items-center gap-1.5">
        {activeFile && (
          <select
            value={activeFile.language}
            onChange={(e) =>
              void setFileLanguage(activeFile.id, e.target.value as SupportedLanguage)
            }
            aria-label="Select programming language"
            className="h-6 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)] cursor-pointer"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>
        )}

        <div className="hidden items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-panel)] sm:flex">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 rounded-r-none"
            onClick={() =>
              updateSettings({
                fontSize: Math.max(FONT_SIZE_RANGE.min, settings.fontSize - 1),
              })
            }
            disabled={settings.fontSize <= FONT_SIZE_RANGE.min}
            title="Decrease font size"
            aria-label="Decrease font size"
          >
            <Minus className="h-3 w-3" />
          </Button>
          <span className="w-8 text-center font-mono text-[11px] text-[var(--text-secondary)]">
            {settings.fontSize}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 rounded-l-none"
            onClick={() =>
              updateSettings({
                fontSize: Math.min(FONT_SIZE_RANGE.max, settings.fontSize + 1),
              })
            }
            disabled={settings.fontSize >= FONT_SIZE_RANGE.max}
            title="Increase font size"
            aria-label="Increase font size"
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>

        <Button
          variant={settings.wordWrap ? 'secondary' : 'ghost'}
          size="xs"
          onClick={() => updateSettings({ wordWrap: !settings.wordWrap })}
          title="Toggle Word Wrap"
          aria-pressed={settings.wordWrap}
        >
          <WrapText className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Wrap</span>
        </Button>

        <Button
          variant={settings.minimap ? 'secondary' : 'ghost'}
          size="xs"
          onClick={() => updateSettings({ minimap: !settings.minimap })}
          title="Toggle Minimap"
          aria-pressed={settings.minimap}
        >
          <MapIcon className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Minimap</span>
        </Button>

        <Button
          variant={isActiveFileDirty ? 'primary' : 'secondary'}
          size="xs"
          onClick={() => void handleSave()}
          disabled={!activeFile}
          title="Save locally (Ctrl+S)"
        >
          <Save className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Save</span>
        </Button>
      </div>
    </div>
  );
}
