import { DEFAULT_PROJECT_ID, STORAGE_KEYS } from '@/lib/constants';
import { createDefaultProject } from '@/lib/default-project';
import { detectLanguageFromFileName, getLanguageById } from '@/lib/language-config';
import {
  buildFilePath,
  collectDescendantIds,
  generateId,
  getIsoTimestamp,
  hasDuplicateSiblingName,
  recomputePaths,
  validateNodeName,
} from '@/lib/utils';
import { storageService } from './storage.service';
import type { CreateFileInput, FileOperationResult, ProjectFile, SupportedLanguage } from '@/types/file.types';
import type { CreateProjectInput, Project } from '@/types/project.types';

/**
 * Backend-ready service interface for project and file operations.
 * Phase 1 uses LocalProjectService backed by localStorage.
 * Phase 2+ can swap in an HTTP/REST implementation (e.g., HttpProjectService)
 * without changing UI components or store contracts.
 */
export interface ProjectService {
  getProject(projectId: string): Promise<Project>;
  createProject(data: CreateProjectInput): Promise<Project>;
  saveProject(project: Project): Promise<void>;
  restoreDefaultProject(): Promise<Project>;
  createFile(project: Project, input: CreateFileInput): Promise<FileOperationResult<{ project: Project; file: ProjectFile }>>;
  renameFile(project: Project, fileId: string, newName: string): Promise<FileOperationResult<Project>>;
  updateFile(fileId: string, content: string): Promise<void>;
  updateFileLanguage(project: Project, fileId: string, language: SupportedLanguage): Promise<FileOperationResult<Project>>;
  deleteFile(fileId: string): Promise<void>;
  deleteFileFromProject(project: Project, fileId: string): Promise<FileOperationResult<{ project: Project; deletedIds: string[] }>>;
}

function isValidProjectShape(value: unknown): value is Project {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<Project>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    Array.isArray(candidate.files)
  );
}

export class LocalProjectService implements ProjectService {
  async getProject(projectId: string): Promise<Project> {
    const stored = storageService.getItem<unknown>(STORAGE_KEYS.PROJECT);
    if (isValidProjectShape(stored) && stored.files.length > 0) {
      if (!projectId || stored.id === projectId) {
        return {
          ...stored,
          files: recomputePaths(stored.files),
        };
      }
      return {
        ...stored,
        files: recomputePaths(stored.files),
      };
    }

    const fallback = createDefaultProject();
    storageService.setItem(STORAGE_KEYS.PROJECT, fallback);
    return fallback;
  }

  async createProject(data: CreateProjectInput): Promise<Project> {
    const now = getIsoTimestamp();
    const project: Project = {
      id: generateId('proj'),
      name: data.name.trim() || 'untitled-project',
      description: data.description?.trim() ?? '',
      files: data.files ? recomputePaths(data.files) : [],
      createdAt: now,
      updatedAt: now,
    };
    storageService.setItem(STORAGE_KEYS.PROJECT, project);
    return project;
  }

  async saveProject(project: Project): Promise<void> {
    const updated: Project = {
      ...project,
      updatedAt: getIsoTimestamp(),
    };
    storageService.setItem(STORAGE_KEYS.PROJECT, updated);
  }

  async restoreDefaultProject(): Promise<Project> {
    const fresh = createDefaultProject();
    storageService.setItem(STORAGE_KEYS.PROJECT, fresh);
    return fresh;
  }

  async createFile(
    project: Project,
    input: CreateFileInput,
  ): Promise<FileOperationResult<{ project: Project; file: ProjectFile }>> {
    const trimmedName = input.name.trim();
    const validationError = validateNodeName(trimmedName);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    if (input.parentId !== null) {
      const parent = project.files.find(
        (item) => item.id === input.parentId && item.type === 'folder',
      );
      if (!parent) {
        return { ok: false, error: 'Target folder does not exist.' };
      }
    }

    if (hasDuplicateSiblingName(project.files, input.parentId, trimmedName)) {
      return {
        ok: false,
        error: `An item named "${trimmedName}" already exists in this folder.`,
      };
    }

    const now = getIsoTimestamp();
    const language =
      input.type === 'file'
        ? input.language ?? detectLanguageFromFileName(trimmedName)
        : 'typescript';
    const content =
      input.type === 'file'
        ? input.content ?? getLanguageById(language).defaultTemplate
        : '';

    const file: ProjectFile = {
      id: generateId(input.type === 'folder' ? 'folder' : 'file'),
      name: trimmedName,
      path: buildFilePath(project.files, input.parentId, trimmedName),
      language,
      content,
      parentId: input.parentId,
      type: input.type,
      createdAt: now,
      updatedAt: now,
    };

    const nextProject: Project = {
      ...project,
      files: recomputePaths([...project.files, file]),
      updatedAt: now,
    };

    storageService.setItem(STORAGE_KEYS.PROJECT, nextProject);
    return { ok: true, data: { project: nextProject, file } };
  }

