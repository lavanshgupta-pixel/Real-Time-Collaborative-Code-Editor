'use client';

import { create } from 'zustand';
import {
  DEFAULT_EDITOR_SETTINGS,
  DEFAULT_PROJECT_ID,
  PANEL_HEIGHT_LIMITS,
} from '@/lib/constants';
import { createDefaultProject } from '@/lib/default-project';
import { getIsoTimestamp } from '@/lib/utils';
import { collaborationProvider } from '@/services/collaboration-editor.provider';
import { editorService } from '@/services/editor.service';
import { projectService } from '@/services/project.service';
import type {
  CollaborationStatus,
  Participant,
} from '@/types/collaboration.types';
import type {
  BottomPanelTab,
  CursorPosition,
  EditorSaveStatus,
  EditorSettings,
} from '@/types/editor.types';
import type {
  CreateFileInput,
  FileOperationResult,
  ProjectFile,
  SupportedLanguage,
} from '@/types/file.types';
import type { Project } from '@/types/project.types';

export interface NotificationBanner {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface EditorState {
  // Data state
  project: Project;
  isHydrated: boolean;
  isLoading: boolean;

  // Editor & tab state
  openTabIds: string[];
  activeFileId: string | null;
  dirtyFileIds: string[];
  cursorPosition: CursorPosition;
  saveStatus: EditorSaveStatus;
  lastSavedAt: string | null;

  // Explorer state
  expandedFolderIds: string[];
  selectedFolderId: string | null;

  // Settings & layout state
  settings: EditorSettings;
  sidebarOpen: boolean;
  bottomPanelOpen: boolean;
  bottomPanelTab: BottomPanelTab;
  bottomPanelHeight: number;
  settingsOpen: boolean;
  notification: NotificationBanner | null;

  // Collaboration state (separate from editor state; no Y.Doc stored here)
  roomId: string | null;
  collaborationStatus: CollaborationStatus;
  collaborationError: string | null;
  participants: Participant[];
  sessionId: string | null;
  displayName: string;
  collaborationEnabled: boolean;
  joinDialogOpen: boolean;

  // Actions
  hydrate: () => Promise<void>;
  openFile: (fileId: string) => void;
  closeTab: (fileId: string) => void;
  closeOtherTabs: (fileId: string) => void;
  updateFileContent: (fileId: string, content: string) => void;
  saveFile: (fileId?: string) => Promise<void>;
  saveAllFiles: () => Promise<void>;
  createNode: (input: CreateFileInput) => Promise<FileOperationResult<ProjectFile>>;
  renameNode: (fileId: string, newName: string) => Promise<FileOperationResult>;
  deleteNode: (fileId: string) => Promise<FileOperationResult>;
  setFileLanguage: (fileId: string, language: SupportedLanguage) => Promise<void>;
  toggleFolder: (folderId: string) => void;
  setSelectedFolder: (folderId: string | null) => void;
  updateSettings: (partial: Partial<EditorSettings>) => void;
  resetSettings: () => void;
  toggleTheme: () => void;
  setCursorPosition: (position: CursorPosition) => void;
  setSidebarOpen: (open: boolean) => void;
  setBottomPanelOpen: (open: boolean) => void;
  setBottomPanelTab: (tab: BottomPanelTab) => void;
  setBottomPanelHeight: (height: number) => void;
  setSettingsOpen: (open: boolean) => void;
  restoreDefaultProject: () => Promise<void>;
  renameProject: (name: string) => Promise<void>;
  showNotification: (message: string, tone?: NotificationBanner['tone']) => void;
  clearNotification: () => void;

