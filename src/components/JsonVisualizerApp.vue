<script setup lang="ts">
import { onMounted, onUnmounted, computed, nextTick } from 'vue'
import { useJsonStore } from '@/stores/jsonStore'
import { useFileHandling } from '@/composables/useFileHandling'
import { useKeyboardNav } from '@/composables/useKeyboardNav'
import { createSearchBackend } from '@/services/platformService'
import { isObject, getAt } from '@/services/dataService'
import LandingTitle from './LandingTitle.vue'
import DropZone from './DropZone.vue'
import BreadcrumbBar from './BreadcrumbBar.vue'
import ColumnBrowser from './ColumnBrowser.vue'
import StatsBar from './StatsBar.vue'
import SpotlightOverlay from './SpotlightOverlay.vue'
import PaletteOverlay from './PaletteOverlay.vue'

const store = useJsonStore()
const { loadFileFromPicker, loadDroppedFile, saveToFile, resetAll } = useFileHandling()
const { kbColIdx, kbRowIdx, syncKbToSelectedPath, getPathForColRow } = useKeyboardNav()

const hasFile = computed(() => store.hasFile.value)
const activePath = computed(() => store.activePath.value)

// Initialize search backend on mount
onMounted(async () => {
  const backend = await createSearchBackend()
  store.setSearchBackend(backend)
})

// Ctrl+S save shortcut
let saveHandler: ((e: KeyboardEvent) => void) | null = null
onMounted(() => {
  saveHandler = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault()
      if (store.state.isDirty) saveToFile()
    }
  }
  document.addEventListener('keydown', saveHandler)
})
onUnmounted(() => {
  if (saveHandler) document.removeEventListener('keydown', saveHandler)
  store.state.searchBackend?.destroy()
})

// ─── Event handlers ──────────────────────────────────────────────────────────

async function onClickOpen(): Promise<void> {
  await loadFileFromPicker()
}

async function onFileDropped(file: File): Promise<void> {
  await loadDroppedFile(file)
}

function onBreadcrumbNavigate(path: (string | number)[]): void {
  store.setSelectedPath(path)
  syncKbToSelectedPath()
}

function onCommitPath(raw: string): void {
  if (!raw) {
    store.setSelectedPath([])
  } else {
    const segments = raw.split(/[.\/ ]+/)
    const proper: (string | number)[] = []
    let cur: unknown = store.state.rootData
    for (const seg of segments) {
      if (cur == null) break
      if (Array.isArray(cur)) {
        const n = Number(seg)
        proper.push(n)
        cur = cur[n]
      } else if (typeof cur === 'object') {
        proper.push(seg)
        cur = (cur as Record<string, unknown>)[seg]
      } else break
    }
    store.setSelectedPath(proper)
  }
  syncKbToSelectedPath()
}

function onItemClick(colIdx: number, rowIdx: number): void {
  const path = getPathForColRow(colIdx, rowIdx)
  if (!path) return
  store.setSelectedPath(path)
  kbColIdx.value = colIdx
  kbRowIdx.value = rowIdx
}

function onNavigate(path: (string | number)[]): void {
  store.setSelectedPath(path)
  syncKbToSelectedPath()
}

function onSave(): void {
  saveToFile()
}

function onReset(): void {
  resetAll()
}
</script>

<template>
  <div class="jv-app">
    <!-- Landing state -->
    <template v-if="!hasFile">
      <LandingTitle />
      <DropZone
        @click-open="onClickOpen"
        @file-dropped="onFileDropped"
      />
    </template>

    <!-- File loaded state -->
    <template v-else>
      <BreadcrumbBar
        :active-path="activePath"
        :is-dirty="store.state.isDirty"
        @navigate="onBreadcrumbNavigate"
        @commit-path="onCommitPath"
        @open-spotlight="() => {}"
        @save="onSave"
        @reset="onReset"
      />

      <ColumnBrowser
        :kb-col-idx="kbColIdx"
        :kb-row-idx="kbRowIdx"
        @item-click="onItemClick"
        @navigate="onNavigate"
      />

      <StatsBar
        :file-name="store.state.currentFileName"
        :file-size="store.state.cachedFileSize"
        :is-dirty="store.state.isDirty"
      />
    </template>

    <!-- Overlays (always mounted, visibility controlled internally) -->
    <SpotlightOverlay @navigate="onNavigate" />
    <PaletteOverlay @navigate="onNavigate" />
  </div>
</template>

<style scoped>
.jv-app {
  display: flex;
  flex-direction: column;
  height: 100vh;
}
</style>
