/**
 * Só Chrome e Edge no computador. O Chrome do Android também expõe a API, mas lá os arquivos
 * continuam indo para o download, como nos demais navegadores de celular.
 */
export function supportsFolderAccess(): boolean {
  return typeof window.showDirectoryPicker === 'function' && !/Android/i.test(window.navigator.userAgent)
}

function hasErrorName(error: unknown, name: string): boolean {
  return (error as { name?: unknown } | null)?.name === name
}

/**
 * Abre o seletor de pastas já pedindo permissão de escrita; `null` se o usuário desistir.
 * O `id` faz o navegador reabrir o seletor na última pasta escolhida para o mesmo fim.
 */
export async function pickFolder(id: string): Promise<FileSystemDirectoryHandle | null> {
  try {
    return (await window.showDirectoryPicker?.({ id, mode: 'readwrite' })) ?? null
  } catch (error) {
    if (hasErrorName(error, 'AbortError')) return null
    throw error
  }
}

/**
 * Precisa rodar logo depois do clique: o navegador recusa o pedido de permissão quando a
 * interação do usuário já ficou para trás (ex.: depois de carregar dados).
 */
export async function ensureWritePermission(folder: FileSystemDirectoryHandle): Promise<boolean> {
  const options = { mode: 'readwrite' } as const
  if ((await folder.queryPermission(options)) === 'granted') return true
  return (await folder.requestPermission(options)) === 'granted'
}

async function isNameTaken(folder: FileSystemDirectoryHandle, name: string): Promise<boolean> {
  try {
    await folder.getFileHandle(name)
    return true
  } catch (error) {
    if (hasErrorName(error, 'NotFoundError')) return false
    // Existe uma subpasta com esse nome: também não dá para usar.
    if (hasErrorName(error, 'TypeMismatchError')) return true
    throw error
  }
}

/** Primeiro nome livre na pasta: `conta.pdf`, `conta (2).pdf`, `conta (3).pdf`... */
async function availableName(folder: FileSystemDirectoryHandle, name: string): Promise<string> {
  const dot = name.lastIndexOf('.')
  const base = dot > 0 ? name.slice(0, dot) : name
  const extension = dot > 0 ? name.slice(dot) : ''

  let candidate = name
  for (let copy = 2; await isNameTaken(folder, candidate); copy += 1) {
    candidate = `${base} (${copy})${extension}`
  }
  return candidate
}

/** Grava o arquivo sem nunca sobrescrever outro e devolve o nome usado, que pode ter ganhado "(2)". */
export async function writeNewFile(folder: FileSystemDirectoryHandle, file: File): Promise<string> {
  const name = await availableName(folder, file.name)
  const handle = await folder.getFileHandle(name, { create: true })

  try {
    const writable = await handle.createWritable()
    try {
      await writable.write(file)
      await writable.close()
    } catch (error) {
      await writable.abort().catch(() => undefined)
      throw error
    }
  } catch (error) {
    // `create: true` já deixou um arquivo vazio na pasta; ele é nosso, então pode ser apagado.
    await folder.removeEntry(name).catch(() => undefined)
    throw error
  }
  return name
}
