import { DEFAULT_PROJECT_ID } from './constants';
import type { Project } from '@/types/project.types';

export function createDefaultProject(): Project {
  const now = new Date().toISOString();

  return {
    id: DEFAULT_PROJECT_ID,
    name: 'collab-workspace',
    description: 'Starter multi-language project for CollabCode Phase 1.',
    createdAt: now,
    updatedAt: now,
    files: [
      {
        id: 'folder-src',
        name: 'src',
        path: 'src',
        language: 'typescript',
        content: '',
        parentId: null,
        type: 'folder',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'file-index-ts',
        name: 'index.ts',
        path: 'src/index.ts',
        language: 'typescript',
        parentId: 'folder-src',
        type: 'file',
        createdAt: now,
        updatedAt: now,
        content: `import { formatGreeting } from './utils';

interface WorkspaceConfig {
  name: string;
  version: string;
  collaborationEnabled: boolean;
}

const config: WorkspaceConfig = {
  name: 'CollabCode',
  version: '0.1.0',
  collaborationEnabled: false,
};

function bootstrap(workspace: WorkspaceConfig): void {
  const message = formatGreeting(workspace.name, workspace.version);
  console.log(message);
  console.log('CRDT Sync:', workspace.collaborationEnabled ? 'Ready' : 'Planned for Phase 2');
}

bootstrap(config);
`,
      },
      {
        id: 'file-utils-ts',
        name: 'utils.ts',
        path: 'src/utils.ts',
        language: 'typescript',
        parentId: 'folder-src',
        type: 'file',
        createdAt: now,
        updatedAt: now,
        content: `export function formatGreeting(appName: string, version: string): string {
  return \`[\${appName} v\${version}] Core editor initialized.\`;
}

export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  waitMs: number,
): (...args: Args) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: Args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), waitMs);
  };
}
`,
      },
      {
        id: 'file-app-js',
        name: 'app.js',
        path: 'src/app.js',
        language: 'javascript',
        parentId: 'folder-src',
        type: 'file',
        createdAt: now,
        updatedAt: now,
        content: `const supportedLanguages = [
  'JavaScript',
  'TypeScript',
  'Python',
  'C++',
  'Java',
  'HTML',
  'CSS',
  'JSON',
];

function listLanguages(items) {
  return items.map((lang, idx) => \`\${idx + 1}. \${lang}\`).join('\\n');
}

console.log('Supported Languages:\\n' + listLanguages(supportedLanguages));
`,
      },
      {
        id: 'file-styles-css',
        name: 'styles.css',
        path: 'src/styles.css',
        language: 'css',
        parentId: 'folder-src',
        type: 'file',
        createdAt: now,
        updatedAt: now,
        content: `:root {
  --bg-editor: #0d1117;
  --bg-sidebar: #111622;
  --accent: #3b82f6;
  --text-primary: #e2e8f0;
}

.editor-shell {
  display: grid;
  grid-template-rows: 44px 1fr 24px;
  height: 100vh;
  background-color: var(--bg-editor);
  color: var(--text-primary);
}
`,
      },
      {
        id: 'folder-examples',
        name: 'examples',
        path: 'examples',
        language: 'python',
        content: '',
        parentId: null,
        type: 'folder',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'file-main-py',
        name: 'main.py',
        path: 'examples/main.py',
        language: 'python',
        parentId: 'folder-examples',
        type: 'file',
        createdAt: now,
        updatedAt: now,
        content: `from dataclasses import dataclass


@dataclass
class Document:
    id: str
    title: str
    language: str


def summarize(doc: Document) -> str:
    return f"{doc.title} ({doc.language}) [id={doc.id}]"


if __name__ == "__main__":
    sample = Document(id="doc-101", title="main.py", language="python")
    print(summarize(sample))
`,
      },
      {
        id: 'file-solution-cpp',
        name: 'solution.cpp',
        path: 'examples/solution.cpp',
        language: 'cpp',
        parentId: 'folder-examples',
        type: 'file',
        createdAt: now,
        updatedAt: now,
        content: `#include <iostream>
#include <vector>

int main() {
    std::vector<int> numbers = {1, 2, 3, 4, 5};
    int sum = 0;

    for (int n : numbers) {
        sum += n;
    }

    std::cout << "Sum: " << sum << std::endl;
    return 0;
}
`,
      },
      {
        id: 'file-main-java',
        name: 'Main.java',
        path: 'examples/Main.java',
        language: 'java',
        parentId: 'folder-examples',
        type: 'file',
        createdAt: now,
        updatedAt: now,
        content: `public class Main {
    public static void main(String[] args) {
        String workspace = "CollabCode";
        System.out.printf("Workspace ready: %s%n", workspace);
    }
}
`,
      },
      {
        id: 'file-index-html',
        name: 'index.html',
        path: 'index.html',
        language: 'html',
        parentId: null,
        type: 'file',
        createdAt: now,
        updatedAt: now,
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CollabCode Starter</title>
</head>
<body>
  <main class="app">
    <h1>CollabCode Workspace</h1>
    <p>Edit this file to test live syntax highlighting and persistence.</p>
  </main>
</body>
</html>
`,
      },
      {
        id: 'file-package-json',
        name: 'workspace.json',
        path: 'workspace.json',
        language: 'json',
        parentId: null,
        type: 'file',
        createdAt: now,
        updatedAt: now,
        content: `{
  "name": "collab-workspace",
  "phase": 1,
  "persistence": "localStorage",
  "plannedStack": {
    "realtime": ["Socket.IO", "Yjs"],
    "backend": ["Node.js", "PostgreSQL", "Redis"],
    "execution": "Sandboxed runner service"
  }
}
`,
      },
    ],
  };
}
