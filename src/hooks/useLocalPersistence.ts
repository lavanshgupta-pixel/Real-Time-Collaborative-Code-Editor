'use client';

import { useEffect } from 'react';
import { useEditorStore } from '@/store/editor-store';

/**
 * Hydrates store from localStorage on client mount and debounces auto-save
 * whenever file contents change.
 */
export function useLocalPersistence(debounceMs = 600): void {
  const hydrate = useEditorStore((state) => state.hydrate);
  const isHydrated = useEditorStore((state) => state.isHydrated);
  const dirtyFileIds = useEditorStore((state) => state.dirtyFileIds);
  const project = useEditorStore((state) => state.project);
  const saveAllFiles = useEditorStore((state) => state.saveAllFiles);
  const notification = useEditorStore((state) => state.notification);
  const clearNotification = useEditorStore((state) => state.clearNotification);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isHydrated || dirtyFileIds.length === 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      void saveAllFiles();
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isHydrated, dirtyFileIds, project, saveAllFiles, debounceMs]);

  useEffect(() => {
    if (!notification) return;
    const timer = window.setTimeout(() => {
      clearNotification();
    }, 3200);
    return () => {
      window.clearTimeout(timer);
    };
  }, [notification, clearNotification]);
}
