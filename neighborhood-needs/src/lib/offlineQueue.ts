export interface QueuedNeedDraft {
  id: string
  createdAt: string
  payload: Record<string, unknown>
  status: 'queued' | 'failed'
  error?: string
}

const DB_NAME = 'neighborhood-needs'
const STORE = 'offline-needs'
const VERSION = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function withStore<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const store = tx.objectStore(STORE)
    const req = fn(store)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    tx.oncomplete = () => db.close()
  })
}

export async function queueNeed(payload: Record<string, unknown>) {
  const item: QueuedNeedDraft = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), payload, status: 'queued' }
  await withStore('readwrite', (s) => s.put(item))
  return item
}

export async function listQueuedNeeds(): Promise<QueuedNeedDraft[]> {
  const items = await withStore<QueuedNeedDraft[]>('readonly', (s) => s.getAll())
  return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function removeQueuedNeed(id: string) {
  await withStore('readwrite', (s) => s.delete(id))
}

export async function markQueuedNeedFailed(id: string, error: string) {
  const db = await openDb()
  const item = await new Promise<QueuedNeedDraft | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(id)
    req.onsuccess = () => resolve(req.result as QueuedNeedDraft | undefined)
    req.onerror = () => reject(req.error)
  })
  if (!item) return
  item.status = 'failed'
  item.error = error
  await withStore('readwrite', (s) => s.put(item))
}
