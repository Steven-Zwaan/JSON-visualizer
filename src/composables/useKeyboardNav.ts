/**
 * Composable for keyboard navigation through Miller columns.
 */
import { ref, onMounted, onUnmounted } from 'vue'
import { useJsonStore } from '@/stores/jsonStore'
import { isObject, getAt } from '@/services/dataService'

export function useKeyboardNav() {
  const store = useJsonStore()

  const kbColIdx = ref(-1)
  const kbRowIdx = ref(-1)

  /** Sync keyboard cursor to the current selectedPath */
  function syncKbToSelectedPath(): void {
    const sp = store.state.selectedPath
    if (!sp.length) {
      kbColIdx.value = -1
      kbRowIdx.value = -1
      return
    }
    const lastKey = sp[sp.length - 1]
    const parentPath = sp.slice(0, -1)
    const parent = getAt(store.state.rootData, parentPath)
    if (!isObject(parent)) {
      kbColIdx.value = -1
      kbRowIdx.value = -1
      return
    }
    const keys: (string | number)[] = Array.isArray(parent)
      ? parent.map((_, i) => i)
      : Object.keys(parent as Record<string, unknown>)
    const rowIdx = keys.findIndex((k) => String(k) === String(lastKey))
    kbColIdx.value = sp.length - 1
    kbRowIdx.value = rowIdx >= 0 ? rowIdx : 0
  }

  /**
   * If keyboard focus hasn't been initialized, bootstrap it.
   * Returns true if focus was freshly initialized (caller should not process further).
   */
  function initializeKeyboardFocusIfNeeded(): boolean {
    if (kbColIdx.value >= 0) return false
    if (store.state.selectedPath.length) {
      syncKbToSelectedPath()
    } else {
      kbColIdx.value = 0
      kbRowIdx.value = 0
    }
    // Preview the focused item so detail panel updates
    const path = getPathForColRow(kbColIdx.value, kbRowIdx.value)
    if (path) store.setPreviewPath(path)
    return true
  }

  /** Get the row count for a given column index */
  function getColumnRowCount(colIdx: number): number {
    const levels = store.columnLevels.value
    if (colIdx < 0 || colIdx >= levels.length) return 0
    const level = levels[colIdx]
    return Array.isArray(level.data) ? level.data.length : Object.keys(level.data).length
  }

  /** Get the path for a given column/row, using store column levels */
  function getPathForColRow(colIdx: number, rowIdx: number): (string | number)[] | null {
    const levels = store.columnLevels.value
    if (colIdx < 0 || colIdx >= levels.length) return null
    const level = levels[colIdx]
    const keys: (string | number)[] = Array.isArray(level.data)
      ? level.data.map((_, i) => i)
      : Object.keys(level.data)
    const k = keys[rowIdx]
    if (k === undefined) return null
    return [...level.path, k]
  }

  // Keyboard event handler
  let handler: ((e: KeyboardEvent) => void) | null = null

  onMounted(() => {
    handler = (e: KeyboardEvent) => {
      // Skip when in input/overlays
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (document.querySelector('#spotlight-overlay.open')) return
      if (document.querySelector('#palette-overlay.open')) return
      if (!store.state.rootData) return

      const navKey = ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Enter'].includes(e.key)
      if (navKey && initializeKeyboardFocusIfNeeded()) {
        e.preventDefault()
        return
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        if (kbColIdx.value < 0) {
          kbColIdx.value = 0
          kbRowIdx.value = 0
        }
        const count = getColumnRowCount(kbColIdx.value)
        if (!count) return
        if (e.key === 'ArrowDown') kbRowIdx.value = Math.min(kbRowIdx.value + 1, count - 1)
        else kbRowIdx.value = Math.max(kbRowIdx.value - 1, 0)
        // Update preview so detail panel / breadcrumb respond
        const path = getPathForColRow(kbColIdx.value, kbRowIdx.value)
        if (path) store.setPreviewPath(path)
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault()
        if (kbColIdx.value < 0) {
          kbColIdx.value = 0
          kbRowIdx.value = 0
          return
        }
        // Commit current item
        const path = getPathForColRow(kbColIdx.value, kbRowIdx.value)
        if (path) {
          store.setSelectedPath(path)
          // Move to next column if it exists
          const levels = store.columnLevels.value
          if (levels.length > kbColIdx.value + 1) {
            kbColIdx.value++
            kbRowIdx.value = 0
            // Preview first item of the new column
            const nextPath = getPathForColRow(kbColIdx.value, 0)
            if (nextPath) store.setPreviewPath(nextPath)
          } else {
            store.clearPreview()
          }
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        if (kbColIdx.value <= 0) return
        kbColIdx.value--
        store.clearPreview()
        store.setSelectedPath(store.state.selectedPath.slice(0, kbColIdx.value + 1))
        // Preview the item we're now on
        const leftPath = getPathForColRow(kbColIdx.value, kbRowIdx.value)
        if (leftPath) store.setPreviewPath(leftPath)
      }
    }
    document.addEventListener('keydown', handler)
  })

  onUnmounted(() => {
    if (handler) document.removeEventListener('keydown', handler)
  })

  return {
    kbColIdx,
    kbRowIdx,
    syncKbToSelectedPath,
    getPathForColRow,
    initializeKeyboardFocusIfNeeded,
  }
}
