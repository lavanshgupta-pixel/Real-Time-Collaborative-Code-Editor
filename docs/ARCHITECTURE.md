# Architecture Guide — CollabCode (Phase 1)

This document explains the frontend architecture of CollabCode Phase 1 and how it is structured to support Phase 2+ backend, real-time collaboration, and code execution services without rewriting UI components.

---

## 1. Layered Design

The application follows a strict separation of concerns:

```mermaid
flowchart TD
    UI["React UI Components (TopBar, FileExplorer, CodeEditor, BottomPanel)"]
    Hooks["Hooks (useEditor, useLocalPersistence)"]
    Store["Zustand Store (editor-store.ts)"]
    Services["Service Layer (ProjectService, EditorService, CollaborationProvider)"]
    Adapter["Storage / Transport Adapter (LocalStorageAdapter today; HTTP/WS later)"]

    UI --> Hooks
    UI --> Store
    Hooks --> Store
    Store --> Services
    Services --> Adapter
```

1. **UI Components (`src/components/`)**: Presentational and interactive views. They dispatch actions to the store and never access `localStorage` directly or implement file-system business rules.
2. **Hooks (`src/hooks/`)**: Derived selectors (`useEditor`) and lifecycle orchestration (`useLocalPersistence` for client hydration and debounced auto-save).
3. **State Store (`src/store/editor-store.ts`)**: Single source of truth for project data, open tabs, active file, dirty tracking, explorer state, editor settings, and UI layout state.
4. **Services (`src/services/`)**: Typed interfaces encapsulating all persistence and validation logic.
5. **Domain Utilities & Models (`src/types/`, `src/lib/`)**: Pure TypeScript interfaces, language configuration, path/tree utilities, and starter project seed data.

---

## 2. State Management

Zustand manages all client-side editor state in `src/store/editor-store.ts`:

- **Project Data:** `project` (contains `id`, `name`, `description`, `files`, timestamps).
- **Tab & Editing State:** `openTabIds`, `activeFileId`, `dirtyFileIds`, `cursorPosition`, `saveStatus`.
- **Explorer State:** `expandedFolderIds`, `selectedFolderId`.
- **Editor Settings:** `theme`, `fontSize`, `minimap`, `wordWrap`, `tabSize`, `lineNumbers`.
- **UI Layout State:** `sidebarOpen`, `bottomPanelOpen`, `bottomPanelTab`, `bottomPanelHeight`, `settingsOpen`, `notification`.

Components subscribe to narrow slices using selector functions (e.g., `useEditorStore((s) => s.sidebarOpen)`) to avoid unnecessary re-renders while typing in Monaco.

---

## 3. Data Flow

1. **Initial Load:** `useLocalPersistence` calls `hydrate()` inside a client `useEffect`, avoiding SSR/CSR hydration mismatches.
2. **Opening a File:** `FileTree` triggers `openFile(fileId)` -> store adds the ID to `openTabIds`, expands ancestor folders, updates `activeFileId`, and persists the UI snapshot via `editorService`.
3. **Editing Code:** Monaco's `onChange` calls `updateFileContent(fileId, content)` -> store updates the file in memory and marks it in `dirtyFileIds`.
4. **Saving Changes:**
   - Automatic: `useLocalPersistence` debounces (600ms) and calls `saveAllFiles()` when `dirtyFileIds` is non-empty.
   - Manual: `Ctrl+S` / `Cmd+S` or the toolbar **Save** button calls `saveFile(activeFileId)`.
5. **File Operations:** `createNode`, `renameNode`, and `deleteNode` delegate validation (empty name, invalid characters, duplicate sibling names) and path recomputation to `projectService`, then update store tabs and active file consistently.

---

## 4. Storage Abstraction

All browser storage calls are isolated inside `src/services/storage.service.ts` via the `StorageAdapter` interface (`getItem`, `setItem`, `removeItem`). It safely checks for `window` availability and catches JSON parse/quota errors.

- `editor.service.ts` stores `EditorSettings` and `PersistedUiState`.
- `project.service.ts` implements `ProjectService` via `LocalProjectService`.

No React component touches `window.localStorage` directly.

---

## 5. Future REST API Integration (Phase 2+)

`src/services/project.service.ts` defines the replaceable `ProjectService` contract:

```ts
export interface ProjectService {
  getProject(projectId: string): Promise<Project>;
  createProject(data: CreateProjectInput): Promise<Project>;
  saveProject(project: Project): Promise<void>;
  restoreDefaultProject(): Promise<Project>;
  createFile(...): Promise<FileOperationResult<{ project: Project; file: ProjectFile }>>;
  renameFile(...): Promise<FileOperationResult<Project>>;
  updateFile(fileId: string, content: string): Promise<void>;
  updateFileLanguage(...): Promise<FileOperationResult<Project>>;
  deleteFile(fileId: string): Promise<void>;
  deleteFileFromProject(...): Promise<FileOperationResult<{ project: Project; deletedIds: string[] }>>;
}
```

To migrate to a Node.js + PostgreSQL backend:

1. Create `HttpProjectService implements ProjectService` using `process.env.NEXT_PUBLIC_API_BASE_URL`.
2. Swap the exported `projectService` instance in `src/services/project.service.ts` (or inject via environment flag).
3. Keep `editor-store.ts` and all React components unchanged.

---

## 6. Future Socket.IO + Yjs Integration (Phase 2)

`src/services/collaboration.service.ts` defines the `CollaborationProvider` interface:

- `connect(config)` / `disconnect()`
- `bindFile(fileId)` / `unbindFile(fileId)`
- `onPresenceChange(listener)`

In Phase 2, a `YjsCollaborationProvider` will:

1. Connect to `NEXT_PUBLIC_COLLAB_WS_URL` via Socket.IO / `y-websocket`.
2. Maintain a `Y.Doc` per project with a `Y.Text` entry keyed by `file.id`.
3. Bind Monaco's active `ITextModel` inside `CodeEditor.tsx`'s `onMount` lifecycle using `y-monaco`.
4. Stream collaborator cursors and presence metadata into the store without coupling CRDT internals to React UI components.

---

## 7. How to Add a New Programming Language

1. Add the language ID to the `SupportedLanguage` union in `src/types/file.types.ts`.
2. Append its `LanguageDefinition` entry (`id`, `label`, `shortLabel`, `monacoLanguage`, `extensions`, `color`, `defaultTemplate`) to `LANGUAGES` in `src/lib/language-config.ts`.
3. (Optional) Add a custom icon case in `src/components/ui/FileIcon.tsx`.

Language detection on file creation/rename, the toolbar dropdown, the status bar label, and Monaco syntax highlighting update automatically.
