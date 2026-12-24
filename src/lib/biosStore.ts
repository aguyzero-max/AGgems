import { useEffect, useState } from 'react';
import { canonicalBiosName, type BiosRegionId } from '../data/bios';
import { extensionOf } from '../data/consoles';

/**
 * Local BIOS library.
 *
 * Files live in IndexedDB on this device only. Nothing is uploaded. The active
 * entry per console is a tiny id map in localStorage, so the drop dialog and
 * the in-game quick switch always agree on which BIOS should be loaded.
 */
export interface BiosEntry {
  id: string;
  consoleId: string;
  region: BiosRegionId;
  /** Original file name, for display. */
  filename: string;
  size: number;
  blob: Blob;
  addedAt: number;
}

const DB_NAME = 'aggems-bios-v1';
const STORE_NAME = 'bios';
const ACTIVE_KEY = 'aggems.bios.v1';
const CHANGE_EVENT = 'aggems:bios-change';
const ALLOWED_EXTENSIONS = ['bin', 'rom', 'bio', 'img', 'dat'];
const MAX_BYTES = 16 * 1024 * 1024;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('This browser does not support local file storage.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local BIOS storage.'));
    request.onblocked = () => reject(new Error('Local BIOS storage is blocked by another tab.'));
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Local storage request failed.'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Local storage transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('Local storage transaction was aborted.'));
  });
}

export function validateBiosFile(file: File): string | null {
  const ext = extensionOf(file.name);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return 'Use a raw BIOS file (.bin, .rom, .bio, .img, or .dat).';
  }
  if (file.size === 0) return 'That file is empty.';
  if (file.size > MAX_BYTES) return 'That file is larger than 16 MB. Check that it is a BIOS file.';
  return null;
}

export async function listBiosEntries(): Promise<BiosEntry[]> {
  const db = await openDb();
  const tx = db.transaction(STORE_NAME, 'readonly');
  const all = await requestResult(tx.objectStore(STORE_NAME).getAll() as IDBRequest<BiosEntry[]>);
  return all.sort((a, b) => a.addedAt - b.addedAt);
}

export async function addBiosEntry(
  consoleId: string,
  region: BiosRegionId,
  file: File,
): Promise<BiosEntry> {
  const problem = validateBiosFile(file);
  if (problem) throw new Error(problem);
  const entry: BiosEntry = {
    id:
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `bios-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    consoleId,
    region,
    filename: file.name,
    size: file.size,
    blob: file.slice(0, file.size, file.type || 'application/octet-stream'),
    addedAt: Date.now(),
  };
  const db = await openDb();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).put(entry);
  await transactionDone(tx);

  const active = readActiveBios();
  if (!active[consoleId]) {
    active[consoleId] = entry.id;
    writeActiveBios(active);
  }
  emitBiosChange();
  return entry;
}

export async function removeBiosEntry(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  const entry = await requestResult(store.get(id) as IDBRequest<BiosEntry | undefined>);
  store.delete(id);
  await transactionDone(tx);
  if (!entry) return;

  const remaining = (await listBiosEntries()).filter((item) => item.consoleId === entry.consoleId);
  const active = readActiveBios();
  if (active[entry.consoleId] === id) {
    if (remaining[0]) active[entry.consoleId] = remaining[0].id;
    else delete active[entry.consoleId];
    writeActiveBios(active);
  }
  emitBiosChange();
}

export function readActiveBios(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(ACTIVE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, string> = {};
    for (const [consoleId, id] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof id === 'string' && id) clean[consoleId] = id;
    }
    return clean;
  } catch {
    return {};
  }
}

function writeActiveBios(active: Record<string, string>) {
  try {
    window.localStorage.setItem(ACTIVE_KEY, JSON.stringify(active));
  } catch {
    // The selection still applies for this visit.
  }
}

export function setActiveBios(consoleId: string, id: string | null) {
  const active = readActiveBios();
  if (id) active[consoleId] = id;
  else delete active[consoleId];
  writeActiveBios(active);
  emitBiosChange();
}

function emitBiosChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function activeEntryFor(
  entries: BiosEntry[],
  active: Record<string, string>,
  consoleId: string,
): BiosEntry | null {
  const id = active[consoleId];
  if (!id) return null;
  return entries.find((entry) => entry.id === id && entry.consoleId === consoleId) ?? null;
}

/** Build the File handed to EmulatorJS with the exact name its core expects. */
export function biosFileForEntry(entry: BiosEntry): File {
  const name = canonicalBiosName(entry.consoleId, entry.region, entry.filename);
  return new File([entry.blob], name, {
    type: 'application/octet-stream',
    lastModified: entry.addedAt,
  });
}

export interface BiosLibrary {
  entries: BiosEntry[];
  active: Record<string, string>;
  loading: boolean;
  error: string | null;
}

/** Subscribe to the local BIOS library (IndexedDB + active ids). */
export function useBiosLibrary(): BiosLibrary {
  const [entries, setEntries] = useState<BiosEntry[]>([]);
  const [active, setActive] = useState<Record<string, string>>(readActiveBios);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const list = await listBiosEntries();
        if (!alive) return;
        setEntries(list);
        setActive(readActiveBios());
        setError(null);
      } catch (cause) {
        if (!alive) return;
        setError(cause instanceof Error ? cause.message : 'Could not read local BIOS storage.');
      } finally {
        if (alive) setLoading(false);
      }
    };
    void load();
    const onChange = () => {
      setActive(readActiveBios());
      void load();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === ACTIVE_KEY) setActive(readActiveBios());
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      alive = false;
      window.removeEventListener(CHANGE_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return { entries, active, loading, error };
}
