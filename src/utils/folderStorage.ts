/*
 * O acesso a uma pasta (`FileSystemDirectoryHandle`) não vira texto, então não cabe no
 * `localStorage`: só o IndexedDB guarda o objeto e o devolve depois de recarregar a página.
 */
const DATABASE_NAME = 'simpleflow'
const DATABASE_VERSION = 1
const STORE_NAME = 'folders'

/** Cada pasta configurável tem a sua chave. */
export type FolderKey = 'exports'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/** Espera a transação terminar, e não só o pedido: antes disso a gravação ainda pode falhar. */
async function runTransaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode)
      const request = operation(transaction.objectStore(STORE_NAME))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export async function readFolder(key: FolderKey): Promise<FileSystemDirectoryHandle | null> {
  const folder = await runTransaction<FileSystemDirectoryHandle | undefined>('readonly', (store) => store.get(key))
  return folder ?? null
}

export async function storeFolder(key: FolderKey, folder: FileSystemDirectoryHandle): Promise<void> {
  await runTransaction('readwrite', (store) => store.put(folder, key))
}

export async function deleteFolder(key: FolderKey): Promise<void> {
  await runTransaction('readwrite', (store) => store.delete(key))
}
