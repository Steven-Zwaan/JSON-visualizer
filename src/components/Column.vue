<script setup lang="ts">
import { computed, ref, watch, onMounted, nextTick } from 'vue'
import { isObject } from '@/services/dataService'
import { useVirtualScroll } from '@/composables/useVirtualScroll'
import { useColumnScroll } from '@/composables/useColumnScroll'
import ColumnItem from './ColumnItem.vue'

const props = defineProps<{
  data: Record<string, unknown> | unknown[]
  path: (string | number)[]
  colIdx: number
  isPreview: boolean
  selectedKey: string | null
  pathMatchesSelected: boolean
  isFocused: boolean
  searchMatchesSet: Set<string>
  kbFocusedCol: number
  kbFocusedRow: number
}>()

const emit = defineEmits<{
  'item-click': [colIdx: number, rowIdx: number]
}>()

const { restoreScroll, rememberScroll } = useColumnScroll()

const keys = computed<(string | number)[]>(() => {
  return Array.isArray(props.data) ? props.data.map((_, i) => i) : Object.keys(props.data)
})

const isVirtual = computed(() => !props.isPreview && keys.value.length > 100)

const headerLabel = computed(() => {
  const count = keys.value.length
  if (props.path.length === 0) return 'root'
  const last = props.path[props.path.length - 1]
  const typeStr = Array.isArray(props.data) ? 'array' : 'object'
  return `${last} (${typeStr} · ${count})`
})

// Virtual scroll setup
const bodyRef = ref<HTMLElement | null>(null)

const items = computed(() => {
  return keys.value.map((k, i) => ({ key: k, index: i }))
})

const virtualScroll = isVirtual.value
  ? useVirtualScroll(bodyRef, items, 26, 0)
  : null

// Path key for scroll memory
const pathKey = computed(() => JSON.stringify(props.path))

// Restore scroll on mount
onMounted(async () => {
  await nextTick()
  if (bodyRef.value) {
    const saved = restoreScroll(pathKey.value)
    if (saved) bodyRef.value.scrollTop = saved
  }
})

function onBodyScroll(): void {
  if (bodyRef.value) {
    rememberScroll(pathKey.value, bodyRef.value.scrollTop)
  }
  if (virtualScroll) {
    virtualScroll.onScroll({ target: bodyRef.value } as unknown as Event)
  }
}

// Scroll keyboard-focused item into view
watch(
  () => props.kbFocusedCol === props.colIdx ? props.kbFocusedRow : -1,
  (row) => {
    if (row < 0) return
    nextTick(() => {
      const container = bodyRef.value
      if (!container) return
      const el = container.querySelector<HTMLElement>(
        `.col-item[data-row="${row}"]`
      )
      if (el) el.scrollIntoView({ block: 'nearest' })
    })
  }
)

function getValue(k: string | number): unknown {
  return (props.data as Record<string, unknown>)[k as string]
}

function isItemSelected(k: string | number): boolean {
  return props.pathMatchesSelected && props.selectedKey === String(k)
}

function isItemMatch(k: string | number): boolean {
  if (!props.searchMatchesSet.size) return false
  const childPathStr = props.path.length ? props.path.map(String).join('/') + '/' + k : String(k)
  return props.searchMatchesSet.has(childPathStr)
}
</script>

<template>
  <div
    class="col"
    :class="{
      'col-preview': isPreview,
      'col-focused': isFocused,
    }"
    :data-col="colIdx"
    :data-path="JSON.stringify(path)"
  >
    <div class="col-header">{{ headerLabel }}</div>

    <!-- Virtual rendering -->
    <template v-if="isVirtual && virtualScroll">
      <div
        ref="bodyRef"
        class="col-body"
        @scroll="onBodyScroll"
      >
        <div class="col-spacer" :style="{ height: virtualScroll.totalHeight.value + 'px' }">
          <div class="col-viewport" :style="{ transform: 'translateY(' + virtualScroll.offsetY.value + 'px)' }">
            <ColumnItem
              v-for="item in virtualScroll.visibleItems.value"
              :key="item.index"
              :key-name="keys[item.index]"
              :value="getValue(keys[item.index])"
              :row-idx="item.index"
              :col-idx="colIdx"
              :is-selected="isItemSelected(keys[item.index])"
              :is-match="isItemMatch(keys[item.index])"
              :is-previewed="false"
              :is-kb-focused="kbFocusedCol === colIdx && kbFocusedRow === item.index"
              @click="emit('item-click', colIdx, item.index)"
            />
          </div>
        </div>
      </div>
    </template>

    <!-- Plain rendering (< 100 items) -->
    <template v-else>
      <div ref="bodyRef" class="col-body-plain" @scroll="onBodyScroll">
        <ColumnItem
          v-for="(k, i) in keys.slice(0, 300)"
          :key="i"
          :key-name="k"
          :value="getValue(k)"
          :row-idx="i"
          :col-idx="colIdx"
          :is-selected="isItemSelected(k)"
          :is-match="isItemMatch(k)"
          :is-previewed="false"
          :is-kb-focused="kbFocusedCol === colIdx && kbFocusedRow === i"
          @click="emit('item-click', colIdx, i)"
        />
        <div
          v-if="keys.length > 300"
          style="padding: 6px 8px; font-size: 10px; color: var(--color-text-tertiary)"
        >
          … {{ keys.length - 300 }} more items
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.col {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 220px;
  height: 100%;
  border-right: 0.5px solid var(--color-border-tertiary);
  overflow: hidden;
}
.col-preview {
  opacity: 0.7;
  border-left: 2px solid var(--color-background-info);
}
.col-focused :deep(.col-item.selected) {
  background: var(--color-background-info);
  color: var(--color-text-info);
}
.col-header {
  font-size: 10px;
  color: var(--color-text-tertiary);
  padding: 5px 8px;
  border-bottom: 0.5px solid var(--color-border-tertiary);
  background: var(--color-background-secondary);
  position: sticky;
  top: 0;
  z-index: 1;
}
.col-body {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}
.col-body-plain {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}
.col-spacer {
  position: relative;
  width: 100%;
}
.col-viewport {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
}
</style>
