import type { PaletteResult } from './json'

/** Shared contract for the search backend — implemented by both Rust (Tauri) and Web Worker */
export interface SearchBackend {
  /** Parse raw JSON text and build a flat search index. Returns parsed data and entry count. */
  parseAndIndex(text: string): Promise<{ rootData: unknown; entryCount: number }>

  /** Rebuild the search index after an edit. Pass the full root data object. */
  reindex(rootData: unknown): Promise<{ entryCount: number }>

  /** Substring search on keys/values. Returns up to 400 slash-separated paths. */
  spotlightSearch(query: string): Promise<string[]>

  /** Fuzzy scored search. Returns up to 60 results. */
  paletteSearch(query: string): Promise<PaletteResult[]>

  /** Tear down resources (terminate worker, etc.). No-op for Rust backend. */
  destroy(): void
}

export type Platform = 'tauri' | 'web'
