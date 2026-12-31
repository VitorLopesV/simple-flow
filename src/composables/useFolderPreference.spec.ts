import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createFolderPreference, useExportFolder } from '@/composables/useFolderPreference'
import { ensureWritePermission, pickFolder, supportsFolderAccess } from '@/utils/folderAccess'
import { deleteFolder, readFolder, storeFolder } from '@/utils/folderStorage'

vi.mock('@/utils/folderAccess', () => ({
  ensureWritePermission: vi.fn(),
  pickFolder: vi.fn(),
  supportsFolderAccess: vi.fn(),
}))
vi.mock('@/utils/folderStorage', () => ({ deleteFolder: vi.fn(), readFolder: vi.fn(), storeFolder: vi.fn() }))

const folder = { name: 'Relatórios' } as FileSystemDirectoryHandle

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(supportsFolderAccess).mockReturnValue(true)
  vi.mocked(readFolder).mockResolvedValue(null)
})

describe('pasta escolhida', () => {
  it('a preferência é a mesma para todos os componentes', () => {
    expect(useExportFolder()).toBe(useExportFolder())
  })

  it('carrega o nome da pasta guardada', async () => {
    vi.mocked(readFolder).mockResolvedValue(folder)
    const preference = createFolderPreference('exports')

    await preference.load()

    expect(readFolder).toHaveBeenCalledWith('exports')
    expect(preference.folderName.value).toBe('Relatórios')
  })

  it('reflete a pasta removida em outra aba ou um erro de leitura', async () => {
    vi.mocked(readFolder).mockResolvedValueOnce(folder)
    const preference = createFolderPreference('exports')
    await preference.load()

    await preference.load()
    expect(preference.folderName.value).toBeNull()

    vi.mocked(readFolder).mockResolvedValueOnce(folder)
    await preference.load()
    vi.mocked(readFolder).mockRejectedValue(new Error('bloqueado'))
    await preference.load()
    expect(preference.folderName.value).toBeNull()
  })

  it('guarda a pasta escolhida', async () => {
    vi.mocked(pickFolder).mockResolvedValue(folder)
    const preference = createFolderPreference('exports')

    expect(await preference.choose()).toBe(true)
    expect(storeFolder).toHaveBeenCalledWith('exports', folder)
    expect(preference.folderName.value).toBe('Relatórios')
  })

  it('desistir do seletor mantém a escolha anterior', async () => {
    vi.mocked(pickFolder).mockResolvedValueOnce(folder).mockResolvedValueOnce(null)
    const preference = createFolderPreference('exports')
    await preference.choose()

    expect(await preference.choose()).toBe(false)
    expect(storeFolder).toHaveBeenCalledTimes(1)
    expect(preference.folderName.value).toBe('Relatórios')
  })

  it('se não der para guardar, lança e não mostra a pasta como definida', async () => {
    vi.mocked(pickFolder).mockResolvedValue(folder)
    vi.mocked(storeFolder).mockRejectedValue(new Error('cheio'))
    const preference = createFolderPreference('exports')

    await expect(preference.choose()).rejects.toThrow('cheio')
    expect(preference.folderName.value).toBeNull()
  })

  it('remove a escolha', async () => {
    vi.mocked(pickFolder).mockResolvedValue(folder)
    const preference = createFolderPreference('exports')
    await preference.choose()

    await preference.remove()

    expect(deleteFolder).toHaveBeenCalledWith('exports')
    expect(preference.folderName.value).toBeNull()
  })
})

describe('acesso na hora de exportar', () => {
  const requestAccess = () => createFolderPreference('exports').requestAccess()

  it('sem suporte, nem consulta o IndexedDB', async () => {
    vi.mocked(supportsFolderAccess).mockReturnValue(false)
    const preference = createFolderPreference('exports')

    await preference.load()

    expect(await preference.requestAccess()).toEqual({ status: 'none' })
    expect(readFolder).not.toHaveBeenCalled()
  })

  it('sem pasta configurada', async () => {
    expect(await requestAccess()).toEqual({ status: 'none' })
  })

  it('com permissão, entrega a pasta', async () => {
    vi.mocked(readFolder).mockResolvedValue(folder)
    vi.mocked(ensureWritePermission).mockResolvedValue(true)

    expect(await requestAccess()).toEqual({ status: 'granted', folder })
  })

  it('permissão negada ou erro ao pedir contam como falha, sem lançar', async () => {
    vi.mocked(readFolder).mockResolvedValue(folder)
    vi.mocked(ensureWritePermission).mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('SecurityError'))

    expect(await requestAccess()).toEqual({ status: 'failed' })
    expect(await requestAccess()).toEqual({ status: 'failed' })
  })
})
