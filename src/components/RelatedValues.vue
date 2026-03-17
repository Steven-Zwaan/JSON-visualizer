<script setup lang="ts">
import { computed } from 'vue'
import { getRelatedNephews } from '@/composables/useRelatedValues'
import { useJsonStore } from '@/stores/jsonStore'
import { escHtml, valColorClass } from '@/services/dataService'

const props = defineProps<{
  keyName: string | number
  activePath: (string | number)[]
}>()

const emit = defineEmits<{
  navigate: [path: (string | number)[]]
}>()

const store = useJsonStore()

const data = computed(() => {
  return getRelatedNephews(props.activePath, store.state.rootData)
})

function onPathClick(pathArray: (string | number)[]): void {
  // Walk to rebuild proper typed path
  const proper: (string | number)[] = []
  let cur: unknown = store.state.rootData
  for (const seg of pathArray) {
    if (Array.isArray(cur)) {
      proper.push(Number(seg))
      cur = cur[Number(seg)]
    } else {
      proper.push(String(seg))
      cur = (cur as Record<string, unknown>)?.[String(seg)]
    }
  }
  emit('navigate', proper)
}
</script>

<template>
  <div v-if="data" class="det-card">
    <div class="det-label">
      Related values
      <span style="opacity: 0.6">({{ data.related.length }} total, {{ data.groups.length }} unique)</span>
    </div>
    <div class="related-scroll">
      <details
        v-for="(group, gi) in data.groups"
        :key="gi"
        class="rel-group"
      >
        <summary>
          <span :class="['rel-group-val', group.colorCls]">
            {{ group.display }}
            <span
              v-if="group.type === 'null' || group.type === 'undefined'"
              class="rbadge rbadge-null"
            >{{ group.type }}</span>
            <span
              v-if="group.type !== 'null' && group.type !== 'undefined' && group.type !== data.mostCommonType"
              class="rbadge rbadge-mismatch"
            >type</span>
          </span>
          <span class="rel-group-count">×{{ group.entries.length }}</span>
        </summary>
        <div class="rel-group-paths">
          <div
            v-for="(entry, ei) in group.entries"
            :key="ei"
            class="rel-path-link"
            @click="onPathClick(entry.pathArray)"
          >
            {{ entry.path }}
          </div>
        </div>
      </details>
    </div>
  </div>
</template>

<style scoped>
.det-card {
  background: var(--color-background-secondary);
  border-radius: var(--border-radius-md);
  padding: 10px;
}
.det-label {
  font-size: 10px;
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 4px;
}
.related-scroll {
  max-height: 220px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.rel-group {
  border: 0.5px solid var(--color-border-tertiary);
  border-radius: var(--border-radius-md);
  background: var(--color-background-primary);
  font-size: 11px;
}
.rel-group summary {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 7px;
  cursor: pointer;
  list-style: none;
  user-select: none;
}
.rel-group summary::-webkit-details-marker {
  display: none;
}
.rel-group summary::before {
  content: '\25b6';
  font-size: 8px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  transition: transform 0.15s;
}
.rel-group[open] summary::before {
  transform: rotate(90deg);
}
.rel-group-val {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rel-group-count {
  font-size: 9px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  padding: 1px 5px;
  border-radius: 3px;
  background: var(--color-background-secondary);
  border: 0.5px solid var(--color-border-tertiary);
}
.rel-group-paths {
  border-top: 0.5px solid var(--color-border-tertiary);
  display: flex;
  flex-direction: column;
  gap: 0;
}
.rel-path-link {
  display: block;
  padding: 3px 7px 3px 20px;
  font-size: 10px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-bottom: 0.5px solid var(--color-border-tertiary);
}
.rel-path-link:last-child {
  border-bottom: none;
}
.rel-path-link:hover {
  background: var(--color-background-secondary);
  color: var(--color-text-primary);
}
.rbadge {
  display: inline-block;
  font-size: 9px;
  padding: 1px 5px;
  border-radius: 3px;
  margin-left: 4px;
  font-weight: 600;
  vertical-align: middle;
}
.rbadge-null {
  background: #6b6b6b;
  color: #fff;
}
.rbadge-mismatch {
  background: #c47d0e;
  color: #fff;
}
.val-str { color: #0f8a5f; }
.val-num { color: #c47d0e; }
.val-bool { color: #b83a4b; }
.val-null { color: var(--color-text-tertiary); }
</style>
