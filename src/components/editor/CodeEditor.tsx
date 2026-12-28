'use client';

import { useCallback, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import type { BeforeMount, OnMount } from '@monaco-editor/react';
import type { editor as MonacoEditorType } from 'monaco-editor';
import { FileCode2, Loader2 } from 'lucide-react';
import { getMonacoLanguage } from '@/lib/language-config';
import { collaborationProvider } from '@/services/collaboration-editor.provider';
import { useEditorStore } from '@/store/editor-store';
import { useEditor } from '@/hooks/useEditor';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[var(--bg-app)] text-xs text-[var(--text-muted)]">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[var(--accent)]" />
      Loading editor...
    </div>
  ),
});

const DARK_THEME_NAME = 'collabcode-dark';
const LIGHT_THEME_NAME = 'collabcode-light';

const defineCustomThemes: BeforeMount = (monaco) => {
  monaco.editor.defineTheme(DARK_THEME_NAME, {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
      { token: 'keyword', foreground: '93c5fd' },
      { token: 'string', foreground: '86efac' },
      { token: 'number', foreground: 'fcd34d' },
      { token: 'type', foreground: 'c4b5fd' },
    ],
    colors: {
      'editor.background': '#0b0f19',
      'editor.foreground': '#e5e9f0',
      'editor.lineHighlightBackground': '#141b2d80',
      'editor.selectionBackground': '#2563eb40',
      'editorLineNumber.foreground': '#475569',
      'editorLineNumber.activeForeground': '#cbd5e1',
      'editorGutter.background': '#0b0f19',
      'editorIndentGuide.background': '#1e293b',
      'editorIndentGuide.activeBackground': '#334155',
      'editorCursor.foreground': '#60a5fa',
      'minimap.background': '#0f1523',
      'editorWidget.background': '#141b2d',
      'editorWidget.border': '#2b354d',
    },
  });

  monaco.editor.defineTheme(LIGHT_THEME_NAME, {
    base: 'vs',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#ffffff',
      'editor.lineHighlightBackground': '#f1f5f9',
      'editor.selectionBackground': '#2563eb26',
      'editorLineNumber.foreground': '#94a3b8',
      'editorLineNumber.activeForeground': '#0f172a',
      'minimap.background': '#f8fafc',
    },
  });
};

export function CodeEditor() {
  const updateFileContent = useEditorStore((state) => state.updateFileContent);
  const saveFile = useEditorStore((state) => state.saveFile);
  const setCursorPosition = useEditorStore((state) => state.setCursorPosition);
  const showNotification = useEditorStore((state) => state.showNotification);
  const collaborationEnabled = useEditorStore((state) => state.collaborationEnabled);
  const roomId = useEditorStore((state) => state.roomId);
  const { activeFile, settings } = useEditor();

  const editorRef = useRef<MonacoEditorType.IStandaloneCodeEditor | null>(null);
  const cursorListenerRef = useRef<{ dispose: () => void } | null>(null);

  const handleMount: OnMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;

      cursorListenerRef.current?.dispose();
      cursorListenerRef.current = editor.onDidChangeCursorPosition((event) => {
        setCursorPosition({
          lineNumber: event.position.lineNumber,
          column: event.position.column,
        });
      });

      // Ctrl/Cmd+S saves active file locally.
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
        const currentId = useEditorStore.getState().activeFileId;
        if (!currentId) return;
        const currentFile = useEditorStore
          .getState()
          .project.files.find((f) => f.id === currentId);
        void saveFile(currentId).then(() => {
          if (currentFile) {
            showNotification(`Saved "${currentFile.name}" locally.`, 'success');
          }
        });
      });

      editor.focus();

      const activeId = useEditorStore.getState().activeFileId;
      if (useEditorStore.getState().collaborationEnabled && activeId) {
        void collaborationProvider.bindEditor(editor, activeId);
      }
    },
    [saveFile, setCursorPosition, showNotification],
  );

  // Bind / rebind Monaco to the active file's Y.Text when collaborating or switching files.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !activeFile) {
      collaborationProvider.unbindEditor();
      return;
    }

    if (collaborationEnabled && roomId) {
      void collaborationProvider.bindEditor(editor, activeFile.id);
    } else {
      collaborationProvider.unbindEditor();
    }

    return () => {
      collaborationProvider.unbindEditor();
    };
  }, [collaborationEnabled, roomId, activeFile?.id]);

  useEffect(() => {
    return () => {
      collaborationProvider.unbindEditor();
      cursorListenerRef.current?.dispose();
      cursorListenerRef.current = null;
      editorRef.current = null;
    };
  }, []);

  if (!activeFile) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[var(--bg-app)] p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
          <FileCode2 className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No file open
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Select a file from the Explorer or create a new one to start editing.
          </p>
        </div>
      </div>
    );
  }

  const monacoTheme = settings.theme === 'dark' ? DARK_THEME_NAME : LIGHT_THEME_NAME;
  const monacoLanguage = getMonacoLanguage(activeFile.language);

  return (
    <div className="relative h-full w-full min-h-0 flex-1 overflow-hidden bg-[var(--bg-app)]">
      <MonacoEditor
        path={activeFile.path}
        language={monacoLanguage}
        defaultValue={collaborationEnabled ? undefined : activeFile.content}
        value={collaborationEnabled ? undefined : activeFile.content}
        theme={monacoTheme}
        beforeMount={defineCustomThemes}
        onMount={handleMount}
        onChange={(value) => {
          if (value !== undefined && !collaborationEnabled) {
            updateFileContent(activeFile.id, value);
          }
        }}
        options={{
          fontSize: settings.fontSize,
          fontFamily:
            'var(--font-mono), "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          fontLigatures: true,
          tabSize: settings.tabSize,
          insertSpaces: true,
          autoIndent: 'full',
          automaticLayout: true,
          minimap: { enabled: settings.minimap },
          wordWrap: settings.wordWrap ? 'on' : 'off',
          lineNumbers: settings.lineNumbers,
          bracketPairColorization: { enabled: true },
          folding: true,
          foldingHighlight: true,
          smoothScrolling: true,
          scrollBeyondLastLine: false,
          renderLineHighlight: 'line',
          padding: { top: 12, bottom: 12 },
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          overviewRulerBorder: false,
          hideCursorInOverviewRuler: true,
          fixedOverflowWidgets: true,
        }}
      />
    </div>
  );
}
