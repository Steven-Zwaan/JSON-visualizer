/**
 * Composable for file handling: load, save, dirty tracking
 */
import { useJsonStore } from '@/stores/jsonStore'
import { openFile, saveFile, type FileInfo } from '@/services/fileService'
import { isObject } from '@/services/dataService'
import type { RelatedEntry } from '@/types'

let parseToken = 0
let reindexTimer: ReturnType<typeof setTimeout> | null = null

export function useFileHandling() {
  const store = useJsonStore()

  /** Build the related-values index (nephews) from root data */
  function buildRelatedIndex(): void {
    const index = new Map<string, RelatedEntry[]>()
    function walk(val: unknown, path: (string | number)[], pathStr: string): void {
      if (val !== null && typeof val === 'object') {
        const keys: (string | number)[] = Array.isArray(val)
          ? val.map((_, i) => i)
          : Object.keys(val as Record<string, unknown>)
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i]
          const cp = pathStr.length ? pathStr + '.' + k : String(k)
          const cpArr = [...path, k]
          const sKey = String(k)
          if (!index.has(sKey)) index.set(sKey, [])
          index.get(sKey)!.push({ path: cp, value: (val as Record<string, unknown>)[k as string], pathArray: cpArr })
          walk((val as Record<string, unknown>)[k as string], cpArr, cp)
        }
      }
    }
    walk(store.state.rootData, [], '')
    store.state.relatedIndex = index
  }

  /** Mark the file as dirty and schedule reindex */
  function markDirty(): void {
    store.state.isDirty = true
    buildRelatedIndex()
    if (reindexTimer) clearTimeout(reindexTimer)
    reindexTimer = setTimeout(() => {
      if (store.state.rootData && store.state.searchBackend) {
        store.state.searchBackend.reindex(store.state.rootData).catch(() => {})
      }
    }, 120)
  }

  /** Load a file using the platform-native file picker */
  async function loadFileFromPicker(): Promise<void> {
    const fileInfo = await openFile()
    if (!fileInfo) return
    await processFile(fileInfo)
  }

  /** Load a file dropped on the dropzone (web-only path) */
  async function loadDroppedFile(file: File): Promise<void> {
    const contents = await file.text()
    await processFile({
      name: file.name,
      size: file.size,
      contents,
      path: null,
      handle: null,
    })
  }

  /** Process a file after it has been read */
  async function processFile(fileInfo: FileInfo): Promise<void> {
    const backend = store.state.searchBackend
    if (!backend) return

    const token = ++parseToken
    try {
      const result = await backend.parseAndIndex(fileInfo.contents)
      if (token !== parseToken) return // stale

      store.state.rootData = result.rootData
      store.state.selectedPath = []
      store.state.previewPath = null
      store.state.searchTerm = ''
      store.state.searchMatchesList = []
      store.state.searchMatchesSet = new Set()
      store.state.isDirty = false
      store.state.currentFileName = fileInfo.name
      store.state.cachedFileSize = (fileInfo.size / 1024).toFixed(1)
      store.state.filePath = fileInfo.path
      store.state.fileHandle = fileInfo.handle
      buildRelatedIndex()
    } catch (err) {
      alert('Invalid JSON: ' + (err instanceof Error ? err.message : String(err)))
    }
  }

  /** Save to file using the platform-native mechanism */
  async function saveToFile(): Promise<void> {
    if (!store.state.rootData) return
    const json = JSON.stringify(store.state.rootData, null, 2)
    const ok = await saveFile(json, store.state.filePath, store.state.fileHandle, store.state.currentFileName || 'data.json')
    if (ok) {
      store.state.isDirty = false
    }
  }

  /** Reset to landing state */
  function resetAll(): void {
    if (store.state.searchBackend) {
      // Don't destroy the backend, just let it keep its state
    }
    store.reset()
  }

  return {
    loadFileFromPicker,
    loadDroppedFile,
    saveToFile,
    markDirty,
    buildRelatedIndex,
    resetAll,
  }
}
