'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Folder } from 'lucide-react';
import { buildFileTree } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import { FileActions } from './FileActions';
import { FileTree } from './FileTree';
import type { FileNodeType } from '@/types/file.types';

export function FileExplorer() {
  const project = useEditorStore((state) => state.project);
  const activeFileId = useEditorStore((state) => state.activeFileId);
  const selectedFolderId = useEditorStore((state) => state.selectedFolderId);
  const expandedFolderIds = useEditorStore((state) => state.expandedFolderIds);
  const dirtyFileIds = useEditorStore((state) => state.dirtyFileIds);

  const openFile = useEditorStore((state) => state.openFile);
  const toggleFolder = useEditorStore((state) => state.toggleFolder);
  const setSelectedFolder = useEditorStore((state) => state.setSelectedFolder);
  const createNode = useEditorStore((state) => state.createNode);
  const renameNode = useEditorStore((state) => state.renameNode);
  const deleteNode = useEditorStore((state) => state.deleteNode);
  const restoreDefaultProject = useEditorStore((state) => state.restoreDefaultProject);

  const [creatingType, setCreatingType] = useState<FileNodeType | null>(null);
  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const createInputRef = useRef<HTMLInputElement>(null);

  const treeNodes = useMemo(() => buildFileTree(project.files), [project.files]);
  const expandedSet = useMemo(() => new Set(expandedFolderIds), [expandedFolderIds]);
  const dirtySet = useMemo(() => new Set(dirtyFileIds), [dirtyFileIds]);

  const targetParentFolder = useMemo(() => {
    if (!selectedFolderId) return null;
    return project.files.find((f) => f.id === selectedFolderId && f.type === 'folder') ?? null;
  }, [project.files, selectedFolderId]);

  useEffect(() => {
    if (creatingType) {
      createInputRef.current?.focus();
    }
  }, [creatingType]);

  const handleStartCreate = (type: FileNodeType) => {
    setCreatingType(type);
    setNewName('');
    setCreateError(null);
  };

  const handleCancelCreate = () => {
    setCreatingType(null);
    setNewName('');
    setCreateError(null);
  };

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatingType) return;

    const result = await createNode({
      name: newName,
      type: creatingType,
      parentId: targetParentFolder ? targetParentFolder.id : null,
    });

    if (!result.ok) {
      setCreateError(result.error ?? 'Could not create item.');
      createInputRef.current?.focus();
      return;
    }

    handleCancelCreate();
  };

  const handleRename = async (fileId: string, nextName: string): Promise<string | null> => {
    const result = await renameNode(fileId, nextName);
    return result.ok ? null : result.error ?? 'Rename failed.';
  };

  const handleDelete = (fileId: string, name: string, isFolder: boolean) => {
    const promptText = isFolder
      ? `Delete folder "${name}" and all files inside it?`
      : `Delete file "${name}"?`;
    if (window.confirm(promptText)) {
      void deleteNode(fileId);
    }
  };

  const handleRestoreDefault = () => {
    if (
      window.confirm(
        'Restore the default starter project? This will replace your current local workspace.',
      )
    ) {
      void restoreDefaultProject();
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Section Header */}
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Explorer
        </span>
        <FileActions
          onNewFile={() => handleStartCreate('file')}
          onNewFolder={() => handleStartCreate('folder')}
          onRestoreDefault={handleRestoreDefault}
        />
      </div>

      {/* Project Root Header */}
      <button
        type="button"
        onClick={() => setSelectedFolder(null)}
        title="Click to select project root for new files"
        className="flex h-7 shrink-0 items-center gap-1.5 border-b border-[var(--border-subtle)]/60 bg-[var(--bg-surface)]/40 px-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        <Folder className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span className="truncate">{project.name}</span>
      </button>

      {/* Inline Create Input */}
      {creatingType && (
        <form
          onSubmit={(e) => void handleSubmitCreate(e)}
          className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2"
        >
          <div className="mb-1 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
            <span>
              New {creatingType}{' '}
              {targetParentFolder ? `in ${targetParentFolder.name}/` : 'at root'}
            </span>
            <button
              type="button"
              onClick={handleCancelCreate}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Esc
            </button>
          </div>
          <input
            ref={createInputRef}
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              if (createError) setCreateError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') handleCancelCreate();
            }}
            placeholder={creatingType === 'file' ? 'example.ts' : 'components'}
            aria-label={`New ${creatingType} name`}
            className="w-full rounded border border-[var(--accent)] bg-[var(--bg-app)] px-2 py-1 font-mono text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
          />
          {createError && (
            <p className="mt-1 text-[10px] text-red-400">{createError}</p>
          )}
        </form>
      )}

      {/* Scrollable File Tree */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <FileTree
          nodes={treeNodes}
          activeFileId={activeFileId}
          selectedFolderId={selectedFolderId}
          expandedFolderIds={expandedSet}
          dirtyFileIds={dirtySet}
          onSelectFile={openFile}
          onToggleFolder={toggleFolder}
          onRename={handleRename}
          onDelete={handleDelete}
        />
      </div>
    </div>
  );
}
