/*
 * Partes da File System Access API que o TypeScript 5.7 ainda não tipa, por existirem só no
 * Chrome e no Edge. `showDirectoryPicker` é opcional: use `supportsFolderAccess()` antes de chamar.
 */
interface FileSystemPermissionOptions {
  mode?: 'read' | 'readwrite'
}

interface FileSystemHandle {
  queryPermission(options?: FileSystemPermissionOptions): Promise<PermissionState>
  requestPermission(options?: FileSystemPermissionOptions): Promise<PermissionState>
}

interface Window {
  showDirectoryPicker?(options?: { id?: string; mode?: 'read' | 'readwrite' }): Promise<FileSystemDirectoryHandle>
}
