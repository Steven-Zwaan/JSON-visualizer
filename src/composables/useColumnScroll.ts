/**
 * Column scroll position memory.
 * Remembers and restores scroll positions per column path.
 */
const memory = new Map<string, number>()

export function useColumnScroll() {
  function rememberScroll(pathKey: string, scrollTop: number): void {
    memory.set(pathKey, scrollTop)
  }

  function restoreScroll(pathKey: string): number {
    return memory.get(pathKey) ?? 0
  }

  function clear(): void {
    memory.clear()
  }

  return {
    rememberScroll,
    restoreScroll,
    clear,
  }
}
