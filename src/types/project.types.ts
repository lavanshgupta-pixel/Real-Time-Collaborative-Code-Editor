import type { ProjectFile } from './file.types';

export interface Project {
  id: string;
  name: string;
  description: string;
  files: ProjectFile[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  name: string;
  description?: string;
  files?: ProjectFile[];
}

export interface ProjectMetadata {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
}
