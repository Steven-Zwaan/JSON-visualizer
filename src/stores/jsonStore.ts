/**
 * Singleton reactive store for JSON Visualizer state.
 * Uses Vue 3 reactive() — no external dependency (Pinia not needed).
 */
import { reactive, computed, type ComputedRef } from 'vue'
import type { RelatedEntry, ColumnLevel, SearchBackend } from '@/types'
import { isObject, getAt } from '@/services/dataService'

interface StoreState {
  rootData: unknown
  selectedPath: (string | number)[]
  previewPath: (string | number)[] | null
  filePath: string | null
  fileHandle: FileSystemFileHandle | null
  isDirty: boolean
  currentFileName: string
  cachedFileSize: string
  searchTerm: string
  searchMatchesSet: Set<string>
  searchMatchesList: string[]
  relatedIndex: Map<string, RelatedEntry[]>
  searchBackend: SearchBackend | null
}

const state = reactive<StoreState>({
  rootData: null,
  selectedPath: [],
  previewPath: null,
  filePath: null,
  fileHandle: null,
  isDirty: false,
  currentFileName: '',
  cachedFileSize: '',
  searchTerm: '',
  searchMatchesSet: new Set(),
  searchMatchesList: [],
  relatedIndex: new Map(),
  searchBackend: null,
})

/** The effective active path: previewPath if set, otherwise selectedPath */
const activePath: ComputedRef<(string | number)[]> = computed(() => {
  return state.previewPath ?? state.selectedPath
})

/** The value at the active path */
const activeValue = computed(() => {
  if (!activePath.value.length) return state.rootData
  return getAt(state.rootData, activePath.value)
})

/** Column levels derived from selectedPath for rendering */
const columnLevels: ComputedRef<ColumnLevel[]> = computed(() => {
  if (!state.rootData) return []
  const levels: ColumnLevel[] = [{ data: state.rootData as Record<string, unknown>, path: [], label: 'root' }]
  state.selectedPath.forEach((_, i) => {
    const path = state.selectedPath.slice(0, i + 1)
    const data = getAt(state.rootData, path)
    if (isObject(data)) {
      levels.push({ data: data as Record<string, unknown> | unknown[], path, label: String(state.selectedPath[i]) })
    }
  })
  return levels
})

/** Whether a file is loaded */
const hasFile = computed(() => state.rootData !== null)

export function useJsonStore() {
  function setSelectedPath(path: (string | number)[]) {
    state.selectedPath = path
    state.previewPath = null
  }

  function setPreviewPath(path: (string | number)[] | null) {
    state.previewPath = path
  }

  function clearPreview() {
    state.previewPath = null
  }

  function reset() {
    state.rootData = null
    state.selectedPath = []
    state.previewPath = null
    state.filePath = null
    state.fileHandle = null
    state.isDirty = false
    state.currentFileName = ''
    state.cachedFileSize = ''
    state.searchTerm = ''
    state.searchMatchesSet = new Set()
    state.searchMatchesList = []
    state.relatedIndex = new Map()
  }

  function setSearchBackend(backend: SearchBackend) {
    state.searchBackend = backend
  }

  return {
    state,
    activePath,
    activeValue,
    columnLevels,
    hasFile,
    setSelectedPath,
    setPreviewPath,
    clearPreview,
    reset,
    setSearchBackend,
  }
}
