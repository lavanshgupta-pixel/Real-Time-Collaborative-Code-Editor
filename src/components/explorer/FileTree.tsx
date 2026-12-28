'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FileIcon } from '@/components/ui/FileIcon';
import type { FileTreeNode } from '@/types/file.types';

interface FileTreeProps {
  nodes: FileTreeNode[];
  activeFileId: string | null;
  selectedFolderId: string | null;
  expandedFolderIds: Set<string>;
  dirtyFileIds: Set<string>;
  onSelectFile: (fileId: string) => void;
  onToggleFolder: (folderId: string) => void;
  onRename: (fileId: string, newName: string) => Promise<string | null>;
  onDelete: (fileId: string, name: string, isFolder: boolean) => void;
}

interface TreeRowProps extends Omit<FileTreeProps, 'nodes'> {
  node: FileTreeNode;
}

function FileTreeRow({
  node,
  activeFileId,
  selectedFolderId,
  expandedFolderIds,
  dirtyFileIds,
  onSelectFile,
  onToggleFolder,
  onRename,
  onDelete,
}: TreeRowProps) {
  const { file, children, depth } = node;
  const isFolder = file.type === 'folder';
  const isExpanded = isFolder && expandedFolderIds.has(file.id);
  const isActive = !isFolder && activeFileId === file.id;
  const isSelectedFolder = isFolder && selectedFolderId === file.id;
  const isDirty = !isFolder && dirtyFileIds.has(file.id);

  const [isRenaming, setIsRenaming] = useState(false);
  const [draftName, setDraftName] = useState(file.name);
  const [renameError, setRenameError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isRenaming) {
      inputRef.current?.focus();
      const dotIndex = !isFolder ? file.name.lastIndexOf('.') : -1;
      if (dotIndex > 0) {
        inputRef.current?.setSelectionRange(0, dotIndex);
      } else {
        inputRef.current?.select();
      }
    }
  }, [isRenaming, isFolder, file.name]);

  const startRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraftName(file.name);
    setRenameError(null);
    setIsRenaming(true);
  };

  const cancelRename = () => {
    setIsRenaming(false);
    setDraftName(file.name);
    setRenameError(null);
  };

  const submitRename = async () => {
    const trimmed = draftName.trim();
    if (trimmed === file.name) {
      cancelRename();
      return;
    }
    const error = await onRename(file.id, trimmed);
    if (error) {
      setRenameError(error);
      inputRef.current?.focus();
      return;
    }
    setIsRenaming(false);
    setRenameError(null);
  };

  return (
    <div>
      <div
        role="treeitem"
        aria-selected={isActive || isSelectedFolder}
        aria-expanded={isFolder ? isExpanded : undefined}
        onClick={() => {
          if (isRenaming) return;
          if (isFolder) {
            onToggleFolder(file.id);
          } else {
            onSelectFile(file.id);
          }
        }}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        className={cn(
          'group relative flex h-7 cursor-pointer items-center gap-1.5 pr-2 text-xs transition-colors select-none',
          isActive
            ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
            : isSelectedFolder
              ? 'bg-[var(--bg-hover)]/70 text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
        )}
      >
        {isActive && (
          <span
            className="absolute inset-y-0 left-0 w-0.5 bg-[var(--accent)]"
            aria-hidden="true"
          />
        )}

        <span className="flex h-4 w-4 shrink-0 items-center justify-center text-[var(--text-muted)]">
          {isFolder ? (
            isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )
          ) : null}
        </span>

        <FileIcon
          type={file.type}
          language={file.language}
          expanded={isExpanded}
          className="h-3.5 w-3.5 shrink-0"
        />

        {isRenaming ? (
          <div className="min-w-0 flex-1" onClick={(e) => e.stopPropagation()}>
            <input
              ref={inputRef}
              value={draftName}
              onChange={(e) => {
                setDraftName(e.target.value);
                if (renameError) setRenameError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  void submitRename();
                } else if (e.key === 'Escape') {
                  cancelRename();
                }
              }}
              onBlur={() => {
                void submitRename();
              }}
              aria-label={`Rename ${file.name}`}
              className="w-full rounded border border-[var(--accent)] bg-[var(--bg-app)] px-1 py-0.5 font-mono text-xs text-[var(--text-primary)] outline-none"
            />
            {renameError && (
              <p className="mt-0.5 truncate text-[10px] text-red-400">{renameError}</p>
            )}
          </div>
        ) : (
          <span className="min-w-0 flex-1 truncate font-mono text-[12px]">
            {file.name}
          </span>
        )}

        {!isRenaming && (
          <div className="flex shrink-0 items-center gap-0.5">
            {isDirty && (
              <span
                className="mr-1 h-1.5 w-1.5 rounded-full bg-[var(--accent)] group-hover:hidden"
                title="Unsaved changes"
              />
            )}
            <button
              type="button"
              onClick={startRename}
              title="Rename"
              aria-label={`Rename ${file.name}`}
              className="hidden rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] group-hover:inline-flex cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(file.id, file.name, isFolder);
              }}
              title="Delete"
              aria-label={`Delete ${file.name}`}
              className="hidden rounded p-0.5 text-[var(--text-muted)] hover:bg-red-500/20 hover:text-red-400 group-hover:inline-flex cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {isFolder && isExpanded && children.length > 0 && (
        <div role="group">
          {children.map((child) => (
            <FileTreeRow
              key={child.file.id}
              node={child}
              activeFileId={activeFileId}
              selectedFolderId={selectedFolderId}
              expandedFolderIds={expandedFolderIds}
              dirtyFileIds={dirtyFileIds}
              onSelectFile={onSelectFile}
              onToggleFolder={onToggleFolder}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FileTree({ nodes, ...props }: FileTreeProps) {
  if (nodes.length === 0) {
    return (
      <div className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
        No files in this project yet.
      </div>
    );
  }

  return (
    <div role="tree" aria-label="Project files" className="py-1">
      {nodes.map((node) => (
        <FileTreeRow key={node.file.id} node={node} {...props} />
      ))}
    </div>
  );
}
