<script setup lang="ts">
import { ref, computed } from 'vue'
import { escHtml } from '@/services/dataService'

const props = defineProps<{
  activePath: (string | number)[]
  isDirty: boolean
}>()

const emit = defineEmits<{
  'navigate': [path: (string | number)[]]
  'commit-path': [raw: string]
  'open-spotlight': []
  'save': []
  'reset': []
}>()

const isEditing = ref(false)
const inputValue = ref('')
const inputRef = ref<HTMLInputElement | null>(null)

const crumbs = computed(() => {
  const result: Array<{ label: string; idx: number }> = [{ label: 'root', idx: -1 }]
  props.activePath.forEach((p, i) => {
    result.push({ label: String(p), idx: i })
  })
  return result
})

function onCrumbClick(idx: number): void {
  const path = idx === -1 ? [] : props.activePath.slice(0, idx + 1)
  emit('navigate', path)
}

function startEditing(): void {
  isEditing.value = true
  inputValue.value = props.activePath.length ? props.activePath.join('.') : ''
  setTimeout(() => {
    inputRef.value?.focus()
    inputRef.value?.select()
  }, 10)
}

function commitInput(): void {
  isEditing.value = false
  emit('commit-path', inputValue.value)
}

function cancelInput(): void {
  isEditing.value = false
}
</script>

<template>
  <div class="breadcrumb-bar">
    <div
      v-show="!isEditing"
      class="breadcrumb"
      @dblclick="startEditing"
    >
      <template v-if="!activePath.length">
        <span style="color: var(--color-text-tertiary)">root</span>
      </template>
      <template v-else>
        <template v-for="(crumb, i) in crumbs" :key="i">
          <span v-if="i > 0" class="sep">/</span>
          <span class="crumb" @click="onCrumbClick(crumb.idx)">{{ crumb.label }}</span>
        </template>
      </template>
    </div>
    <input
      v-show="isEditing"
      ref="inputRef"
      v-model="inputValue"
      class="breadcrumb-input"
      type="text"
      spellcheck="false"
      autocomplete="off"
      @keydown.enter.prevent="commitInput"
      @keydown.escape.prevent="cancelInput"
      @blur="cancelInput"
    />
    <div class="bar-actions">
      <button class="tbtn search-btn" title="Ctrl+Space" @click="$emit('open-spotlight')">
        🔍
      </button>
      <button
        v-show="isDirty"
        class="tbtn"
        @click="$emit('save')"
      >
        <span class="dirty-dot"></span>💾
      </button>
      <button class="tbtn" title="Load new file" @click="$emit('reset')">📂</button>
    </div>
  </div>
</template>

<style scoped>
.breadcrumb-bar {
  display: flex;
  align-items: center;
  padding: 4px 10px;
  border-bottom: 0.5px solid var(--color-border-tertiary);
  flex-shrink: 0;
  background: var(--color-background-secondary);
  gap: 6px;
  min-height: 30px;
}
.breadcrumb {
  font-size: 11px;
  color: var(--color-text-secondary);
  white-space: nowrap;
  overflow-x: auto;
  flex: 1;
  cursor: text;
}
.crumb {
  cursor: pointer;
}
.crumb:hover {
  color: var(--color-text-primary);
  text-decoration: underline;
}
.sep {
  margin: 0 3px;
  color: var(--color-border-primary);
}
.breadcrumb-input {
  flex: 1;
  font-size: 11px;
  font-family: var(--font-mono);
  padding: 2px 6px;
  border: 1px solid var(--color-border-primary);
  border-radius: var(--border-radius-md);
  background: var(--color-background-primary);
  color: var(--color-text-primary);
  outline: none;
}
.bar-actions {
  display: flex;
  gap: 4px;
  align-items: center;
  flex-shrink: 0;
}
.tbtn {
  font-size: 11px;
  padding: 3px 7px;
  border: 0.5px solid var(--color-border-secondary);
  border-radius: var(--border-radius-md);
  background: var(--color-background-primary);
  color: var(--color-text-secondary);
  cursor: pointer;
  white-space: nowrap;
}
.tbtn:hover {
  background: var(--color-background-secondary);
}
.search-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dirty-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #c47d0e;
  display: inline-block;
  margin-right: 4px;
  vertical-align: middle;
}
</style>
