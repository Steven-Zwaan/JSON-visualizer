<script setup lang="ts">
import { nextTick, ref, watch, computed } from 'vue'
import { usePalette } from '@/composables/usePalette'
import { escHtml, valColorClass } from '@/services/dataService'

const {
  isOpen,
  results,
  activeIdx,
  query,
  queryLower,
  open,
  close,
  onQueryChange,
  moveUp,
  moveDown,
  selectResult,
} = usePalette()

const emit = defineEmits<{
  navigate: [path: (string | number)[]]
}>()

const inputRef = ref<HTMLInputElement | null>(null)

watch(isOpen, async (val) => {
  if (val) {
    await nextTick()
    inputRef.value?.focus()
  }
})

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'ArrowDown') { e.preventDefault(); moveDown() }
  else if (e.key === 'ArrowUp') { e.preventDefault(); moveUp() }
  else if (e.key === 'Enter') { e.preventDefault(); doSelect() }
  else if (e.key === 'Escape') { e.preventDefault(); close() }
}

function doSelect(): void {
  const path = selectResult()
  if (path) emit('navigate', path)
}

function onItemClick(idx: number): void {
  activeIdx.value = idx
  const r = results.value[idx]
  if (r) {
    const path = selectResult()
    if (path) emit('navigate', path)
  }
}

function onBackdropClick(e: MouseEvent): void {
  if ((e.target as HTMLElement).classList.contains('palette-overlay')) close()
}

function highlightKey(key: string): string {
  const q = queryLower.value
  if (!q) return escHtml(key)
  const lower = key.toLowerCase()
  const idx = lower.indexOf(q)
  if (idx === -1) return escHtml(key)
  return (
    escHtml(key.slice(0, idx)) +
    '<mark>' +
    escHtml(key.slice(idx, idx + q.length)) +
    '</mark>' +
    escHtml(key.slice(idx + q.length))
  )
}
</script>

<template>
  <div
    id="palette-overlay"
    class="palette-overlay"
    :class="{ open: isOpen }"
    @mousedown="onBackdropClick"
  >
    <div class="palette">
      <input
        ref="inputRef"
        :value="query"
        class="palette-input"
        placeholder="Search keys, paths, values…"
        type="text"
        autocomplete="off"
        spellcheck="false"
        @input="onQueryChange(($event.target as HTMLInputElement).value)"
        @keydown="onKeydown"
      />
      <div class="palette-results">
        <template v-if="!query.trim()">
          <div class="palette-empty">Start typing to search…</div>
        </template>
        <template v-else-if="!results.length">
          <div class="palette-empty">No results</div>
        </template>
        <template v-else>
          <div
            v-for="(r, i) in results"
            :key="i"
            class="pal-item"
            :class="{ 'pal-active': i === activeIdx }"
            @click="onItemClick(i)"
          >
            <div class="pal-key" v-html="highlightKey(r.key)"></div>
            <div class="pal-path">{{ r.path }}</div>
            <div :class="['pal-value', valColorClass(r.rawType)]">
              {{ String(r.formattedValue).slice(0, 80) }}
            </div>
          </div>
        </template>
      </div>
      <div class="palette-hint">↑↓ Navigate · Enter Select · Esc Close</div>
    </div>
  </div>
</template>

<style scoped>
.palette-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 100;
  justify-content: center;
  align-items: flex-start;
  padding-top: min(20vh, 120px);
}
.palette-overlay.open {
  display: flex;
}
.palette {
  width: min(520px, 90vw);
  background: var(--color-background-primary);
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--border-radius-lg);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  max-height: 60vh;
  overflow: hidden;
}
.palette-input {
  font-size: 14px;
  font-family: var(--font-mono);
  padding: 12px 14px;
  border: none;
  border-bottom: 1px solid var(--color-border-tertiary);
  background: transparent;
  color: var(--color-text-primary);
  outline: none;
}
.palette-results {
  overflow-y: auto;
  flex: 1;
}
.palette-hint {
  font-size: 10px;
  color: var(--color-text-tertiary);
  padding: 6px 14px;
  border-top: 0.5px solid var(--color-border-tertiary);
  text-align: center;
}
.pal-item {
  display: flex;
  flex-direction: column;
  padding: 7px 14px;
  cursor: pointer;
  gap: 2px;
  border-bottom: 0.5px solid var(--color-border-tertiary);
}
.pal-item:hover,
.pal-item.pal-active {
  background: var(--color-background-info);
  color: var(--color-text-info);
}
.pal-item.pal-active .pal-path,
.pal-item:hover .pal-path {
  color: var(--color-text-info);
  opacity: 0.7;
}
.pal-item.pal-active .pal-value,
.pal-item:hover .pal-value {
  opacity: 0.85;
}
.pal-key {
  font-size: 13px;
  font-weight: 600;
}
.pal-key :deep(mark) {
  background: none;
  color: inherit;
  text-decoration: underline;
  font-weight: 700;
}
.pal-path {
  font-size: 10px;
  color: var(--color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pal-value {
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.palette-empty {
  padding: 20px 14px;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 12px;
}
.val-str { color: #0f8a5f; }
.val-num { color: #c47d0e; }
.val-bool { color: #b83a4b; }
.val-null { color: var(--color-text-tertiary); }
</style>
