/**
 * Pure utility functions for JSON data manipulation.
 * No side effects, no DOM, no store dependency.
 */

/** Type-guard: is value a non-null object (object or array) */
export function isObject(v: unknown): v is Record<string, unknown> | unknown[] {
  return v !== null && typeof v === 'object'
}

/** Traverse a JSON tree by path segments */
export function getAt<T = unknown>(data: unknown, path: (string | number)[]): T | undefined {
  let cur: unknown = data
  for (const p of path) {
    if (cur == null) return undefined
    cur = (cur as Record<string, unknown>)[p as string]
  }
  return cur as T
}

/** Set a value at a path, returns nothing (mutates in place) */
export function setValueAt(rootData: unknown, path: (string | number)[], newVal: unknown): void {
  if (!path.length) return
  const parent = getAt<Record<string, unknown>>(rootData, path.slice(0, -1))
  if (parent == null) return
  const key = path[path.length - 1]
  ;(parent as Record<string | number, unknown>)[key] = newVal
}

/** Delete a node at the given path (mutates in place). Returns the new parent path. */
export function deleteNodeAt(rootData: unknown, path: (string | number)[]): (string | number)[] {
  if (!path.length) return []
  const parentPath = path.slice(0, -1)
  const parent = getAt(rootData, parentPath)
  if (parent == null) return parentPath
  const key = path[path.length - 1]
  if (Array.isArray(parent)) {
    parent.splice(key as number, 1)
  } else {
    delete (parent as Record<string, unknown>)[key as string]
  }
  return parentPath
}

/** Add a child to an object or array at the given path */
export function addChild(rootData: unknown, path: (string | number)[], key: string | null, val: unknown): void {
  const target = getAt(rootData, path)
  if (Array.isArray(target)) {
    target.push(val)
  } else if (typeof target === 'object' && target !== null && key) {
    ;(target as Record<string, unknown>)[key] = val
  }
}

/** Rename a key in an object, preserving insertion order */
export function renameKeyAt(rootData: unknown, path: (string | number)[], newKey: string): (string | number)[] {
  if (!path.length) return path
  const parentPath = path.slice(0, -1)
  const parent = getAt<Record<string, unknown>>(rootData, parentPath)
  if (!parent || Array.isArray(parent)) return path
  const oldKey = String(path[path.length - 1])
  if (oldKey === newKey) return path
  const entries = Object.entries(parent)
  const idx = entries.findIndex(([k]) => k === oldKey)
  if (idx === -1) return path
  entries[idx][0] = newKey
  for (const k of Object.keys(parent)) delete parent[k]
  for (const [k, v] of entries) parent[k] = v
  return [...parentPath, newKey]
}

/** Simple type label for display */
export function typeLabel(v: unknown): string {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  return typeof v
}

/** HTML entity escaping */
export function escHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Human-friendly value formatting (dates, URLs, etc.) */
export function formatValue(raw: unknown): string {
  if (raw === null) return 'null'
  if (raw === undefined) return 'undefined'
  if (typeof raw === 'boolean') return String(raw)
  if (typeof raw === 'number') return raw.toLocaleString()
  if (typeof raw === 'string') {
    if (/^https?:\/\//i.test(raw)) return raw
    if (/^\d{4}-\d{2}-\d{2}(T|\s)/.test(raw)) {
      const d = new Date(raw)
      if (!isNaN(d.getTime())) return d.toLocaleString()
    }
    return raw
  }
  if (Array.isArray(raw)) return `Array[${raw.length}]`
  if (typeof raw === 'object') return `Object{${Object.keys(raw).length}}`
  return String(raw)
}

/** Color class for value type */
export function valColorClass(type: string): string {
  if (type === 'string') return 'val-str'
  if (type === 'number') return 'val-num'
  if (type === 'boolean') return 'val-bool'
  if (type === 'null') return 'val-null'
  return ''
}