  // Collaboration actions
  setJoinDialogOpen: (open: boolean) => void;
  setDisplayName: (name: string) => void;
  createCollabRoom: (displayName?: string) => Promise<string | null>;
  joinCollabRoom: (roomId: string, displayName?: string) => Promise<{ ok: boolean; error?: string }>;
  leaveCollabRoom: () => Promise<void>;
  applyRemoteFiles: (files: ProjectFile[]) => void;
  setCollaborationState: (partial: {
    roomId?: string | null;
    collaborationStatus?: CollaborationStatus;
    collaborationError?: string | null;
    participants?: Participant[];
    sessionId?: string | null;
    collaborationEnabled?: boolean;
  }) => void;
}

const initialFallbackProject = createDefaultProject();

function pickInitialFileId(project: Project): string | null {
  const preferred = project.files.find((f) => f.id === 'file-index-ts' && f.type === 'file');
  if (preferred) return preferred.id;
  const firstFile = project.files.find((f) => f.type === 'file');
  return firstFile ? firstFile.id : null;
}

function getAllFolderIds(project: Project): string[] {
  return project.files.filter((f) => f.type === 'folder').map((f) => f.id);
}

function persistUiSnapshot(state: {
  openTabIds: string[];
  activeFileId: string | null;
  expandedFolderIds: string[];
  sidebarOpen: boolean;
  bottomPanelOpen: boolean;
}): void {
  editorService.saveUiState({
    openTabIds: state.openTabIds,
    activeFileId: state.activeFileId,
    expandedFolderIds: state.expandedFolderIds,
    sidebarOpen: state.sidebarOpen,
    bottomPanelOpen: state.bottomPanelOpen,
  });
}

export const useEditorStore = create<EditorState>((set, get) => ({
  project: initialFallbackProject,
  isHydrated: false,
  isLoading: true,

  openTabIds: [],
  activeFileId: null,
  dirtyFileIds: [],
  cursorPosition: { lineNumber: 1, column: 1 },
  saveStatus: 'saved',
  lastSavedAt: null,

  expandedFolderIds: getAllFolderIds(initialFallbackProject),
  selectedFolderId: null,

  settings: { ...DEFAULT_EDITOR_SETTINGS },
  sidebarOpen: true,
  bottomPanelOpen: true,
  bottomPanelTab: 'output',
  bottomPanelHeight: PANEL_HEIGHT_LIMITS.default,
  settingsOpen: false,
  notification: null,

  roomId: null,
  collaborationStatus: 'disconnected',
  collaborationError: null,
  participants: [],
  sessionId: null,
  displayName: 'Guest',
  collaborationEnabled: false,
  joinDialogOpen: false,

  hydrate: async () => {
    const project = await projectService.getProject(DEFAULT_PROJECT_ID);
    const settings = editorService.loadSettings();
    const ui = editorService.loadUiState();

    const validFileIds = new Set(
      project.files.filter((f) => f.type === 'file').map((f) => f.id),
    );
    const validFolderIds = new Set(
      project.files.filter((f) => f.type === 'folder').map((f) => f.id),
    );

    const openTabIds = ui
      ? ui.openTabIds.filter((id) => validFileIds.has(id))
      : [];

    const initialFileId = pickInitialFileId(project);
    const activeFileId =
      ui?.activeFileId && validFileIds.has(ui.activeFileId)
        ? ui.activeFileId
        : openTabIds[0] ?? initialFileId;

    const finalTabs =
      openTabIds.length > 0
        ? openTabIds
        : activeFileId
          ? [activeFileId]
          : [];

    const expandedFolderIds = ui
      ? ui.expandedFolderIds.filter((id) => validFolderIds.has(id))
      : getAllFolderIds(project);

    const sidebarOpen = ui?.sidebarOpen ?? true;
    const bottomPanelOpen = ui?.bottomPanelOpen ?? true;

    set({
      project,
      settings,
      openTabIds: finalTabs,
      activeFileId,
      expandedFolderIds,
      sidebarOpen,
      bottomPanelOpen,
      isHydrated: true,
      isLoading: false,
      saveStatus: 'saved',
      lastSavedAt: project.updatedAt,
    });
  },

  openFile: (fileId) => {
    const { project, openTabIds, expandedFolderIds, sidebarOpen, bottomPanelOpen } = get();
    const file = project.files.find((f) => f.id === fileId && f.type === 'file');
    if (!file) return;

    const nextTabs = openTabIds.includes(fileId) ? openTabIds : [...openTabIds, fileId];

    // Ensure ancestor folders are expanded so the active file is visible in the tree.
    const nextExpanded = new Set(expandedFolderIds);
    let currentParent = file.parentId;
    while (currentParent) {
      nextExpanded.add(currentParent);
      const parentNode = project.files.find((item) => item.id === currentParent);
      currentParent = parentNode?.parentId ?? null;
    }

    const updatedExpanded = Array.from(nextExpanded);

    set({
      openTabIds: nextTabs,
      activeFileId: fileId,
      expandedFolderIds: updatedExpanded,
      selectedFolderId: file.parentId,
      cursorPosition: { lineNumber: 1, column: 1 },
    });

    persistUiSnapshot({
      openTabIds: nextTabs,
      activeFileId: fileId,
      expandedFolderIds: updatedExpanded,
      sidebarOpen,
      bottomPanelOpen,
    });
  },

  closeTab: (fileId) => {
    const { openTabIds, activeFileId, expandedFolderIds, sidebarOpen, bottomPanelOpen } = get();
    const idx = openTabIds.indexOf(fileId);
    if (idx === -1) return;

    const nextTabs = openTabIds.filter((id) => id !== fileId);
    let nextActive = activeFileId;
    if (activeFileId === fileId) {
      nextActive = nextTabs[idx] ?? nextTabs[idx - 1] ?? null;
    }

    set({
      openTabIds: nextTabs,
      activeFileId: nextActive,
    });

    persistUiSnapshot({
      openTabIds: nextTabs,
      activeFileId: nextActive,
      expandedFolderIds,
      sidebarOpen,
      bottomPanelOpen,
    });
  },

  closeOtherTabs: (fileId) => {
    const { openTabIds, expandedFolderIds, sidebarOpen, bottomPanelOpen } = get();
    if (!openTabIds.includes(fileId)) return;

    const nextTabs = [fileId];
    set({ openTabIds: nextTabs, activeFileId: fileId });

    persistUiSnapshot({
      openTabIds: nextTabs,
      activeFileId: fileId,
      expandedFolderIds,
      sidebarOpen,
      bottomPanelOpen,
    });
  },

  updateFileContent: (fileId, content) => {
    const { project, dirtyFileIds } = get();
    const target = project.files.find((f) => f.id === fileId && f.type === 'file');
    if (!target || target.content === content) return;

    const nextFiles = project.files.map((f) =>
      f.id === fileId ? { ...f, content, updatedAt: getIsoTimestamp() } : f,
    );
    const nextDirty = dirtyFileIds.includes(fileId)
      ? dirtyFileIds
      : [...dirtyFileIds, fileId];

    set({
      project: { ...project, files: nextFiles, updatedAt: getIsoTimestamp() },
      dirtyFileIds: nextDirty,
      saveStatus: 'unsaved',
    });
  },

  saveFile: async (fileId) => {
    const state = get();
    const targetId = fileId ?? state.activeFileId;
    if (!targetId) return;

    set({ saveStatus: 'saving' });
    await projectService.saveProject(state.project);

    const nextDirty = state.dirtyFileIds.filter((id) => id !== targetId);
    const now = getIsoTimestamp();
    set({
      dirtyFileIds: nextDirty,
      saveStatus: nextDirty.length === 0 ? 'saved' : 'unsaved',
      lastSavedAt: now,
    });
  },

  saveAllFiles: async () => {
    const state = get();
    set({ saveStatus: 'saving' });
    await projectService.saveProject(state.project);
    const now = getIsoTimestamp();
    set({
      dirtyFileIds: [],
      saveStatus: 'saved',
      lastSavedAt: now,
    });
  },

  createNode: async (input) => {
    const state = get();
    const result = await projectService.createFile(state.project, input);
    if (!result.ok || !result.data) {
      return { ok: false, error: result.error ?? 'Failed to create item.' };
    }

    const { project, file } = result.data;
    const nextExpanded = new Set(state.expandedFolderIds);
    if (input.parentId) {
      nextExpanded.add(input.parentId);
    }
    if (file.type === 'folder') {
      nextExpanded.add(file.id);
    }

    const nextTabs =
      file.type === 'file' ? [...state.openTabIds, file.id] : state.openTabIds;
    const nextActive = file.type === 'file' ? file.id : state.activeFileId;
    const nextSelectedFolder = file.type === 'folder' ? file.id : file.parentId;
    const updatedExpanded = Array.from(nextExpanded);

    set({
      project,
      openTabIds: nextTabs,
      activeFileId: nextActive,
      expandedFolderIds: updatedExpanded,
      selectedFolderId: nextSelectedFolder,
      saveStatus: state.dirtyFileIds.length === 0 ? 'saved' : 'unsaved',
      lastSavedAt: project.updatedAt,
    });

    persistUiSnapshot({
      openTabIds: nextTabs,
      activeFileId: nextActive,
      expandedFolderIds: updatedExpanded,
      sidebarOpen: state.sidebarOpen,
      bottomPanelOpen: state.bottomPanelOpen,
    });

    get().showNotification(`Created ${file.type} "${file.name}"`, 'success');
    if (get().collaborationEnabled) {
      collaborationProvider.syncFileCreated(file);
    }
    return { ok: true, data: file };
  },

  renameNode: async (fileId, newName) => {
    const state = get();
    const result = await projectService.renameFile(state.project, fileId, newName);
    if (!result.ok || !result.data) {
      return { ok: false, error: result.error ?? 'Failed to rename item.' };
    }

    set({
      project: result.data,
      lastSavedAt: result.data.updatedAt,
    });

    if (get().collaborationEnabled) {
      collaborationProvider.syncFilesMetadata(result.data.files);
    }

    get().showNotification(`Renamed to "${newName.trim()}"`, 'success');
    return { ok: true };
  },

  deleteNode: async (fileId) => {
    const state = get();
    const target = state.project.files.find((f) => f.id === fileId);
    const result = await projectService.deleteFileFromProject(state.project, fileId);
    if (!result.ok || !result.data) {
      return { ok: false, error: result.error ?? 'Failed to delete item.' };
    }

    const { project, deletedIds } = result.data;
    const deletedSet = new Set(deletedIds);

    const nextTabs = state.openTabIds.filter((id) => !deletedSet.has(id));
    const nextDirty = state.dirtyFileIds.filter((id) => !deletedSet.has(id));
    const nextExpanded = state.expandedFolderIds.filter((id) => !deletedSet.has(id));
    const nextActive =
      state.activeFileId && deletedSet.has(state.activeFileId)
        ? nextTabs[0] ?? pickInitialFileId(project)
        : state.activeFileId;
    const finalTabs =
      nextActive && !nextTabs.includes(nextActive) ? [...nextTabs, nextActive] : nextTabs;
    const nextSelectedFolder =
      state.selectedFolderId && deletedSet.has(state.selectedFolderId)
        ? null
        : state.selectedFolderId;

    set({
      project,
      openTabIds: finalTabs,
      activeFileId: nextActive,
      dirtyFileIds: nextDirty,
      expandedFolderIds: nextExpanded,
      selectedFolderId: nextSelectedFolder,
      saveStatus: nextDirty.length === 0 ? 'saved' : 'unsaved',
      lastSavedAt: project.updatedAt,
    });

    persistUiSnapshot({
      openTabIds: finalTabs,
      activeFileId: nextActive,
      expandedFolderIds: nextExpanded,
      sidebarOpen: state.sidebarOpen,
      bottomPanelOpen: state.bottomPanelOpen,
    });

    if (target) {
      get().showNotification(`Deleted "${target.name}"`, 'info');
    }
    if (get().collaborationEnabled) {
      collaborationProvider.syncFilesMetadata(project.files);
    }
    return { ok: true };
  },

  setFileLanguage: async (fileId, language) => {
    const state = get();
    const result = await projectService.updateFileLanguage(state.project, fileId, language);
    if (!result.ok || !result.data) return;

    set({
      project: result.data,
      lastSavedAt: result.data.updatedAt,
    });
    if (get().collaborationEnabled) {
      collaborationProvider.syncFilesMetadata(result.data.files);
    }
  },

  toggleFolder: (folderId) => {
    const state = get();
    const exists = state.expandedFolderIds.includes(folderId);
    const nextExpanded = exists
      ? state.expandedFolderIds.filter((id) => id !== folderId)
      : [...state.expandedFolderIds, folderId];

    set({ expandedFolderIds: nextExpanded, selectedFolderId: folderId });
    persistUiSnapshot({
      openTabIds: state.openTabIds,
      activeFileId: state.activeFileId,
      expandedFolderIds: nextExpanded,
      sidebarOpen: state.sidebarOpen,
      bottomPanelOpen: state.bottomPanelOpen,
    });
  },

  setSelectedFolder: (folderId) => {
    set({ selectedFolderId: folderId });
  },

  updateSettings: (partial) => {
    const nextSettings = { ...get().settings, ...partial };
    editorService.saveSettings(nextSettings);
    set({ settings: nextSettings });
  },

  resetSettings: () => {
    const defaults = editorService.resetSettings();
    set({ settings: defaults });
    get().showNotification('Editor settings restored to defaults.', 'info');
  },

  toggleTheme: () => {
    const current = get().settings.theme;
    get().updateSettings({ theme: current === 'dark' ? 'light' : 'dark' });
  },

  setCursorPosition: (position) => {
    const current = get().cursorPosition;
    if (
      current.lineNumber === position.lineNumber &&
      current.column === position.column
    ) {
      return;
    }
    set({ cursorPosition: position });
  },

  setSidebarOpen: (open) => {
    const state = get();
    set({ sidebarOpen: open });
    persistUiSnapshot({
      openTabIds: state.openTabIds,
      activeFileId: state.activeFileId,
      expandedFolderIds: state.expandedFolderIds,
      sidebarOpen: open,
      bottomPanelOpen: state.bottomPanelOpen,
    });
  },

  setBottomPanelOpen: (open) => {
    const state = get();
    set({ bottomPanelOpen: open });
    persistUiSnapshot({
      openTabIds: state.openTabIds,
      activeFileId: state.activeFileId,
      expandedFolderIds: state.expandedFolderIds,
      sidebarOpen: state.sidebarOpen,
      bottomPanelOpen: open,
    });
  },

  setBottomPanelTab: (tab) => {
    const state = get();
    set({ bottomPanelTab: tab, bottomPanelOpen: true });
    if (!state.bottomPanelOpen) {
      persistUiSnapshot({
        openTabIds: state.openTabIds,
        activeFileId: state.activeFileId,
        expandedFolderIds: state.expandedFolderIds,
        sidebarOpen: state.sidebarOpen,
        bottomPanelOpen: true,
      });
    }
  },

  setBottomPanelHeight: (height) => {
    const clamped = Math.min(
      PANEL_HEIGHT_LIMITS.max,
      Math.max(PANEL_HEIGHT_LIMITS.min, Math.round(height)),
    );
    set({ bottomPanelHeight: clamped });
  },

  setSettingsOpen: (open) => {
    set({ settingsOpen: open });
  },

  restoreDefaultProject: async () => {
    const fresh = await projectService.restoreDefaultProject();
    const initialFileId = pickInitialFileId(fresh);
    const expandedFolderIds = getAllFolderIds(fresh);
    const openTabIds = initialFileId ? [initialFileId] : [];

    set({
      project: fresh,
      openTabIds,
      activeFileId: initialFileId,
      dirtyFileIds: [],
      expandedFolderIds,
      selectedFolderId: null,
      cursorPosition: { lineNumber: 1, column: 1 },
      saveStatus: 'saved',
      lastSavedAt: fresh.updatedAt,
    });

    persistUiSnapshot({
      openTabIds,
      activeFileId: initialFileId,
      expandedFolderIds,
      sidebarOpen: get().sidebarOpen,
      bottomPanelOpen: get().bottomPanelOpen,
    });

    get().showNotification('Default starter project restored.', 'success');
  },

  renameProject: async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const nextProject: Project = {
      ...get().project,
      name: trimmed,
      updatedAt: getIsoTimestamp(),
    };
    await projectService.saveProject(nextProject);
    set({ project: nextProject, lastSavedAt: nextProject.updatedAt });
  },

  showNotification: (message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set({ notification: { id, message, tone } });
  },

  clearNotification: () => {
    set({ notification: null });
  },

  setJoinDialogOpen: (open) => {
    set({ joinDialogOpen: open });
  },

  setDisplayName: (name) => {
    set({ displayName: name.trim() || 'Guest' });
  },

  setCollaborationState: (partial) => {
    set(partial);
  },

  applyRemoteFiles: (remoteFiles) => {
    if (remoteFiles.length === 0) return;
    const state = get();
    const validFileIds = new Set(remoteFiles.filter((f) => f.type === 'file').map((f) => f.id));
    const validFolderIds = new Set(remoteFiles.filter((f) => f.type === 'folder').map((f) => f.id));

    const openTabIds = state.openTabIds.filter((id) => validFileIds.has(id));
    const activeFileId =
      state.activeFileId && validFileIds.has(state.activeFileId)
        ? state.activeFileId
        : openTabIds[0] ?? remoteFiles.find((f) => f.type === 'file')?.id ?? null;
    const finalTabs =
      activeFileId && !openTabIds.includes(activeFileId)
        ? [...openTabIds, activeFileId]
        : openTabIds;

    const expandedFolderIds = state.expandedFolderIds.filter((id) => validFolderIds.has(id));

    set({
      project: {
        ...state.project,
        files: remoteFiles,
        updatedAt: getIsoTimestamp(),
      },
      openTabIds: finalTabs,
      activeFileId,
      expandedFolderIds:
        expandedFolderIds.length > 0
          ? expandedFolderIds
          : Array.from(validFolderIds),
    });
  },

  createCollabRoom: async (requestedName) => {
    const state = get();
    const displayName = (requestedName ?? state.displayName).trim() || 'Guest';

    collaborationProvider.setCallbacks({
      onStatusChange: (status, error) =>
        set({ collaborationStatus: status, collaborationError: error ?? null }),
      onParticipantsChange: (participants) => set({ participants }),
      onFilesMetadataChange: (files) => get().applyRemoteFiles(files),
      onUserEvent: (message, tone) => get().showNotification(message, tone),
    });

    const result = await collaborationProvider.createRoom(displayName, state.project.files);
    if (!result.ok) {
      get().showNotification(result.message, 'error');
      return null;
    }

    set({
      roomId: result.roomId,
      sessionId: result.sessionId,
      displayName: result.participant.displayName,
      participants: result.participants,
      collaborationEnabled: true,
      collaborationStatus: 'connected',
      collaborationError: null,
    });

    get().showNotification(`Room "${result.roomId}" created. Share the link to collaborate!`, 'success');
    return result.roomId;
  },

  joinCollabRoom: async (roomId, requestedName) => {
    const state = get();
    const displayName = (requestedName ?? state.displayName).trim() || 'Guest';

    collaborationProvider.setCallbacks({
      onStatusChange: (status, error) =>
        set({ collaborationStatus: status, collaborationError: error ?? null }),
      onParticipantsChange: (participants) => set({ participants }),
      onFilesMetadataChange: (files) => get().applyRemoteFiles(files),
      onUserEvent: (message, tone) => get().showNotification(message, tone),
    });

    const result = await collaborationProvider.joinRoom(roomId.trim(), displayName);
    if (!result.ok) {
      get().showNotification(result.message, 'error');
      return { ok: false, error: result.message };
    }

    set({
      roomId: result.roomId,
      sessionId: result.sessionId,
      displayName: result.participant.displayName,
      participants: result.participants,
      collaborationEnabled: true,
      collaborationStatus: 'connected',
      collaborationError: null,
      joinDialogOpen: false,
    });

    get().applyRemoteFiles(result.files);
    get().showNotification(`Joined room "${result.roomId}"`, 'success');
    return { ok: true };
  },

  leaveCollabRoom: async () => {
    await collaborationProvider.leaveRoom();
    set({
      roomId: null,
      sessionId: null,
      participants: [],
      collaborationEnabled: false,
      collaborationStatus: 'disconnected',
      collaborationError: null,
    });
    get().showNotification('Left the collaboration room.', 'info');
  },
}));
