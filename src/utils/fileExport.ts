import { writeNewFile } from './folderAccess'

/** Resultado do pedido de acesso à pasta configurada, feito antes de gerar o arquivo. */
export type FolderAccess =
  | { status: 'none' }
  | { status: 'granted'; folder: FileSystemDirectoryHandle }
  | { status: 'failed' }

export interface ExportResult {
  /** Nome final do arquivo: na pasta, um nome repetido ganha "(2)". */
  fileName: string
  /** Pasta em que o arquivo foi salvo; `null` quando ele foi baixado pelo navegador. */
  folderName: string | null
  /** Havia uma pasta configurada, mas não deu para usá-la. */
  folderFailed: boolean
}

/** Tempo para o navegador começar o download antes de a URL temporária ser liberada. */
const REVOKE_DELAY_MS = 40_000

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}

/** Salva na pasta configurada; sem pasta, ou se ela falhar, baixa o arquivo para ele nunca se perder. */
export async function saveExportedFile(file: File, access: FolderAccess): Promise<ExportResult> {
  if (access.status === 'granted') {
    try {
      const fileName = await writeNewFile(access.folder, file)
      return { fileName, folderName: access.folder.name, folderFailed: false }
    } catch {
      // Pasta apagada, disco cheio, permissão retirada...: segue para o download.
    }
  }

  downloadFile(file)
  return { fileName: file.name, folderName: null, folderFailed: access.status !== 'none' }
}
