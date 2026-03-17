import type { RelatedEntry } from './json'

export interface JsonStoreState {
  rootData: unknown
  selectedPath: (string | number)[]
  previewPath: (string | number)[] | null
  filePath: string | null
  fileHandle: FileSystemFileHandle | null
  isDirty: boolean
  currentFileName: string
  cachedFileSize: string
  searchTerm: string
  searchMatchesSet: Set<string>
  searchMatchesList: string[]
  relatedIndex: Map<string, RelatedEntry[]>
}
