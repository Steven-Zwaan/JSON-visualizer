<script setup lang="ts">
import { isObject } from '@/services/dataService'

const props = defineProps<{
  keyName: string | number
  value: unknown
  rowIdx: number
  colIdx: number
  isSelected: boolean
  isMatch: boolean
  isPreviewed: boolean
  isKbFocused: boolean
}>()

defineEmits<{
  click: [colIdx: number, rowIdx: number]
}>()

const isNum = typeof props.keyName === 'number'
const hasChildren = isObject(props.value)

function valuePreview(val: unknown): string {
  if (val === null) return 'null'
  if (Array.isArray(val)) return `[${val.length}]`
  if (typeof val === 'object') return `{${Object.keys(val).length}}`
  const s = String(val)
  return s.length > 16 ? s.slice(0, 16) + '…' : s
}

function valueColor(val: unknown): string {
  if (val === null) return 'var(--color-text-tertiary)'
  if (typeof val === 'string') return '#0f8a5f'
  if (typeof val === 'number') return '#c47d0e'
  if (typeof val === 'boolean') return '#b83a4b'
  return ''
}
</script>

<template>
  <div
    class="col-item"
    :class="{
      selected: isSelected,
      match: isMatch,
      previewed: isPreviewed,
      'kb-focus': isKbFocused,
    }"
    :data-col="colIdx"
    :data-row="rowIdx"
    @click="$emit('click', colIdx, rowIdx)"
  >
    <span v-if="isNum" class="ci-idx">{{ keyName }}</span>
    <span v-else class="ci-key">{{ keyName }}</span>

    <span
      class="ci-type"
      :style="!hasChildren ? { color: valueColor(value) } : undefined"
    >
      {{ valuePreview(value) }}
    </span>

    <span v-if="hasChildren" class="ci-arrow">▶</span>
  </div>
</template>

<style scoped>
.col-item {
  display: flex;
  align-items: center;
  padding: 4px 8px;
  cursor: pointer;
  border-radius: 0;
  gap: 4px;
  min-height: 26px;
}
.col-item:hover {
  background: var(--color-background-secondary);
}
.col-item.selected {
  background: color-mix(in srgb, var(--color-background-info) 82%, black);
  color: var(--color-text-info);
}
.col-item.selected .ci-key {
  color: var(--color-text-info);
}
.col-item.selected .ci-type {
  color: var(--color-text-info);
  opacity: 0.7;
}
.col-item.match {
  background: rgba(255, 210, 0, 0.12);
}
.col-item.previewed {
  background: var(--color-background-secondary);
  outline: 1.5px solid var(--color-background-info);
  outline-offset: -1.5px;
}
.col-item.kb-focus {
  background: var(--color-background-secondary);
  outline: 1.5px solid var(--color-background-info);
  outline-offset: -1.5px;
}
.col-item.kb-focus.selected {
  background: var(--color-background-info);
}
.ci-arrow {
  margin-left: auto;
  font-size: 9px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}
.col-item.selected .ci-arrow {
  color: var(--color-text-info);
  opacity: 0.7;
}
.ci-key {
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  color: var(--color-text-primary);
}
.ci-idx {
  font-size: 12px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  margin-right: 4px;
}
.ci-type {
  font-size: 10px;
  flex-shrink: 0;
  color: var(--color-text-tertiary);
}
</style>
