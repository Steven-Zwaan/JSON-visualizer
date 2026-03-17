<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { createCMEditor, updateCMEditor } from '@/services/codemirrorService'
import type { EditorView } from '@codemirror/view'

const props = defineProps<{
  value: unknown
}>()

const containerRef = ref<HTMLElement | null>(null)
let editorView: EditorView | null = null

const MAX_KEYS = 5000
const MAX_CHARS = 50000

function getDoc(): string | null {
  const val = props.value
  if (!val || typeof val !== 'object') return null
  const topKeys = Array.isArray(val) ? val.length : Object.keys(val).length
  if (topKeys > MAX_KEYS) return null
  try {
    const raw = JSON.stringify(val, null, 2)
    if (!raw) return null
    if (raw.length > MAX_CHARS) {
      return raw.slice(0, MAX_CHARS) + '\n… (' + (raw.length - MAX_CHARS) + ' chars truncated)'
    }
    return raw
  } catch {
    return null
  }
}

function tooLarge(): boolean {
  const val = props.value
  if (!val || typeof val !== 'object') return false
  const topKeys = Array.isArray(val) ? val.length : Object.keys(val).length
  return topKeys > MAX_KEYS
}

function topKeyCount(): number {
  const val = props.value
  if (!val || typeof val !== 'object') return 0
  return Array.isArray(val) ? val.length : Object.keys(val).length
}

onMounted(() => {
  const doc = getDoc()
  if (doc && containerRef.value) {
    editorView = createCMEditor(containerRef.value, doc)
  }
})

watch(
  () => props.value,
  () => {
    const doc = getDoc()
    if (!doc) {
      if (editorView) {
        editorView.destroy()
        editorView = null
      }
      return
    }
    if (editorView) {
      updateCMEditor(editorView, doc)
    } else if (containerRef.value) {
      editorView = createCMEditor(containerRef.value, doc)
    }
  },
  { deep: true }
)

onUnmounted(() => {
  if (editorView) {
    editorView.destroy()
    editorView = null
  }
})
</script>

<template>
  <div class="raw-json-preview">
    <template v-if="tooLarge()">
      <div class="too-large">
        Object too large to serialize ({{ topKeyCount() }} children). Navigate deeper to inspect.
      </div>
    </template>
    <template v-else>
      <div ref="containerRef"></div>
    </template>
  </div>
</template>

<style scoped>
.raw-json-preview {
  max-height: 300px;
  overflow: hidden;
  margin: 0;
  border: 0.5px solid var(--color-border-tertiary);
  border-radius: var(--border-radius-md);
}
.raw-json-preview :deep(.cm-editor) {
  max-height: 300px;
  font-size: 11px;
}
.raw-json-preview :deep(.cm-scroller) {
  overflow: auto;
}
.too-large {
  padding: 12px;
  font-size: 11px;
  color: var(--color-text-tertiary);
}
</style>
