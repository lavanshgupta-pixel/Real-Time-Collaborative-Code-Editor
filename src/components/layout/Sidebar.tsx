'use client';

import { useEditorStore } from '@/store/editor-store';
import { FileExplorer } from '@/components/explorer/FileExplorer';

export function Sidebar() {
  const sidebarOpen = useEditorStore((state) => state.sidebarOpen);
  const setSidebarOpen = useEditorStore((state) => state.setSidebarOpen);

  if (!sidebarOpen) {
    return null;
  }

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="fixed inset-0 z-20 bg-black/45 md:hidden"
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />
      <aside
        aria-label="Sidebar"
        className="fixed inset-y-11 left-0 z-30 flex w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-panel)] md:static md:inset-auto md:z-auto md:w-60 lg:w-64"
      >
        <FileExplorer />
      </aside>
    </>
  );
}
