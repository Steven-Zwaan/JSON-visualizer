/**
 * Platform-aware file I/O service.
 * On Tauri: uses native file dialog + Rust file read/write.
 * On Web: uses File System Access API or <input type="file"> fallback.
 */
import { detectPlatform } from './platformService'

export interface FileInfo {
  name: string
  size: number
  contents: string
  /** Tauri: the file system path. Web: null. */
  path: string | null
  /** Web: the file handle for save-in-place. Tauri: null. */
  handle: FileSystemFileHandle | null
}

/**
 * Open a JSON file using the platform-native file picker.
 * Returns null if the user cancelled.
 */
export async function openFile(): Promise<FileInfo | null> {
  const platform = detectPlatform()

  if (platform === 'tauri') {
    return openFileTauri()
  } else {
    return openFileWeb()
  }
}

/**
 * Save JSON content back to a file.
 * If originalPath/handle is provided, saves in place; otherwise opens a Save dialog.
 */
export async function saveFile(
  contents: string,
  originalPath: string | null,
  originalHandle: FileSystemFileHandle | null,
  fileName: string
): Promise<boolean> {
  const platform = detectPlatform()

  if (platform === 'tauri') {
    return saveFileTauri(contents, originalPath, fileName)
  } else {
    return saveFileWeb(contents, originalHandle, fileName)
  }
}

// ─── Tauri implementation ────────────────────────────────────────────────────

async function openFileTauri(): Promise<FileInfo | null> {
  const { open } = await import('@tauri-apps/plugin-dialog')
  const { invoke } = await import('@tauri-apps/api/core')

  const selected = await open({
    filters: [{ name: 'JSON', extensions: ['json'] }],
    multiple: false,
  })
  if (!selected) return null

  const filePath = typeof selected === 'string' ? selected : selected
  const result = await invoke<{ name: string; size: number; contents: string }>('read_file_contents', {
    path: filePath,
  })

  return {
    name: result.name,
    size: result.size,
    contents: result.contents,
    path: filePath as string,
    handle: null,
  }
}

async function saveFileTauri(contents: string, originalPath: string | null, fileName: string): Promise<boolean> {
  const { invoke } = await import('@tauri-apps/api/core')

  let savePath = originalPath
  if (!savePath) {
    const { save } = await import('@tauri-apps/plugin-dialog')
    const selected = await save({
      filters: [{ name: 'JSON', extensions: ['json'] }],
      defaultPath: fileName,
    })
    if (!selected) return false
    savePath = selected
  }

  await invoke('write_file_contents', { path: savePath, contents })
  return true
}

// ─── Web implementation ──────────────────────────────────────────────────────

async function openFileWeb(): Promise<FileInfo | null> {
  // Try File System Access API first
  if ('showOpenFilePicker' in window) {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
      })
      const file = await handle.getFile()
      const contents = await file.text()
      return {
        name: file.name,
        size: file.size,
        contents,
        path: null,
        handle,
      }
    } catch {
      return null // User cancelled
    }
  }

  // Fallback: <input type="file">
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) {
        resolve(null)
        return
      }
      const contents = await file.text()
      resolve({
        name: file.name,
        size: file.size,
        contents,
        path: null,
        handle: null,
      })
    }
    input.click()
  })
}

async function saveFileWeb(
  contents: string,
  originalHandle: FileSystemFileHandle | null,
  fileName: string
): Promise<boolean> {
  // Try save in place via handle
  if (originalHandle) {
    try {
      const writable = await originalHandle.createWritable()
      await writable.write(contents)
      await writable.close()
      return true
    } catch {
      // Fall through to download
    }
  }

  // Fallback: download
  const blob = new Blob([contents], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName || 'data.json'
  a.click()
  URL.revokeObjectURL(url)
  return true
}
