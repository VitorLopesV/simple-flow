import { afterEach, describe, expect, it, vi } from 'vitest'

import { ensureWritePermission, pickFolder, supportsFolderAccess, writeNewFile } from '@/utils/folderAccess'

const domError = (name: string) => new DOMException(name, name)

interface FolderScenario {
  files?: string[]
  subfolders?: string[]
  /** Pasta apagada do disco: tudo falha com NotFoundError, inclusive criar. */
  deleted?: boolean
  failWrite?: boolean
}

/** Pasta em memória com o mesmo comportamento de erro do navegador. */
function createFolder({ files = [], subfolders = [], deleted = false, failWrite = false }: FolderScenario = {}) {
  const contents = new Map<string, unknown>(files.map((name) => [name, 'original']))
  const abort = vi.fn(async () => undefined)
  const folder = {
    name: 'Relatórios',
    getFileHandle: vi.fn(async (name: string, options?: { create?: boolean }) => {
      if (subfolders.includes(name)) throw domError('TypeMismatchError')
      if (deleted || (!contents.has(name) && !options?.create)) throw domError('NotFoundError')
      if (!contents.has(name)) contents.set(name, '')
      return {
        createWritable: async () => ({
          write: async (data: unknown) => {
            if (failWrite) throw domError('QuotaExceededError')
            contents.set(name, data)
          },
          close: async () => undefined,
          abort,
        }),
      }
    }),
    removeEntry: vi.fn(async (name: string) => void contents.delete(name)),
  }
  return { folder: folder as unknown as FileSystemDirectoryHandle, contents, abort }
}

const report = new File(['pdf'], 'relatorio.pdf', { type: 'application/pdf' })

function stubPicker(picker: unknown) {
  vi.stubGlobal('showDirectoryPicker', picker)
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('suporte do navegador', () => {
  it('só com o seletor de pastas disponível', () => {
    expect(supportsFolderAccess()).toBe(false)

    stubPicker(vi.fn())
    expect(supportsFolderAccess()).toBe(true)
  })

  it('no Android fica de fora, mesmo com a API presente', () => {
    stubPicker(vi.fn())
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15) Chrome/140')

    expect(supportsFolderAccess()).toBe(false)
  })
})

describe('escolha da pasta', () => {
  it('pede acesso de escrita e devolve a pasta', async () => {
    const { folder } = createFolder()
    const picker = vi.fn().mockResolvedValue(folder)
    stubPicker(picker)

    expect(await pickFolder('simpleflow-exports')).toBe(folder)
    expect(picker).toHaveBeenCalledWith({ id: 'simpleflow-exports', mode: 'readwrite' })
  })

  it('desistir devolve null; outros erros são repassados', async () => {
    stubPicker(vi.fn().mockRejectedValue(domError('AbortError')))
    expect(await pickFolder('x')).toBeNull()

    stubPicker(vi.fn().mockRejectedValue(domError('SecurityError')))
    await expect(pickFolder('x')).rejects.toThrow('SecurityError')
  })
})

describe('permissão de escrita', () => {
  const withPermission = (current: PermissionState, answer: PermissionState) => {
    const requestPermission = vi.fn().mockResolvedValue(answer)
    const folder = { queryPermission: vi.fn().mockResolvedValue(current), requestPermission }
    return { folder: folder as unknown as FileSystemDirectoryHandle, requestPermission }
  }

  it('já concedida, não pergunta de novo', async () => {
    const { folder, requestPermission } = withPermission('granted', 'denied')

    expect(await ensureWritePermission(folder)).toBe(true)
    expect(requestPermission).not.toHaveBeenCalled()
  })

  it.each([
    ['granted', true],
    ['denied', false],
  ] as const)('pendente, pergunta e respeita a resposta %s', async (answer, expected) => {
    const { folder, requestPermission } = withPermission('prompt', answer)

    expect(await ensureWritePermission(folder)).toBe(expected)
    expect(requestPermission).toHaveBeenCalledWith({ mode: 'readwrite' })
  })
})

describe('gravação na pasta', () => {
  it('grava com o nome original quando ele está livre', async () => {
    const { folder, contents } = createFolder()

    expect(await writeNewFile(folder, report)).toBe('relatorio.pdf')
    expect(contents.get('relatorio.pdf')).toBe(report)
  })

  it('nome repetido ganha "(2)", "(3)"... sem tocar nos existentes', async () => {
    const { folder, contents } = createFolder({ files: ['relatorio.pdf', 'relatorio (2).pdf'] })

    expect(await writeNewFile(folder, report)).toBe('relatorio (3).pdf')
    expect(contents.get('relatorio.pdf')).toBe('original')
    expect(contents.get('relatorio (2).pdf')).toBe('original')
    expect(contents.get('relatorio (3).pdf')).toBe(report)
  })

  it('subpasta com o mesmo nome também conta como nome ocupado', async () => {
    const { folder } = createFolder({ subfolders: ['relatorio.pdf'] })

    expect(await writeNewFile(folder, report)).toBe('relatorio (2).pdf')
  })

  it('nome sem extensão recebe o número no fim', async () => {
    const { folder } = createFolder({ files: ['relatorio'] })

    expect(await writeNewFile(folder, new File(['x'], 'relatorio'))).toBe('relatorio (2)')
  })

  it('pasta apagada rejeita', async () => {
    const { folder } = createFolder({ deleted: true })

    await expect(writeNewFile(folder, report)).rejects.toThrow('NotFoundError')
  })

  it('erro ao gravar rejeita e não deixa arquivo vazio para trás', async () => {
    const { folder, contents, abort } = createFolder({ files: ['relatorio.pdf'], failWrite: true })

    await expect(writeNewFile(folder, report)).rejects.toThrow('QuotaExceededError')
    expect(abort).toHaveBeenCalled()
    expect([...contents]).toEqual([['relatorio.pdf', 'original']])
  })

  it('erro inesperado ao procurar um nome livre rejeita sem apagar nada', async () => {
    const { folder } = createFolder()
    vi.mocked(folder.getFileHandle).mockRejectedValue(domError('NotAllowedError'))

    await expect(writeNewFile(folder, report)).rejects.toThrow('NotAllowedError')
    expect(folder.removeEntry).not.toHaveBeenCalled()
  })
})
