/**
 * Palette fuzzy search composable.
 */
import { ref, onMounted, onUnmounted } from 'vue'
import { useJsonStore } from '@/stores/jsonStore'
import type { PaletteResult } from '@/types'

export function usePalette() {
  const store = useJsonStore()

  const isOpen = ref(false)
  const results = ref<PaletteResult[]>([])
  const activeIdx = ref(0)
  const query = ref('')
  const queryLower = ref('')

  let debounceTimer: ReturnType<typeof setTimeout> | null = null
  let reqToken = 0

  function open(): void {
    if (!store.state.rootData) return
    isOpen.value = true
    query.value = ''
    queryLower.value = ''
    results.value = []
    activeIdx.value = 0
  }

  function close(): void {
    isOpen.value = false
    reqToken++ // invalidate pending
  }

  async function onQueryChange(newQuery: string): Promise<void> {
    query.value = newQuery
    if (debounceTimer) clearTimeout(debounceTimer)

    const q = newQuery.trim()
    if (!q) {
      reqToken++
      queryLower.value = ''
      results.value = []
      return
    }

    queryLower.value = q.toLowerCase()
    const currentToken = ++reqToken

    debounceTimer = setTimeout(async () => {
      if (!store.state.searchBackend) return
      try {
        const r = await store.state.searchBackend.paletteSearch(q)
        if (currentToken !== reqToken) return // stale
        results.value = r
        activeIdx.value = 0
      } catch {
        if (currentToken !== reqToken) return
        results.value = []
      }
    }, 40)
  }

  function moveUp(): void {
    if (activeIdx.value > 0) activeIdx.value--
  }

  function moveDown(): void {
    if (activeIdx.value < results.value.length - 1) activeIdx.value++
  }

  /** Navigate to the currently selected result. Returns the path to navigate to. */
  function selectResult(): (string | number)[] | null {
    const r = results.value[activeIdx.value]
    if (!r) return null
    close()
    // Rebuild with proper key types by walking
    const proper: (string | number)[] = []
    let cur: unknown = store.state.rootData
    for (const seg of r.pathArray) {
      if (Array.isArray(cur)) {
        proper.push(Number(seg))
        cur = cur[Number(seg)]
      } else {
        proper.push(String(seg))
        cur = (cur as Record<string, unknown>)?.[String(seg)]
      }
    }
    return proper
  }

  // Global shortcut: Ctrl+K
  let handler: ((e: KeyboardEvent) => void) | null = null
  onMounted(() => {
    handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        if (isOpen.value) close()
        else open()
      }
    }
    document.addEventListener('keydown', handler)
  })
  onUnmounted(() => {
    if (handler) document.removeEventListener('keydown', handler)
    if (debounceTimer) clearTimeout(debounceTimer)
  })

  return {
    isOpen,
    results,
    activeIdx,
    query,
    queryLower,
    open,
    close,
    onQueryChange,
    moveUp,
    moveDown,
    selectResult,
  }
}
