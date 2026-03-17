/**
 * Generic virtual scroll composable for a single column.
 */
import { ref, computed, type Ref, onBeforeUnmount } from 'vue'

export interface VirtualScrollState<T> {
  visibleItems: Ref<Array<{ item: T; index: number }>>
  totalHeight: Ref<number>
  offsetY: Ref<number>
  onScroll: (e: Event) => void
}

export function useVirtualScroll<T>(
  bodyRef: Ref<HTMLElement | null>,
  items: Ref<T[]>,
  rowHeight: number,
  overscan = 0
): VirtualScrollState<T> {
  const scrollTop = ref(0)
  let rafHandle = 0

  const totalHeight = computed(() => items.value.length * rowHeight)

  const visibleRange = computed(() => {
    let viewportHeight = bodyRef.value?.clientHeight ?? 0
    if (viewportHeight < rowHeight) viewportHeight = 400 // fallback
    const start = Math.max(0, Math.floor(scrollTop.value / rowHeight) - overscan)
    const end = Math.min(
      items.value.length,
      Math.max(start + 1, Math.ceil((scrollTop.value + viewportHeight) / rowHeight) + overscan)
    )
    return { start, end }
  })

  const offsetY = computed(() => visibleRange.value.start * rowHeight)

  const visibleItems = computed(() => {
    const { start, end } = visibleRange.value
    const result: Array<{ item: T; index: number }> = []
    for (let i = start; i < end; i++) {
      result.push({ item: items.value[i], index: i })
    }
    return result
  })

  function onScroll(e: Event): void {
    const target = e.target as HTMLElement
    if (rafHandle) cancelAnimationFrame(rafHandle)
    rafHandle = requestAnimationFrame(() => {
      scrollTop.value = target.scrollTop
    })
  }

  /** Scroll to a specific row index */
  function scrollToRow(rowIdx: number): void {
    if (!bodyRef.value) return
    const top = rowIdx * rowHeight
    const bottom = top + rowHeight
    const viewTop = bodyRef.value.scrollTop
    const viewBottom = viewTop + bodyRef.value.clientHeight
    if (top < viewTop) bodyRef.value.scrollTop = top
    else if (bottom > viewBottom) bodyRef.value.scrollTop = Math.max(0, bottom - bodyRef.value.clientHeight)
    // Sync scrollTop ref
    scrollTop.value = bodyRef.value.scrollTop
  }

  onBeforeUnmount(() => {
    if (rafHandle) cancelAnimationFrame(rafHandle)
  })

  return {
    visibleItems,
    totalHeight,
    offsetY,
    onScroll,
    scrollToRow,
  } as VirtualScrollState<T> & { scrollToRow: (rowIdx: number) => void }
}
