# CollabCode — Real-Time Collaborative Code Editor (Phase 2)

A modular, production-grade collaborative code editor built with **Next.js**, **TypeScript**, **Monaco Editor**, **Zustand**, **Yjs**, **y-monaco**, and **Socket.IO**.

Phase 2 adds a dedicated Node.js/Express/Socket.IO backend with CRDT-based real-time synchronization, live cursors & selections, guest presence, shareable room URLs (`/editor/room/[roomId]`), multi-file metadata sync, and reconnection reconciliation.

No external API keys, databases, or authentication are required yet.

---

## Technology Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS v4
- **Editor:** Monaco Editor (`@monaco-editor/react`)
- **State Management:** Zustand
- **Icons:** Lucide React
- **Validation / Forms Ready:** React Hook Form & Zod (installed for future forms)

---

## Getting Started

### Prerequisites

- Node.js 20+ (LTS recommended)
- npm 10+

### Installation

```bash
npm install
```

### Run Locally (Phase 2 — Frontend + Backend)

Start the backend collaboration server (port `4000`):

```bash
npm --prefix backend install
npm --prefix backend run dev
```

In a second terminal, start the frontend Next.js app (port `3000`):

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser, click **New Room**, and share the `/editor/room/<roomId>` link with another browser tab or user.

See [docs/COLLABORATION.md](docs/COLLABORATION.md) for the complete Yjs + Socket.IO architecture, event reference, and reconnection flow.

### Other Commands

```bash
npm run typecheck   # Run strict TypeScript type checking
npm run lint        # Run ESLint
npm run build       # Build for production
npm run start       # Start the production server
```

---

## Folder Structure

```text
src/
├── app/
│   ├── layout.tsx              # Root layout, fonts (Inter & JetBrains Mono), dark theme default
│   ├── page.tsx                # App entry point rendering EditorWorkspace
│   └── globals.css             # CSS custom properties for dark/light themes and scrollbars
│
├── components/
│   ├── EditorWorkspace.tsx     # Main IDE shell, hydration, theme sync, global shortcuts
│   ├── layout/
│   │   ├── TopBar.tsx          # App logo, project/file info, language badge, Run/Share/Theme/Settings
│   │   ├── Sidebar.tsx         # Responsive sidebar container with mobile backdrop
│   │   └── StatusBar.tsx       # Save status, cursor Ln/Col, indentation, UTF-8, LF, language
│   ├── editor/
│   │   ├── CodeEditor.tsx      # Client-only Monaco Editor integration & custom themes
│   │   ├── EditorTabs.tsx      # Open file tabs with active highlight & unsaved indicator
│   │   ├── EditorToolbar.tsx   # Breadcrumb path, language picker, font size, wrap, minimap, save
│   │   └── EditorSettings.tsx  # Settings modal (theme, font, tab size, line numbers, reset/restore)
│   ├── explorer/
│   │   ├── FileExplorer.tsx    # File tree orchestrator and inline create form
│   │   ├── FileTree.tsx        # Recursive folder/file tree with inline rename & delete
│   │   └── FileActions.tsx     # New file, new folder, and restore default project actions
│   ├── panels/
│   │   └── BottomPanel.tsx     # Collapsible, resizable Output/Problems/Terminal UI placeholders
│   └── ui/
│       ├── Button.tsx          # Shared button primitive
│       └── FileIcon.tsx        # Language/folder icon mapping
│
├── store/
│   └── editor-store.ts         # Centralized Zustand store for project, tabs, explorer & settings
│
├── services/
│   ├── storage.service.ts      # Safe localStorage adapter (isolated from UI)
│   ├── project.service.ts      # Backend-ready ProjectService interface + LocalProjectService
│   ├── editor.service.ts       # Editor settings & UI state persistence service
│   └── collaboration.service.ts# Phase 2 boundary interface for Socket.IO / Yjs
│
├── types/
│   ├── editor.types.ts         # Editor settings, theme, panel, cursor, language types
│   ├── file.types.ts           # ProjectFile, tree node, create/result types
│   └── project.types.ts        # Project and metadata types
│
├── lib/
│   ├── constants.ts            # App constants, storage keys, limits, defaults
│   ├── default-project.ts      # Starter multi-language project template
│   ├── language-config.ts      # Supported language definitions & extension detection
│   └── utils.ts                # ID generator, path builder, tree builder, validation helpers
│
└── hooks/
    ├── useEditor.ts            # Derived active file, open tabs, and dirty state hook
    └── useLocalPersistence.ts  # Client hydration and debounced auto-save hook
```

---

## Current Features (Phase 1)

- **Monaco Editor Integration:** Real code editing with syntax highlighting, line numbers, minimap, auto-indentation, bracket pair colorization, code folding, automatic layout adjustment, and dark/light themes.
- **8 Supported Languages:** TypeScript, JavaScript, Python, C++, Java, HTML, CSS, and JSON — with automatic extension detection and manual override from the toolbar.
- **Working File Explorer:** Create files and folders (at root or inside selected folder), inline rename with duplicate/invalid-name validation, recursive folder delete, expand/collapse, active file highlight, and restore default project.
- **Tab-Based Navigation:** Open multiple files, switch tabs, close individual tabs, and see unsaved-change indicators.
- **Local Persistence:** Project files, open tabs, expanded folders, and editor preferences persist across page reloads via `localStorage`. Includes debounced auto-save and manual save (`Ctrl+S` / `Cmd+S`).
- **Keyboard Shortcuts:** `Ctrl+S` / `Cmd+S` to save locally, `Ctrl+B` / `Cmd+B` to toggle the file explorer.
- **Collapsible & Resizable Bottom Panel:** Output, Problems, and Terminal tabs ready for future backend services.
- **Responsive Layout:** Adapts cleanly across desktop and smaller viewports with a slide-over sidebar drawer on mobile.

---

## Intentionally Not Implemented Yet (Phase 1 Scope)

- Real-time collaborative editing (Socket.IO / Yjs / CRDT presence)
- User authentication and authorization
- Backend API / PostgreSQL / Redis database connections
- Code execution engine or interactive terminal PTY
- Language server diagnostics (Problems panel)

Clicking **Run** or **Share** displays an informational notice rather than faking execution or collaboration.

---

## Architecture & Future Integration

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for a full breakdown of state management, data flow, the storage abstraction, future REST API and Socket.IO/Yjs integration boundaries, and how to add new programming languages.

### Future Environment Variables

Copy `.env.example` to `.env.local` when backend services are added in Phase 2+:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api
NEXT_PUBLIC_COLLAB_WS_URL=ws://localhost:4000
NEXT_PUBLIC_EXECUTION_API_URL=http://localhost:4001/execute
```
