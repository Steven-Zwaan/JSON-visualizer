/**
 * Platform detection and search backend factory.
 */
import type { SearchBackend, Platform } from '@/types'

export function detectPlatform(): Platform {
  return window.__TAURI_INTERNALS__ ? 'tauri' : 'web'
}

export async function createSearchBackend(): Promise<SearchBackend> {
  const platform = detectPlatform()
  if (platform === 'tauri') {
    const { TauriSearchBackend } = await import('./tauriSearchBackend')
    return new TauriSearchBackend()
  } else {
    const { WorkerSearchBackend } = await import('./workerSearchBackend')
    return new WorkerSearchBackend()
  }
}
