const DB_NAME = 'ghbuilder_downloads_db';
const STORE_NAME = 'handles';
const HANDLE_KEY = 'preferred_download_dir';

interface FileSystemPermissionDescriptor {
  mode?: 'read' | 'readwrite';
}

interface DirectoryHandleWithPermissions extends FileSystemDirectoryHandle {
  queryPermission?: (descriptor?: FileSystemPermissionDescriptor) => Promise<PermissionState>;
  requestPermission?: (descriptor?: FileSystemPermissionDescriptor) => Promise<PermissionState>;
}

interface WindowWithDirectoryPicker extends Window {
  showDirectoryPicker?: (options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
  }) => Promise<DirectoryHandleWithPermissions>;
}

function openHandlesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getSavedDirectoryHandle(): Promise<DirectoryHandleWithPermissions | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return null;
  try {
    const db = await openHandlesDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as DirectoryHandleWithPermissions) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function saveDirectoryHandle(handle: DirectoryHandleWithPermissions): Promise<void> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return;
  try {
    const db = await openHandlesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(handle, HANDLE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore IndexedDB storage failures
  }
}

async function ensureWritePermission(handle: DirectoryHandleWithPermissions): Promise<boolean> {
  if (typeof handle.queryPermission === 'function') {
    const current = await handle.queryPermission({ mode: 'readwrite' });
    if (current === 'granted') return true;
  }
  if (typeof handle.requestPermission === 'function') {
    const requested = await handle.requestPermission({ mode: 'readwrite' });
    return requested === 'granted';
  }
  return true;
}

export function isAllowedDownloadUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.protocol === 'blob:' || parsed.protocol === 'data:') return true;
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'ghbuilder.web.app' ||
      host === 'github.com' ||
      host === 'api.github.com' ||
      host === 'codeload.github.com' ||
      host === 'raw.githubusercontent.com' ||
      host === 'objects.githubusercontent.com' ||
      host === 'release-assets.githubusercontent.com'
    );
  } catch {
    return false;
  }
}

function sanitizeFileName(rawName: string): string {
  const cleaned = rawName.replace(/[\\/:*?"<>|]/g, '_').trim();
  return cleaned.length > 0 ? cleaned : 'ghbuilder_download';
}

function inferFilename(url: string, explicitName?: string): string {
  if (explicitName && explicitName.trim().length > 0) {
    return sanitizeFileName(explicitName);
  }
  try {
    const parsed = new URL(url, window.location.origin);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last) return sanitizeFileName(decodeURIComponent(last));
  } catch {
    // Fallback below
  }
  return 'ghbuilder_file';
}

export interface DownloadResult {
  filename: string;
  folderName: string | null;
  usedSavedFolder: boolean;
}

export async function downloadWithPersistentFolder(
  url: string,
  explicitFilename?: string
): Promise<DownloadResult> {
  const filename = inferFilename(url, explicitFilename);
  const pickerApi = (window as WindowWithDirectoryPicker).showDirectoryPicker;

  // Fetch file blob (supports GitHub Classic API, APK, AAB, and media URLs)
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed (${response.status})`);
  }
  const blob = await response.blob();

  if (typeof pickerApi === 'function') {
    let dirHandle = await getSavedDirectoryHandle();
    let usedSavedFolder = true;

    if (dirHandle) {
      const permitted = await ensureWritePermission(dirHandle);
      if (!permitted) {
        dirHandle = null;
      }
    }

    // First-time download (or if previous folder permission expired): prompt folder picker
    if (!dirHandle) {
      usedSavedFolder = false;
      dirHandle = await pickerApi({
        id: 'ghbuilder-downloads',
        mode: 'readwrite',
      });
      await saveDirectoryHandle(dirHandle);
    }

    const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();

    return {
      filename,
      folderName: dirHandle.name,
      usedSavedFolder,
    };
  }

  // Fallback for browsers without File System Access API
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);

  return {
    filename,
    folderName: null,
    usedSavedFolder: false,
  };
}
