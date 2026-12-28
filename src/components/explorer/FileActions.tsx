'use client';

import { FilePlus, FolderPlus, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface FileActionsProps {
  onNewFile: () => void;
  onNewFolder: () => void;
  onRestoreDefault: () => void;
}

export function FileActions({
  onNewFile,
  onNewFolder,
  onRestoreDefault,
}: FileActionsProps) {
  return (
    <div className="flex items-center gap-0.5">
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6"
        onClick={onNewFile}
        title="New File"
        aria-label="Create new file"
      >
        <FilePlus className="h-3.5 w-3.5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6"
        onClick={onNewFolder}
        title="New Folder"
        aria-label="Create new folder"
      >
        <FolderPlus className="h-3.5 w-3.5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6"
        onClick={onRestoreDefault}
        title="Restore Default Project"
        aria-label="Restore default project"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
