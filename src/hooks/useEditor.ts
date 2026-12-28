'use client';

import { useMemo } from 'react';
import { useEditorStore } from '@/store/editor-store';
import type { ProjectFile } from '@/types/file.types';

/**
 * Convenience hook returning derived editor state (active file, open tab objects)
 * without triggering unnecessary recalculations.
 */
export function useEditor() {
  const files = useEditorStore((state) => state.project.files);
  const activeFileId = useEditorStore((state) => state.activeFileId);
  const openTabIds = useEditorStore((state) => state.openTabIds);
  const dirtyFileIds = useEditorStore((state) => state.dirtyFileIds);
  const settings = useEditorStore((state) => state.settings);
  const cursorPosition = useEditorStore((state) => state.cursorPosition);
  const saveStatus = useEditorStore((state) => state.saveStatus);

  const activeFile: ProjectFile | null = useMemo(
    () => files.find((item) => item.id === activeFileId && item.type === 'file') ?? null,
    [files, activeFileId],
  );

  const openTabs: ProjectFile[] = useMemo(() => {
    const byId = new Map(files.map((item) => [item.id, item]));
    return openTabIds
      .map((id) => byId.get(id))
      .filter((item): item is ProjectFile => Boolean(item && item.type === 'file'));
  }, [files, openTabIds]);

  const dirtySet = useMemo(() => new Set(dirtyFileIds), [dirtyFileIds]);

  const isActiveFileDirty = activeFileId ? dirtySet.has(activeFileId) : false;

  return {
    activeFile,
    openTabs,
    dirtySet,
    isActiveFileDirty,
    settings,
    cursorPosition,
    saveStatus,
  };
}
