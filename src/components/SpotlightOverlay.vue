<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useSpotlight } from '@/composables/useSpotlight'
import { escHtml } from '@/services/dataService'

const {
  isOpen,
  results,
  activeIdx,
  query,
  open,
  close,
  onQueryChange,
  moveUp,
  moveDown,
  selectResult,
  getValueAtSlashPath,
} = useSpotlight()

const emit = defineEmits<{
  navigate: [path: (string | number)[]]
}>()

const inputRef = ref<HTMLInputElement | null>(null)

// Focus input when opened
watch(isOpen, async (val) => {
  if (val) {
    await nextTick()
    inputRef.value?.focus()
  }
})

const limited = computed(() => results.value.slice(0, 80))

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
  doSelect()
}

function onBackdropClick(e: MouseEvent): void {
  if ((e.target as HTMLElement).classList.contains('spotlight-overlay')) close()
}

function getKey(m: string): string {
  const segments = m.split('/')
  return segments[segments.length - 1]
}

function getValDisplay(m: string): { text: string; cls: string } {
  const val = getValueAtSlashPath(m)
  const str =
    val === null ? 'null' :
    val === undefined ? 'undefined' :
    typeof val === 'object'
      ? (Array.isArray(val) ? `[${val.length}]` : `{${Object.keys(val).length}}`)
      : String(val)
  const text = str.length > 40 ? str.slice(0, 40) + '…' : str
  const cls =
    val === null ? 'val-null' :
    typeof val === 'number' ? 'val-num' :
    typeof val === 'boolean' ? 'val-bool' :
    typeof val === 'string' ? 'val-str' : ''
  return { text, cls }
}

function getParentPath(m: string): string {
  const segments = m.split('/')
  return segments.slice(0, -1).join('.') || 'root'
}
</script>

<template>
  <div
    id="spotlight-overlay"
    class="spotlight-overlay"
    :class="{ open: isOpen }"
    @mousedown="onBackdropClick"
  >
    <div class="spotlight">
      <input
        ref="inputRef"
        :value="query"
        class="spotlight-input"
        placeholder="Search keys or values…"
        type="text"
        autocomplete="off"
        spellcheck="false"
        @input="onQueryChange(($event.target as HTMLInputElement).value)"
        @keydown="onKeydown"
      />
      <div class="spotlight-results">
        <template v-if="!query.trim()">
          <div class="sd-empty">Start typing to search…</div>
        </template>
        <template v-else-if="!results.length">
          <div class="sd-empty">No results</div>
        </template>
        <template v-else>
          <div
            v-for="(m, i) in limited"
            :key="i"
            class="sd-item"
            :class="{ 'sd-active': i === activeIdx }"
            @click="onItemClick(i)"
          >
            <span class="sd-key">{{ getKey(m) }}</span>
            <span class="sd-sep">—</span>
            <span :class="['sd-val', getValDisplay(m).cls]">{{ getValDisplay(m).text }}</span>
            <span class="sd-path">{{ getParentPath(m) }}</span>
          </div>
          <div v-if="results.length > 80" class="sd-empty">
            … {{ results.length - 80 }} more
          </div>
        </template>
      </div>
      <div class="spotlight-hint">↑↓ Navigate · Enter Select · Esc Close</div>
    </div>
  </div>
</template>

<style scoped>
.spotlight-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 90;
  justify-content: center;
  align-items: flex-start;
  padding-top: min(18vh, 100px);
}
.spotlight-overlay.open {
  display: flex;
}
.spotlight {
  width: min(540px, 90vw);
  background: var(--color-background-primary);
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--border-radius-lg);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  max-height: 60vh;
  overflow: hidden;
}
.spotlight-input {
  font-size: 14px;
  font-family: var(--font-mono);
  padding: 12px 14px;
  border: none;
  border-bottom: 1px solid var(--color-border-tertiary);
  background: transparent;
  color: var(--color-text-primary);
  outline: none;
}
.spotlight-results {
  overflow-y: auto;
  flex: 1;
}
.spotlight-hint {
  font-size: 10px;
  color: var(--color-text-tertiary);
  padding: 6px 14px;
  border-top: 0.5px solid var(--color-border-tertiary);
  text-align: center;
}
.sd-item {
  display: flex;
  align-items: center;
  padding: 6px 14px;
  cursor: pointer;
  gap: 8px;
  border-bottom: 0.5px solid var(--color-border-tertiary);
  font-size: 12px;
}
.sd-item:last-child {
  border-bottom: none;
}
.sd-item:hover,
.sd-item.sd-active {
  background: var(--color-background-info);
  color: var(--color-text-info);
}
.sd-item.sd-active .sd-path,
.sd-item:hover .sd-path {
  color: var(--color-text-info);
  opacity: 0.7;
}
.sd-item.sd-active .sd-val,
.sd-item:hover .sd-val {
  opacity: 0.85;
}
.sd-key {
  font-weight: 600;
  flex-shrink: 0;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sd-sep {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  font-size: 10px;
}
.sd-val {
  font-size: 11px;
  flex-shrink: 0;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sd-path {
  color: var(--color-text-tertiary);
  font-size: 10px;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: right;
}
.sd-empty {
  padding: 12px 14px;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 11px;
}
.val-str { color: #0f8a5f; }
.val-num { color: #c47d0e; }
.val-bool { color: #b83a4b; }
.val-null { color: var(--color-text-tertiary); }
</style>
