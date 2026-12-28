'use client';

import { useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { FONT_SIZE_RANGE, TAB_SIZE_OPTIONS } from '@/lib/constants';
import { useEditorStore } from '@/store/editor-store';
import { Button } from '@/components/ui/Button';
import type { EditorTheme, LineNumbersMode } from '@/types/editor.types';

export function EditorSettings() {
  const settingsOpen = useEditorStore((state) => state.settingsOpen);
  const setSettingsOpen = useEditorStore((state) => state.setSettingsOpen);
  const settings = useEditorStore((state) => state.settings);
  const updateSettings = useEditorStore((state) => state.updateSettings);
  const resetSettings = useEditorStore((state) => state.resetSettings);
  const restoreDefaultProject = useEditorStore((state) => state.restoreDefaultProject);

  useEffect(() => {
    if (!settingsOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  if (!settingsOpen) {
    return null;
  }

  const handleRestoreProject = () => {
    if (
      window.confirm(
        'Restore the default starter project? All local edits in this workspace will be reset.',
      )
    ) {
      void restoreDefaultProject();
      setSettingsOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]"
      onClick={() => setSettingsOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Editor Settings"
    >
      <div
        className="w-full max-w-md rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Editor Settings
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Preferences are saved automatically to local storage.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-4 py-4 text-xs">
          {/* Theme */}
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="setting-theme" className="font-medium text-[var(--text-primary)]">
              Color Theme
            </label>
            <select
              id="setting-theme"
              value={settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as EditorTheme })}
              className="h-8 w-36 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              <option value="dark">Dark (Default)</option>
              <option value="light">Light</option>
            </select>
          </div>

          {/* Font Size */}
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="setting-font-size" className="font-medium text-[var(--text-primary)]">
              Font Size ({settings.fontSize}px)
            </label>
            <input
              id="setting-font-size"
              type="range"
              min={FONT_SIZE_RANGE.min}
              max={FONT_SIZE_RANGE.max}
              value={settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
              className="w-36 accent-[var(--accent)] cursor-pointer"
            />
          </div>

          {/* Tab Size */}
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="setting-tab-size" className="font-medium text-[var(--text-primary)]">
              Tab Size
            </label>
            <select
              id="setting-tab-size"
              value={settings.tabSize}
              onChange={(e) => updateSettings({ tabSize: Number(e.target.value) })}
              className="h-8 w-36 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              {TAB_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} spaces
                </option>
              ))}
            </select>
          </div>

          {/* Line Numbers */}
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="setting-line-numbers" className="font-medium text-[var(--text-primary)]">
              Line Numbers
            </label>
            <select
              id="setting-line-numbers"
              value={settings.lineNumbers}
              onChange={(e) =>
                updateSettings({ lineNumbers: e.target.value as LineNumbersMode })
              }
              className="h-8 w-36 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              <option value="on">On</option>
              <option value="relative">Relative</option>
              <option value="off">Off</option>
            </select>
          </div>

          {/* Toggles */}
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="font-medium text-[var(--text-primary)]">Code Minimap</span>
              <input
                type="checkbox"
                checked={settings.minimap}
                onChange={(e) => updateSettings({ minimap: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between">
              <span className="font-medium text-[var(--text-primary)]">Word Wrap</span>
              <input
                type="checkbox"
                checked={settings.wordWrap}
                onChange={(e) => updateSettings({ wordWrap: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
              />
            </label>
          </div>

          {/* Danger / Reset zone */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
            <Button variant="secondary" size="sm" onClick={resetSettings}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Preferences
            </Button>
            <Button variant="danger" size="sm" onClick={handleRestoreProject}>
              Restore Default Project
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
