<script setup lang="ts">
defineProps<{
  fileName: string
  fileSize: string
  isDirty: boolean
}>()
</script>

<template>
  <div class="stats-bar">
    <template v-if="isDirty">{{ fileName }} · unsaved changes</template>
    <template v-else>{{ fileName }} · {{ fileSize }} KB</template>
  </div>
</template>

<style scoped>
.stats-bar {
  font-size: 10px;
  color: var(--color-text-tertiary);
  padding: 4px 10px;
  border-top: 0.5px solid var(--color-border-tertiary);
  flex-shrink: 0;
}
</style>
