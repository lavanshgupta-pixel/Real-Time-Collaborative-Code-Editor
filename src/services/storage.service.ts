/**
 * Storage abstraction layer.
 * Keeps all direct browser storage access isolated so components and stores
 * remain decoupled from the underlying persistence mechanism.
 */

export interface StorageAdapter {
  getItem<T>(key: string): T | null;
  setItem<T>(key: string, value: T): boolean;
  removeItem(key: string): boolean;
}

class LocalStorageAdapter implements StorageAdapter {
  private get isAvailable(): boolean {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  }

  getItem<T>(key: string): T | null {
    if (!this.isAvailable) {
      return null;
    }

    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) {
        return null;
      }
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  setItem<T>(key: string, value: T): boolean {
    if (!this.isAvailable) {
      return false;
    }

    try {
      const serialized = JSON.stringify(value);
      window.localStorage.setItem(key, serialized);
      return true;
    } catch {
      return false;
    }
  }

  removeItem(key: string): boolean {
    if (!this.isAvailable) {
      return false;
    }

    try {
      window.localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }
}

export const storageService: StorageAdapter = new LocalStorageAdapter();
