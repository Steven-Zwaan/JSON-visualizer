/**
 * Related values composable — computes nephew values for the detail panel.
 */
import { getAt, isObject, formatValue, valColorClass } from '@/services/dataService'
import type { RelatedEntry, RelatedGroup } from '@/types'

/**
 * Get related nephew values for a key at a given path.
 * Nephews = same key name in sibling objects under the same grandparent.
 */
export function getRelatedNephews(
  activePath: (string | number)[],
  rootData: unknown
): { related: RelatedEntry[]; groups: RelatedGroup[]; mostCommonType: string } | null {
  if (activePath.length < 2) return null

  const grandparentPath = activePath.slice(0, -2)
  const keyName = activePath[activePath.length - 1]
  const grandparent = getAt(rootData, grandparentPath)
  if (!isObject(grandparent)) return null

  const siblings: (string | number)[] = Array.isArray(grandparent)
    ? grandparent.map((_, i) => i)
    : Object.keys(grandparent as Record<string, unknown>)

  const related: RelatedEntry[] = []
  for (const sibKey of siblings) {
    const sib = (grandparent as Record<string, unknown>)[sibKey as string]
    if (!isObject(sib)) continue
    const sibObj = sib as Record<string, unknown>
    if (!(String(keyName) in sibObj)) continue
    const val = sibObj[String(keyName)]
    const pathArr = [...grandparentPath, sibKey, keyName]
    const pathStr = pathArr.join('.')
    related.push({ value: val, pathArray: pathArr, path: pathStr })
  }

  if (related.length <= 1) return null

  // Group by serialized value
  const groupsMap = new Map<string, RelatedGroup>()
  related.forEach((r) => {
    const t = r.value === null ? 'null' : r.value === undefined ? 'undefined' : typeof r.value
    const display = String(formatValue(r.value)).slice(0, 80)
    const sKey = t + '::' + display
    if (!groupsMap.has(sKey)) {
      groupsMap.set(sKey, {
        display,
        type: t,
        colorCls: valColorClass(t),
        entries: [],
      })
    }
    groupsMap.get(sKey)!.entries.push(r)
  })

  // Find most common type
  const typeCounts: Record<string, number> = {}
  related.forEach((r) => {
    const t = r.value === null ? 'null' : r.value === undefined ? 'undefined' : typeof r.value
    typeCounts[t] = (typeCounts[t] || 0) + 1
  })
  let mostCommonType = ''
  let maxCount = 0
  for (const [t, c] of Object.entries(typeCounts)) {
    if (c > maxCount) {
      maxCount = c
      mostCommonType = t
    }
  }

  return {
    related,
    groups: Array.from(groupsMap.values()),
    mostCommonType,
  }
}
