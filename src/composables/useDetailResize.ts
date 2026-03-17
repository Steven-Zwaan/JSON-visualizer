/**
 * Composable for resizable detail panel.
 */
import { ref, onMounted, onUnmounted, type Ref } from 'vue'

export function useDetailResize(
  handleRef: Ref<HTMLElement | null>,
  detailRef: Ref<HTMLElement | null>
) {
  const width = ref(400)
  let startX = 0
  let startW = 0

  function onMouseDown(e: MouseEvent): void {
    e.preventDefault()
    startX = e.clientX
    startW = detailRef.value?.offsetWidth ?? width.value
    handleRef.value?.classList.add('dragging')
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
  }

  function onMouseMove(e: MouseEvent): void {
    const diff = startX - e.clientX
    width.value = Math.max(120, Math.min(600, startW + diff))
  }

  function onMouseUp(): void {
    handleRef.value?.classList.remove('dragging')
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
  }

  onMounted(() => {
    handleRef.value?.addEventListener('mousedown', onMouseDown)
  })

  onUnmounted(() => {
    handleRef.value?.removeEventListener('mousedown', onMouseDown)
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
  })

  return { width }
}
