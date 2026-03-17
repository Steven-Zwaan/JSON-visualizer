<script setup lang="ts">
import { computed, ref, nextTick, watch } from 'vue'
import { useJsonStore } from '@/stores/jsonStore'
import { useDetailResize } from '@/composables/useDetailResize'
import { isObject, getAt } from '@/services/dataService'
import Column from './Column.vue'
import DetailPanel from './DetailPanel.vue'

const store = useJsonStore()

const props = defineProps<{
  kbColIdx: number
  kbRowIdx: number
}>()

const emit = defineEmits<{
  'item-click': [colIdx: number, rowIdx: number]
  navigate: [path: (string | number)[]]
}>()

// Detail panel resize
const resizeHandleRef = ref<HTMLElement | null>(null)
const detailRef = ref<HTMLElement | null>(null)
const { width: detailWidth } = useDetailResize(resizeHandleRef, detailRef)

// Columns container ref
const columnsRef = ref<HTMLElement | null>(null)

// Column levels from store
const columnLevels = computed(() => store.columnLevels.value)

// Focused column index
const focusedColIdx = computed(() => {
  if (props.kbColIdx >= 0) return props.kbColIdx
  if (store.state.selectedPath.length > 0) return store.state.selectedPath.length - 1
  return -1
})

// Preview column data
const previewColumn = computed(() => {
  const pp = store.state.previewPath
  if (!pp) return null
  const val = getAt(store.state.rootData, pp)
  if (!isObject(val)) return null
  return {
    data: val as Record<string, unknown> | unknown[],
    path: pp,
    colIdx: pp.length,
  }
})

function onItemClick(colIdx: number, rowIdx: number): void {
  emit('item-click', colIdx, rowIdx)
}

function onDetailNavigate(path: (string | number)[]): void {
  emit('navigate', path)
}

// Auto-scroll columns to the right on path change
watch(
  () => store.state.selectedPath,
  async () => {
    await nextTick()
    if (columnsRef.value) {
      columnsRef.value.scrollLeft = columnsRef.value.scrollWidth
    }
  },
  { deep: true }
)
</script>

<template>
  <div class="columns-wrap">
    <div ref="columnsRef" class="columns">
      <!-- Committed columns -->
      <Column
        v-for="(level, i) in columnLevels"
        :key="i"
        :data="level.data"
        :path="level.path"
        :col-idx="i"
        :is-preview="false"
        :selected-key="store.state.selectedPath.length > i ? String(store.state.selectedPath[i]) : null"
        :path-matches-selected="
          i === 0 ||
          (store.state.selectedPath.length >= i &&
            store.state.selectedPath.slice(0, i).every((s, j) => String(s) === String(level.path[j])))
        "
        :is-focused="focusedColIdx === i"
        :search-matches-set="store.state.searchMatchesSet"
        :kb-focused-col="kbColIdx"
        :kb-focused-row="kbRowIdx"
        @item-click="onItemClick"
      />

      <!-- Preview column -->
      <Column
        v-if="previewColumn"
        :data="previewColumn.data"
        :path="previewColumn.path"
        :col-idx="previewColumn.colIdx"
        :is-preview="true"
        :selected-key="null"
        :path-matches-selected="false"
        :is-focused="false"
        :search-matches-set="store.state.searchMatchesSet"
        :kb-focused-col="-1"
        :kb-focused-row="-1"
        @item-click="onItemClick"
      />
    </div>

    <div class="detail-wrap">
      <div ref="resizeHandleRef" class="detail-resize"></div>
      <div ref="detailRef" :style="{ width: detailWidth + 'px' }">
        <DetailPanel @navigate="onDetailNavigate" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.columns-wrap {
  display: flex;
  flex: 1;
  overflow: hidden;
}
.columns {
  display: flex;
  flex: 1;
  overflow-x: auto;
  overflow-y: hidden;
}
.detail-wrap {
  display: flex;
  flex-shrink: 0;
  position: relative;
}
.detail-resize {
  width: 5px;
  cursor: col-resize;
  background: transparent;
  flex-shrink: 0;
  position: relative;
  z-index: 2;
}
.detail-resize:hover,
.detail-resize.dragging {
  background: var(--color-background-info);
  opacity: 0.4;
}
</style>
