/**
 * Tauri Rust search backend — used when running as a desktop app.
 * All heavy operations (parse, index, search) run in Rust via IPC.
 */
import type { SearchBackend, PaletteResult } from '@/types'
import { invoke } from '@tauri-apps/api/core'

export class TauriSearchBackend implements SearchBackend {
  async parseAndIndex(text: string): Promise<{ rootData: unknown; entryCount: number }> {
    const result = await invoke<{ root_data: unknown; entry_count: number }>('parse_and_index', {
      jsonText: text,
    })
    return { rootData: result.root_data, entryCount: result.entry_count }
  }

  async reindex(rootData: unknown): Promise<{ entryCount: number }> {
    const result = await invoke<{ entry_count: number }>('reindex', {
      rootData,
    })
    return { entryCount: result.entry_count }
  }

  async spotlightSearch(query: string): Promise<string[]> {
    return invoke<string[]>('spotlight_search', { query })
  }

  async paletteSearch(query: string): Promise<PaletteResult[]> {
    const results = await invoke<Array<{
      key: string
      path: string
      formatted_value: string
      raw_type: string
      path_array: string[]
    }>>('palette_search', { query })

    // Map snake_case Rust fields to camelCase TS fields
    return results.map((r) => ({
      key: r.key,
      path: r.path,
      formattedValue: r.formatted_value,
      rawType: r.raw_type,
      pathArray: r.path_array,
    }))
  }

  destroy(): void {
    // No-op — Rust state lives in the app process
  }
}
