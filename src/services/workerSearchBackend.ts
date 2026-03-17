/**
 * Web Worker search backend — web-only fallback when Tauri is not available.
 */
import type { SearchBackend, PaletteResult } from '@/types'

export class WorkerSearchBackend implements SearchBackend {
  private worker: Worker | null = null
  private pendingRequests = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>()
  private reqId = 0

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('../workers/search.worker.ts', import.meta.url), { type: 'module' })
      this.worker.onmessage = (e: MessageEvent) => {
        const msg = e.data ?? {}
        const pending = this.pendingRequests.get(msg.reqId)
        if (!pending) return
        this.pendingRequests.delete(msg.reqId)
        if (msg.type === 'worker-error') {
          pending.reject(new Error(msg.message))
        } else {
          pending.resolve(msg)
        }
      }
    }
    return this.worker
  }

  private request<T>(type: string, payload?: Record<string, unknown>): Promise<T> {
    const w = this.ensureWorker()
    return new Promise((resolve, reject) => {
      const id = ++this.reqId
      this.pendingRequests.set(id, {
        resolve: resolve as (v: unknown) => void,
        reject,
      })
      w.postMessage({ type, reqId: id, ...payload })
    })
  }

  async parseAndIndex(text: string): Promise<{ rootData: unknown; entryCount: number }> {
    const r = await this.request<{ rootData: unknown; entryCount: number }>('parse-index', { text })
    return { rootData: r.rootData, entryCount: r.entryCount }
  }

  async reindex(rootData: unknown): Promise<{ entryCount: number }> {
    const r = await this.request<{ entryCount: number }>('reindex', { rootData })
    return { entryCount: r.entryCount }
  }

  async spotlightSearch(query: string): Promise<string[]> {
    const r = await this.request<{ results: string[] }>('spotlight-search', { query })
    return r.results ?? []
  }

  async paletteSearch(query: string): Promise<PaletteResult[]> {
    const r = await this.request<{ results: PaletteResult[] }>('palette-search', { query })
    return r.results ?? []
  }

  destroy(): void {
    if (this.worker) {
      this.worker.terminate()
      this.worker = null
    }
    this.pendingRequests.forEach((p) => p.reject(new Error('Worker terminated')))
    this.pendingRequests.clear()
  }
}
