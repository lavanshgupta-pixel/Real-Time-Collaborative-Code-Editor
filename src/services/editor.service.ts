import { DEFAULT_EDITOR_SETTINGS, FONT_SIZE_RANGE, STORAGE_KEYS, TAB_SIZE_OPTIONS } from '@/lib/constants';
import { storageService } from './storage.service';
import type { EditorSettings, EditorTheme, LineNumbersMode } from '@/types/editor.types';

export interface EditorService {
  loadSettings(): EditorSettings;
  saveSettings(settings: EditorSettings): void;
  resetSettings(): EditorSettings;
  loadUiState(): PersistedUiState | null;
  saveUiState(state: PersistedUiState): void;
}

export interface PersistedUiState {
  openTabIds: string[];
  activeFileId: string | null;
  expandedFolderIds: string[];
  sidebarOpen: boolean;
  bottomPanelOpen: boolean;
}

const VALID_THEMES: readonly EditorTheme[] = ['dark', 'light'];
const VALID_LINE_MODES: readonly LineNumbersMode[] = ['on', 'off', 'relative'];

function normalizeSettings(raw: Partial<EditorSettings> | null): EditorSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_EDITOR_SETTINGS };
  }

  const fontSize =
    typeof raw.fontSize === 'number' && Number.isFinite(raw.fontSize)
      ? Math.min(FONT_SIZE_RANGE.max, Math.max(FONT_SIZE_RANGE.min, Math.round(raw.fontSize)))
      : DEFAULT_EDITOR_SETTINGS.fontSize;

  const tabSize =
    typeof raw.tabSize === 'number' &&
    (TAB_SIZE_OPTIONS as readonly number[]).includes(raw.tabSize)
      ? raw.tabSize
      : DEFAULT_EDITOR_SETTINGS.tabSize;

  return {
    theme: raw.theme && VALID_THEMES.includes(raw.theme) ? raw.theme : DEFAULT_EDITOR_SETTINGS.theme,
    fontSize,
    minimap: typeof raw.minimap === 'boolean' ? raw.minimap : DEFAULT_EDITOR_SETTINGS.minimap,
    wordWrap: typeof raw.wordWrap === 'boolean' ? raw.wordWrap : DEFAULT_EDITOR_SETTINGS.wordWrap,
    tabSize,
    lineNumbers:
      raw.lineNumbers && VALID_LINE_MODES.includes(raw.lineNumbers)
        ? raw.lineNumbers
        : DEFAULT_EDITOR_SETTINGS.lineNumbers,
  };
}

class LocalEditorService implements EditorService {
  loadSettings(): EditorSettings {
    const stored = storageService.getItem<Partial<EditorSettings>>(STORAGE_KEYS.EDITOR_SETTINGS);
    return normalizeSettings(stored);
  }

  saveSettings(settings: EditorSettings): void {
    const normalized = normalizeSettings(settings);
    storageService.setItem(STORAGE_KEYS.EDITOR_SETTINGS, normalized);
  }

  resetSettings(): EditorSettings {
    const defaults = { ...DEFAULT_EDITOR_SETTINGS };
    storageService.setItem(STORAGE_KEYS.EDITOR_SETTINGS, defaults);
    return defaults;
  }

  loadUiState(): PersistedUiState | null {
    const stored = storageService.getItem<Partial<PersistedUiState>>(STORAGE_KEYS.UI_STATE);
    if (!stored || typeof stored !== 'object') {
      return null;
    }

    return {
      openTabIds: Array.isArray(stored.openTabIds)
        ? stored.openTabIds.filter((id): id is string => typeof id === 'string')
        : [],
      activeFileId: typeof stored.activeFileId === 'string' ? stored.activeFileId : null,
      expandedFolderIds: Array.isArray(stored.expandedFolderIds)
        ? stored.expandedFolderIds.filter((id): id is string => typeof id === 'string')
        : [],
      sidebarOpen: typeof stored.sidebarOpen === 'boolean' ? stored.sidebarOpen : true,
      bottomPanelOpen: typeof stored.bottomPanelOpen === 'boolean' ? stored.bottomPanelOpen : true,
    };
  }

  saveUiState(state: PersistedUiState): void {
    storageService.setItem(STORAGE_KEYS.UI_STATE, state);
  }
}

export const editorService: EditorService = new LocalEditorService();
