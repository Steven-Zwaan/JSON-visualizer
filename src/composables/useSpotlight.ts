/**
 * Spotlight search composable.
 */
import { ref, onMounted, onUnmounted } from 'vue'
import { useJsonStore } from '@/stores/jsonStore'
import { getAt } from '@/services/dataService'

export function useSpotlight() {
  const store = useJsonStore()

  const isOpen = ref(false)
  const results = ref<string[]>([])
  const activeIdx = ref(-1)
  const query = ref('')

  let debounceTimer: ReturnType<typeof setTimeout> | null = null

  function open(): void {
    if (!store.state.rootData) return
    isOpen.value = true
    query.value = ''
    results.value = []
    activeIdx.value = -1
    store.state.searchTerm = ''
    store.state.searchMatchesList = []
    store.state.searchMatchesSet = new Set()
  }

  function close(): void {
    isOpen.value = false
    query.value = ''
    results.value = []
    activeIdx.value = -1
    store.state.searchTerm = ''
    store.state.searchMatchesList = []
    store.state.searchMatchesSet = new Set()
  }

  async function onQueryChange(newQuery: string): Promise<void> {
    query.value = newQuery
    if (debounceTimer) clearTimeout(debounceTimer)

    const term = newQuery.trim().toLowerCase()
    if (!term) {
      store.state.searchTerm = ''
      results.value = []
      store.state.searchMatchesList = []
      store.state.searchMatchesSet = new Set()
      activeIdx.value = -1
      return
    }

    store.state.searchTerm = term

    debounceTimer = setTimeout(async () => {
      if (!store.state.searchBackend) return
      try {
        const r = await store.state.searchBackend.spotlightSearch(term)
        results.value = r
        store.state.searchMatchesList = r
        store.state.searchMatchesSet = new Set(r)
        activeIdx.value = r.length > 0 ? 0 : -1
      } catch {
        results.value = []
        store.state.searchMatchesList = []
        store.state.searchMatchesSet = new Set()
        activeIdx.value = -1
      }
    }, 120)
  }

  function moveUp(): void {
    if (activeIdx.value > 0) activeIdx.value--
  }

  function moveDown(): void {
    const limit = Math.min(results.value.length, 80)
    if (activeIdx.value < limit - 1) activeIdx.value++
  }

  /** Navigate to the currently selected result */
  function selectResult(): (string | number)[] | null {
    if (activeIdx.value < 0 || !results.value.length) return null
    const matchPath = results.value[activeIdx.value]
    const segments = matchPath.split('/')
    const proper: (string | number)[] = []
    let cur: unknown = store.state.rootData
    for (const seg of segments) {
      if (Array.isArray(cur)) {
        proper.push(Number(seg))
        cur = cur[Number(seg)]
      } else {
        proper.push(seg)
        cur = (cur as Record<string, unknown>)?.[seg]
      }
    }
    close()
    return proper
  }

  /** Get the value at a slash-separated path */
  function getValueAtSlashPath(slashPath: string): unknown {
    const segments = slashPath.split('/')
    let cur: unknown = store.state.rootData
    for (const seg of segments) {
      if (cur == null) return undefined
      if (Array.isArray(cur)) cur = cur[Number(seg)]
      else cur = (cur as Record<string, unknown>)[seg]
    }
    return cur
  }

  // Global shortcut: Ctrl+Space
  let handler: ((e: KeyboardEvent) => void) | null = null
  onMounted(() => {
    handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === ' ') {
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
    open,
    close,
    onQueryChange,
    moveUp,
    moveDown,
    selectResult,
    getValueAtSlashPath,
  }
}
