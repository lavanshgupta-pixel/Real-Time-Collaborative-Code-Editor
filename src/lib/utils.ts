import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { INVALID_NAME_PATTERN } from './constants';
import type { FileTreeNode, ProjectFile } from '@/types/file.types';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  const random = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}-${stamp}-${random}`;
}

export function getIsoTimestamp(): string {
  return new Date().toISOString();
}

export function validateNodeName(rawName: string): string | null {
  const name = rawName.trim();
  if (!name) {
    return 'Name cannot be empty.';
  }
  if (name === '.' || name === '..') {
    return 'Invalid file or folder name.';
  }
  if (INVALID_NAME_PATTERN.test(name)) {
    return 'Name contains invalid characters.';
  }
  if (name.length > 120) {
    return 'Name must be 120 characters or fewer.';
  }
  return null;
}

export function hasDuplicateSiblingName(
  files: ProjectFile[],
  parentId: string | null,
  candidateName: string,
  excludeId?: string,
): boolean {
  const normalized = candidateName.trim().toLowerCase();
  return files.some(
    (file) =>
      file.parentId === parentId &&
      file.id !== excludeId &&
      file.name.toLowerCase() === normalized,
  );
}

export function buildFilePath(
  files: ProjectFile[],
  parentId: string | null,
  name: string,
): string {
  const segments: string[] = [name];
  let currentParentId = parentId;
  const visited = new Set<string>();

  while (currentParentId) {
    if (visited.has(currentParentId)) {
      break;
    }
    visited.add(currentParentId);
    const parent = files.find((item) => item.id === currentParentId);
    if (!parent) {
      break;
    }
    segments.unshift(parent.name);
    currentParentId = parent.parentId;
  }

  return segments.join('/');
}

export function recomputePaths(files: ProjectFile[]): ProjectFile[] {
  return files.map((file) => ({
    ...file,
    path: buildFilePath(files, file.parentId, file.name),
  }));
}

export function collectDescendantIds(files: ProjectFile[], rootId: string): Set<string> {
  const toDelete = new Set<string>([rootId]);
  let added = true;

  while (added) {
    added = false;
    for (const file of files) {
      if (file.parentId && toDelete.has(file.parentId) && !toDelete.has(file.id)) {
        toDelete.add(file.id);
        added = true;
      }
    }
  }

  return toDelete;
}

export function buildFileTree(files: ProjectFile[]): FileTreeNode[] {
  const byParent = new Map<string | null, ProjectFile[]>();

  for (const file of files) {
    const group = byParent.get(file.parentId) ?? [];
    group.push(file);
    byParent.set(file.parentId, group);
  }

  const sortFiles = (items: ProjectFile[]): ProjectFile[] =>
    [...items].sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'folder' ? -1 : 1;
      }
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });

  const buildNodes = (parentId: string | null, depth: number): FileTreeNode[] => {
    const children = sortFiles(byParent.get(parentId) ?? []);
    return children.map((file) => ({
      file,
      depth,
      children: file.type === 'folder' ? buildNodes(file.id, depth + 1) : [],
    }));
  };

  return buildNodes(null, 0);
}

export function isFolderDescendant(
  files: ProjectFile[],
  potentialAncestorId: string,
  nodeId: string,
): boolean {
  let current = files.find((item) => item.id === nodeId);
  const visited = new Set<string>();
  while (current?.parentId) {
    if (current.parentId === potentialAncestorId) {
      return true;
    }
    if (visited.has(current.parentId)) {
      return false;
    }
    visited.add(current.parentId);
    current = files.find((item) => item.id === current?.parentId);
  }
  return false;
}
