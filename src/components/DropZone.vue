<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  'file-dropped': [file: File]
  'click-open': []
}>()

const isDragging = ref(false)

function onDragOver(e: DragEvent): void {
  e.preventDefault()
  isDragging.value = true
}

function onDragLeave(): void {
  isDragging.value = false
}

function onDrop(e: DragEvent): void {
  e.preventDefault()
  isDragging.value = false
  const file = e.dataTransfer?.files[0]
  if (file) emit('file-dropped', file)
}

function onClick(): void {
  emit('click-open')
}
</script>

<template>
  <div
    class="dropzone"
    :class="{ drag: isDragging }"
    @click="onClick"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <div style="font-size: 28px; margin-bottom: 8px">{ }</div>
    <div>Drop a JSON file here, or click to browse</div>
    <div style="font-size: 11px; margin-top: 6px; color: var(--color-text-tertiary)">
      Processed entirely in your browser — nothing is uploaded
    </div>
  </div>
</template>

<style scoped>
.dropzone {
  border: 1.5px dashed var(--color-border-secondary);
  border-radius: var(--border-radius-lg);
  padding: 48px;
  text-align: center;
  color: var(--color-text-secondary);
  cursor: pointer;
  font-size: 14px;
  margin: 16px;
}
.dropzone:hover,
.dropzone.drag {
  border-color: var(--color-border-primary);
  color: var(--color-text-primary);
}
</style>