  async renameFile(
    project: Project,
    fileId: string,
    newName: string,
  ): Promise<FileOperationResult<Project>> {
    const target = project.files.find((item) => item.id === fileId);
    if (!target) {
      return { ok: false, error: 'The selected item could not be found.' };
    }

    const trimmedName = newName.trim();
    const validationError = validateNodeName(trimmedName);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    if (hasDuplicateSiblingName(project.files, target.parentId, trimmedName, fileId)) {
      return {
        ok: false,
        error: `An item named "${trimmedName}" already exists in this folder.`,
      };
    }

    const now = getIsoTimestamp();
    const nextFiles = project.files.map((item) => {
      if (item.id !== fileId) {
        return item;
      }
      const nextLanguage =
        item.type === 'file' ? detectLanguageFromFileName(trimmedName) : item.language;
      return {
        ...item,
        name: trimmedName,
        language: nextLanguage,
        updatedAt: now,
      };
    });

    const nextProject: Project = {
      ...project,
      files: recomputePaths(nextFiles),
      updatedAt: now,
    };

    storageService.setItem(STORAGE_KEYS.PROJECT, nextProject);
    return { ok: true, data: nextProject };
  }

  async updateFile(fileId: string, content: string): Promise<void> {
    const project = await this.getProject(DEFAULT_PROJECT_ID);
    const exists = project.files.some((item) => item.id === fileId);
    if (!exists) {
      return;
    }

    const now = getIsoTimestamp();
    const nextProject: Project = {
      ...project,
      updatedAt: now,
      files: project.files.map((item) =>
        item.id === fileId ? { ...item, content, updatedAt: now } : item,
      ),
    };

    storageService.setItem(STORAGE_KEYS.PROJECT, nextProject);
  }

  async updateFileLanguage(
    project: Project,
    fileId: string,
    language: SupportedLanguage,
  ): Promise<FileOperationResult<Project>> {
    const target = project.files.find((item) => item.id === fileId && item.type === 'file');
    if (!target) {
      return { ok: false, error: 'File not found.' };
    }

    const now = getIsoTimestamp();
    const nextProject: Project = {
      ...project,
      updatedAt: now,
      files: project.files.map((item) =>
        item.id === fileId ? { ...item, language, updatedAt: now } : item,
      ),
    };

    storageService.setItem(STORAGE_KEYS.PROJECT, nextProject);
    return { ok: true, data: nextProject };
  }

  async deleteFile(fileId: string): Promise<void> {
    const project = await this.getProject(DEFAULT_PROJECT_ID);
    await this.deleteFileFromProject(project, fileId);
  }

  async deleteFileFromProject(
    project: Project,
    fileId: string,
  ): Promise<FileOperationResult<{ project: Project; deletedIds: string[] }>> {
    const target = project.files.find((item) => item.id === fileId);
    if (!target) {
      return { ok: false, error: 'Item not found.' };
    }

    const deletedSet = collectDescendantIds(project.files, fileId);
    const now = getIsoTimestamp();
    const nextProject: Project = {
      ...project,
      files: recomputePaths(project.files.filter((item) => !deletedSet.has(item.id))),
      updatedAt: now,
    };

    storageService.setItem(STORAGE_KEYS.PROJECT, nextProject);
    return {
      ok: true,
      data: { project: nextProject, deletedIds: Array.from(deletedSet) },
    };
  }
}

export const projectService: ProjectService = new LocalProjectService();
