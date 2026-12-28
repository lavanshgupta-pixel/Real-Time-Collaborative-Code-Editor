import type { SupportedLanguage } from './file.types';

export type EditorTheme = 'dark' | 'light';
export type LineNumbersMode = 'on' | 'off' | 'relative';
export type BottomPanelTab = 'output' | 'problems' | 'terminal';

export interface EditorSettings {
  theme: EditorTheme;
  fontSize: number;
  minimap: boolean;
  wordWrap: boolean;
  tabSize: number;
  lineNumbers: LineNumbersMode;
}

export interface CursorPosition {
  lineNumber: number;
  column: number;
}

export interface LanguageDefinition {
  id: SupportedLanguage;
  label: string;
  shortLabel: string;
  monacoLanguage: string;
  extensions: string[];
  color: string;
  defaultTemplate: string;
}

export type EditorSaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';
