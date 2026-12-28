'use client';

import {
  Braces,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  Hash,
} from 'lucide-react';
import { getLanguageById } from '@/lib/language-config';
import type { FileNodeType, SupportedLanguage } from '@/types/file.types';

interface FileIconProps {
  type: FileNodeType;
  language?: SupportedLanguage;
  expanded?: boolean;
  className?: string;
}

export function FileIcon({
  type,
  language = 'typescript',
  expanded = false,
  className = 'h-4 w-4 shrink-0',
}: FileIconProps) {
  if (type === 'folder') {
    return expanded ? (
      <FolderOpen className={className} style={{ color: '#60a5fa' }} />
    ) : (
      <Folder className={className} style={{ color: '#64748b' }} />
    );
  }

  const color = getLanguageById(language).color;

  switch (language) {
    case 'json':
      return <FileJson className={className} style={{ color }} />;
    case 'css':
      return <Hash className={className} style={{ color }} />;
    case 'html':
      return <FileCode2 className={className} style={{ color }} />;
    case 'javascript':
    case 'typescript':
    case 'python':
    case 'cpp':
    case 'java':
      return <Braces className={className} style={{ color }} />;
    default:
      return <FileText className={className} style={{ color }} />;
  }
}
