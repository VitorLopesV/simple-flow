import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { deleteFolder, readFolder, storeFolder } from '@/utils/folderStorage'

/** O happy-dom não tem IndexedDB: este é o mínimo dele que o módulo usa. */
function createIndexedDbFake() {
  const stores = new Map<string, Map<string, unknown>>()
  const state = { failOpen: false, failTransaction: false, closed: 0 }

  function transaction(name: string) {
    const data = stores.get(name)!
    const current: Record<string, unknown> = { error: null }
    const request = (result: unknown) => {
      setTimeout(() => {
        if (state.failTransaction) {
          current.error = new Error('QuotaExceededError')
          ;(current.onabort as () => void)()
        } else (current.oncomplete as () => void)()
      })
      return { result }
    }
    current.objectStore = () => ({
      get: (key: string) => request(data.get(key)),
      put: (value: unknown, key: string) => {
        if (!state.failTransaction) data.set(key, value)
        return request(key)
      },
      delete: (key: string) => {
        data.delete(key)
        return request(undefined)
      },
    })
    return current
  }

  const database = {
    createObjectStore: (name: string) => stores.set(name, new Map()),
    transaction,
    close: () => (state.closed += 1),
  }

  const open = vi.fn(() => {
    const request: Record<string, unknown> = { result: database, error: new Error('bloqueado') }
    setTimeout(() => {
      if (state.failOpen) return (request.onerror as () => void)()
      if (!stores.size) (request.onupgradeneeded as () => void)()
      ;(request.onsuccess as () => void)()
    })
    return request
  })
  return { indexedDB: { open }, state }
}

const folder = { name: 'Relatórios' } as FileSystemDirectoryHandle

let fake: ReturnType<typeof createIndexedDbFake>

beforeEach(() => {
  fake = createIndexedDbFake()
  vi.stubGlobal('indexedDB', fake.indexedDB)
})

afterEach(() => vi.unstubAllGlobals())

describe('pasta guardada no IndexedDB', () => {
  it('sem nada guardado, devolve null', async () => {
    expect(await readFolder('exports')).toBeNull()
  })

  it('devolve a mesma pasta em outra conexão, como depois de recarregar a página', async () => {
    await storeFolder('exports', folder)

    expect(await readFolder('exports')).toBe(folder)
    expect(fake.indexedDB.open).toHaveBeenCalledTimes(2)
  })

  it('esquece a pasta removida', async () => {
    await storeFolder('exports', folder)
    await deleteFolder('exports')

    expect(await readFolder('exports')).toBeNull()
  })

  it('rejeita quando o banco não abre', async () => {
    fake.state.failOpen = true

    await expect(readFolder('exports')).rejects.toThrow('bloqueado')
  })

  it('rejeita quando a gravação falha, e fecha a conexão mesmo assim', async () => {
    fake.state.failTransaction = true

    await expect(storeFolder('exports', folder)).rejects.toThrow('QuotaExceededError')
    expect(fake.state.closed).toBe(1)
  })
})
