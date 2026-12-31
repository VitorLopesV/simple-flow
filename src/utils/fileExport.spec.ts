import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { downloadFile, saveExportedFile } from '@/utils/fileExport'
import { writeNewFile } from '@/utils/folderAccess'

vi.mock('@/utils/folderAccess', () => ({ writeNewFile: vi.fn() }))

const writeMock = vi.mocked(writeNewFile)
const file = new File(['pdf'], 'relatorio.pdf', { type: 'application/pdf' })
const folder = { name: 'Relatórios' } as FileSystemDirectoryHandle

/** Nome de cada arquivo baixado, na ordem. */
let downloads: string[]

beforeEach(() => {
  vi.useFakeTimers()
  downloads = []
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:relatorio')
  vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined)
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push(this.download)
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  writeMock.mockReset()
})

describe('download', () => {
  it('baixa com o nome do arquivo e só depois libera a URL temporária', () => {
    downloadFile(file)

    expect(downloads).toEqual(['relatorio.pdf'])
    expect(document.querySelector('a')).toBeNull()
    expect(URL.revokeObjectURL).not.toHaveBeenCalled()

    vi.runAllTimers()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:relatorio')
  })
})

describe('destino do arquivo exportado', () => {
  it('com acesso à pasta, grava nela e não baixa', async () => {
    writeMock.mockResolvedValue('relatorio (2).pdf')

    const result = await saveExportedFile(file, { status: 'granted', folder })

    expect(writeMock).toHaveBeenCalledWith(folder, file)
    expect(result).toEqual({ fileName: 'relatorio (2).pdf', folderName: 'Relatórios', folderFailed: false })
    expect(downloads).toEqual([])
  })

  it('sem pasta configurada, baixa como sempre', async () => {
    const result = await saveExportedFile(file, { status: 'none' })

    expect(result).toEqual({ fileName: 'relatorio.pdf', folderName: null, folderFailed: false })
    expect(downloads).toEqual(['relatorio.pdf'])
  })

  it('permissão negada: baixa e avisa que a pasta falhou', async () => {
    const result = await saveExportedFile(file, { status: 'failed' })

    expect(result).toEqual({ fileName: 'relatorio.pdf', folderName: null, folderFailed: true })
    expect(downloads).toEqual(['relatorio.pdf'])
  })

  it('erro ao gravar (pasta apagada, disco cheio): baixa e avisa que a pasta falhou', async () => {
    writeMock.mockRejectedValue(new DOMException('sumiu', 'NotFoundError'))

    const result = await saveExportedFile(file, { status: 'granted', folder })

    expect(result).toEqual({ fileName: 'relatorio.pdf', folderName: null, folderFailed: true })
    expect(downloads).toEqual(['relatorio.pdf'])
  })
})
