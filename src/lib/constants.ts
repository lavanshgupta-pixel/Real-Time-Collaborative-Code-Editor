import type { EditorSettings } from '@/types/editor.types';

export const APP_NAME = 'CollabCode';
export const APP_PHASE_LABEL = 'Phase 1';

export const STORAGE_KEYS = {
  PROJECT: 'collabcode.project.v1',
  EDITOR_SETTINGS: 'collabcode.settings.v1',
  UI_STATE: 'collabcode.ui.v1',
} as const;

export const DEFAULT_PROJECT_ID = 'proj-collabcode-starter';

export const DEFAULT_EDITOR_SETTINGS: EditorSettings = {
  theme: 'dark',
  fontSize: 14,
  minimap: true,
  wordWrap: false,
  tabSize: 2,
  lineNumbers: 'on',
};

export const FONT_SIZE_RANGE = {
  min: 11,
  max: 24,
} as const;

export const TAB_SIZE_OPTIONS = [2, 4, 8] as const;

export const PANEL_HEIGHT_LIMITS = {
  default: 210,
  min: 110,
  max: 480,
} as const;

export const SIDEBAR_WIDTH_LIMITS = {
  default: 256,
  min: 180,
  max: 420,
} as const;

export const FILE_ENCODING = 'UTF-8';
export const LINE_ENDING = 'LF';

export const INVALID_NAME_PATTERN = /[<>:"/\\|?*\x00-\x1f]/;
