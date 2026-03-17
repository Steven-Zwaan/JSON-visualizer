/**
 * Web Worker for search operations — web-only fallback.
 * Handles: parse-index, reindex, spotlight-search, palette-search
 */

interface WorkerEntry {
  key: string
  path: string
  rawType: string
  formattedValue: string
  pathArray: string[]
}

interface PaletteRecord {
  idx: number
  k: string
  p: string
  v: string
}

let rootData: unknown = null
let entries: WorkerEntry[] = []
let paletteRecords: PaletteRecord[] = []
let paletteLastQuery = ''
let paletteLastCandidates: number[] | null = null

function isObject(v: unknown): v is Record<string, unknown> | unknown[] {
  return v !== null && typeof v === 'object'
}

function formatValue(raw: unknown): string {
  if (raw === null) return 'null'
  if (raw === undefined) return 'undefined'
  if (typeof raw === 'boolean') return String(raw)
  if (typeof raw === 'number') return raw.toLocaleString()
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) return 'Array[' + raw.length + ']'
  if (typeof raw === 'object') return 'Object{' + Object.keys(raw as Record<string, unknown>).length + '}'
  return String(raw)
}

function flattenForIndex(data: unknown): WorkerEntry[] {
  const flat: WorkerEntry[] = []
  const stack: Array<{ val: unknown; path: string[] }> = [{ val: data, path: [] }]
  while (stack.length) {
    const cur = stack.pop()!
    const val = cur.val
    if (!isObject(val)) continue
    const keys: (string | number)[] = Array.isArray(val)
      ? val.map((_, i) => i)
      : Object.keys(val as Record<string, unknown>)
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i]
      const cp = [...cur.path, String(k)]
      const child = (val as Record<string, unknown>)[k as string]
      const rawType = child === null ? 'null' : Array.isArray(child) ? 'array' : typeof child
      flat.push({
        key: String(k),
        path: cp.join('.'),
        rawType,
        formattedValue: formatValue(child),
        pathArray: cp,
      })
      if (isObject(child)) stack.push({ val: child, path: cp })
    }
  }
  return flat
}

function buildIndexes(): void {
  entries = flattenForIndex(rootData)
  paletteRecords = entries.map((entry, idx) => ({
    idx,
    k: String(entry.key).toLowerCase(),
    p: String(entry.path).toLowerCase(),
    v: String(entry.formattedValue).toLowerCase(),
  }))
  paletteLastQuery = ''
  paletteLastCandidates = null
}

function fuzzySubsequenceScore(query: string, target: string): number {
  if (!query || !target) return -1
  let qi = 0
  let spanStart = -1
  let spanEnd = -1
  for (let i = 0; i < target.length && qi < query.length; i++) {
    if (target[i] === query[qi]) {
      if (spanStart === -1) spanStart = i
      spanEnd = i
      qi++
    }
  }
  if (qi !== query.length) return -1
  const span = spanEnd - spanStart + 1
  const compactBonus = Math.max(0, query.length * 2 - span)
  return 20 + compactBonus
}

function paletteScore(rec: PaletteRecord, query: string): number {
  const k = rec.k
  const p = rec.p
  const v = rec.v
  if (k === query) return 160
  if (k.startsWith(query)) return 135
  const kPos = k.indexOf(query)
  if (kPos !== -1) return 120 - Math.min(30, kPos)
  if (p === query) return 105
  if (p.startsWith(query)) return 95
  const pPos = p.indexOf(query)
  if (pPos !== -1) return 85 - Math.min(30, pPos)
  const vPos = v.indexOf(query)
  if (vPos !== -1) return 60 - Math.min(25, vPos)
  const fk = fuzzySubsequenceScore(query, k)
  if (fk !== -1) return fk
  const fp = fuzzySubsequenceScore(query, p)
  if (fp !== -1) return fp - 3
  return -1
}

function searchPalette(query: string): WorkerEntry[] {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return []

  const candidateIndexes: number[] | null =
    paletteLastCandidates && q.startsWith(paletteLastQuery) ? paletteLastCandidates : null
  const top: Array<{ score: number; idx: number }> = []
  let worstScore = Infinity
  let worstPos = -1
  let hits = 0
  const nextCandidates: number[] = []

  function consider(recIdx: number): void {
    const rec = paletteRecords[recIdx]
    const score = paletteScore(rec, q)
    if (score < 0) return
    hits++
    if (nextCandidates.length < 25000) nextCandidates.push(recIdx)
    if (top.length < 60) {
      top.push({ score, idx: recIdx })
      if (score < worstScore) {
        worstScore = score
        worstPos = top.length - 1
      }
      return
    }
    if (score <= worstScore) return
    top[worstPos] = { score, idx: recIdx }
    worstScore = top[0].score
    worstPos = 0
    for (let i = 1; i < top.length; i++) {
      if (top[i].score < worstScore) {
        worstScore = top[i].score
        worstPos = i
      }
    }
  }

  if (candidateIndexes) {
    for (let i = 0; i < candidateIndexes.length; i++) consider(candidateIndexes[i])
  } else {
    for (let i = 0; i < paletteRecords.length; i++) consider(i)
  }

  if (q.length >= 2 && hits > 0 && hits <= 25000 && nextCandidates.length === hits) {
    paletteLastCandidates = nextCandidates
    paletteLastQuery = q
  } else {
    paletteLastCandidates = null
    paletteLastQuery = q
  }

  top.sort((a, b) => b.score - a.score || a.idx - b.idx)
  return top.map((t) => entries[t.idx])
}

function runSpotlight(query: string): string[] {
  const term = String(query || '').trim().toLowerCase()
  if (!term) return []
  const out: string[] = []
  for (let i = 0; i < entries.length; i++) {
    const item = entries[i]
    if (item.key.toLowerCase().includes(term) || String(item.formattedValue).toLowerCase().includes(term)) {
      out.push(item.pathArray.join('/'))
    }
  }
  return out
}

// ─── Message handler ─────────────────────────────────────────────────────────

self.onmessage = function (e: MessageEvent) {
  const msg = e.data ?? {}
  const reqId = msg.reqId
  try {
    if (msg.type === 'parse-index') {
      rootData = JSON.parse(msg.text)
      buildIndexes()
      self.postMessage({
        type: 'parsed-indexed',
        reqId,
        rootData,
        entryCount: entries.length,
      })
      return
    }
    if (msg.type === 'reindex') {
      rootData = msg.rootData
      buildIndexes()
      self.postMessage({ type: 'reindexed', reqId, entryCount: entries.length })
      return
    }
    if (msg.type === 'spotlight-search') {
      const results = runSpotlight(msg.query).slice(0, 400)
      self.postMessage({ type: 'spotlight-results', reqId, results })
      return
    }
    if (msg.type === 'palette-search') {
      const results = searchPalette(msg.query || '').map((x) => ({
        key: x.key,
        path: x.path,
        formattedValue: x.formattedValue,
        rawType: x.rawType,
        pathArray: x.pathArray,
      }))
      self.postMessage({ type: 'palette-results', reqId, results })
      return
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    self.postMessage({ type: 'worker-error', reqId, message })
  }
}
