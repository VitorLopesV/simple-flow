import { readonly, ref } from 'vue'

import type { FolderAccess } from '@/utils/fileExport'
import { ensureWritePermission, pickFolder, supportsFolderAccess } from '@/utils/folderAccess'
import { deleteFolder, readFolder, storeFolder, type FolderKey } from '@/utils/folderStorage'

/**
 * Pasta do computador escolhida pelo usuário para um fim. Vale por aparelho, como toda
 * preferência de UI, e por isso fica fora do Pinia.
 */
export function createFolderPreference(key: FolderKey) {
  /** O navegador informa só o nome da pasta, nunca o caminho completo. */
  const folderName = ref<string | null>(null)

  /** Relê a escolha salva: outra aba pode ter trocado ou removido a pasta. */
  async function load(): Promise<void> {
    if (!supportsFolderAccess()) return
    try {
      folderName.value = (await readFolder(key))?.name ?? null
    } catch {
      folderName.value = null
    }
  }

  /** Abre o seletor e guarda a escolha. `false` se o usuário desistir; lança se não der para guardar. */
  async function choose(): Promise<boolean> {
    const folder = await pickFolder(`simpleflow-${key}`)
    if (!folder) return false
    await storeFolder(key, folder)
    folderName.value = folder.name
    return true
  }

  /** Esquece a pasta; nenhum arquivo dela é apagado. */
  async function remove(): Promise<void> {
    await deleteFolder(key)
    folderName.value = null
  }

  /** Chame logo no clique, antes de carregar dados ou gerar o arquivo (ver `ensureWritePermission`). */
  async function requestAccess(): Promise<FolderAccess> {
    if (!supportsFolderAccess()) return { status: 'none' }
    try {
      const folder = await readFolder(key)
      if (!folder) return { status: 'none' }
      return (await ensureWritePermission(folder)) ? { status: 'granted', folder } : { status: 'failed' }
    } catch {
      return { status: 'failed' }
    }
  }

  return { folderName: readonly(folderName), load, choose, remove, requestAccess }
}

// Estado singleton: a preferência é global, não por componente.
const exportFolder = createFolderPreference('exports')

/** Pasta dos arquivos exportados (relatório em PDF). */
export function useExportFolder() {
  return exportFolder
}
