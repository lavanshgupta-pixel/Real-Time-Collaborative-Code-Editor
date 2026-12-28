export type SupportedLanguage =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'cpp'
  | 'java'
  | 'html'
  | 'css'
  | 'json';

export type FileNodeType = 'file' | 'folder';

export interface ProjectFile {
  id: string;
  name: string;
  path: string;
  language: SupportedLanguage;
  content: string;
  parentId: string | null;
  type: FileNodeType;
  createdAt: string;
  updatedAt: string;
}

export interface FileTreeNode {
  file: ProjectFile;
  children: FileTreeNode[];
  depth: number;
}

export interface CreateFileInput {
  name: string;
  parentId: string | null;
  type: FileNodeType;
  language?: SupportedLanguage;
  content?: string;
}

export interface FileOperationResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}
