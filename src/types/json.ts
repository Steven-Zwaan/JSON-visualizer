/** A single entry in the flat search index */
export interface IndexEntry {
  key: string
  path: string
  rawType: string
  formattedValue: string
  pathArray: string[]
}

/** Result returned by palette search */
export interface PaletteResult {
  key: string
  path: string
  formattedValue: string
  rawType: string
  pathArray: string[]
}

/** Describes one column level in the Miller-columns browser */
export interface ColumnLevel {
  data: Record<string, unknown> | unknown[]
  path: (string | number)[]
  label: string
}

/** Related value entry for the nephews index */
export interface RelatedEntry {
  path: string
  value: unknown
  pathArray: (string | number)[]
}

/** Grouped related values for display */
export interface RelatedGroup {
  display: string
  type: string
  colorCls: string
  entries: RelatedEntry[]
}

/** JSON value — convenience alias */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue }
