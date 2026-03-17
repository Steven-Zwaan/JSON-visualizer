<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useJsonStore } from '@/stores/jsonStore'
import { isObject, typeLabel, getAt, setValueAt, deleteNodeAt, addChild, renameKeyAt, formatValue } from '@/services/dataService'
import { useFileHandling } from '@/composables/useFileHandling'
import RawJsonPreview from './RawJsonPreview.vue'
import RelatedValues from './RelatedValues.vue'

const store = useJsonStore()
const { markDirty } = useFileHandling()

const emit = defineEmits<{
  navigate: [path: (string | number)[]]
}>()

const activePath = computed(() => store.activePath.value)
const activeVal = computed(() => store.activeValue.value)
const activeKey = computed(() => {
  const p = activePath.value
  return p.length ? p[p.length - 1] : null
})
const parentPath = computed(() => activePath.value.slice(0, -1))
const parent = computed(() => getAt(store.state.rootData, parentPath.value))
const parentIsArray = computed(() => Array.isArray(parent.value))
const hasPath = computed(() => activePath.value.length > 0)
const pathStr = computed(() => '/' + activePath.value.join('/'))

// Edit state
const renameValue = ref('')
const editValue = ref('')
const editType = ref('string')
const newKey = ref('')
const newType = ref('string')
const newValue = ref('')
const copyLabel = ref('')

// Reset edit state when path changes
watch(activePath, () => {
  const val = activeVal.value
  if (activeKey.value !== null) {
    renameValue.value = String(activeKey.value)
  }
  if (!isObject(val)) {
    editType.value = val === null ? 'null' : typeof val
    editValue.value = val === null ? '' : String(val)
  }
  newKey.value = ''
  newType.value = 'string'
  newValue.value = ''
  copyLabel.value = ''
}, { immediate: true })

// Object keys for display
const objKeys = computed(() => {
  const val = activeVal.value
  if (!isObject(val)) return []
  if (Array.isArray(val)) return val.map((_, i) => i)
  return Object.keys(val)
})

// Actions
function doRename(): void {
  const nk = renameValue.value.trim()
  if (!nk || !activePath.value.length) return
  const newPath = renameKeyAt(store.state.rootData, [...activePath.value], nk)
  markDirty()
  store.setSelectedPath(newPath)
}

function doApplyValue(): void {
  let nv: unknown
  if (editType.value === 'null') nv = null
  else if (editType.value === 'boolean') nv = editValue.value === 'true'
  else if (editType.value === 'number') {
    nv = Number(editValue.value)
    if (isNaN(nv as number)) { alert('Invalid number'); return }
  } else {
    nv = editValue.value
  }
  setValueAt(store.state.rootData, [...activePath.value], nv)
  markDirty()
  // Force reactivity
  store.state.rootData = store.state.rootData
}

function doDelete(): void {
  if (!confirm(`Delete "${String(activeKey.value)}"?`)) return
  const newParent = deleteNodeAt(store.state.rootData, [...activePath.value])
  markDirty()
  store.setSelectedPath(newParent)
}

function doAddChild(): void {
  const val = activeVal.value
  let nv: unknown
  if (newType.value === 'null') nv = null
  else if (newType.value === 'boolean') nv = newValue.value === 'true'
  else if (newType.value === 'number') {
    nv = Number(newValue.value)
    if (isNaN(nv as number)) { alert('Invalid number'); return }
  } else if (newType.value === 'object') nv = {}
  else if (newType.value === 'array') nv = []
  else nv = newValue.value || ''

  if (Array.isArray(val)) {
    addChild(store.state.rootData, [...activePath.value], null, nv)
  } else {
    const nk = newKey.value.trim()
    if (!nk) { alert('Enter a key name'); return }
    addChild(store.state.rootData, [...activePath.value], nk, nv)
  }
  markDirty()
  store.state.rootData = store.state.rootData
}

function doCopyPath(): void {
  navigator.clipboard.writeText(pathStr.value).then(() => {
    copyLabel.value = 'Copied!'
    setTimeout(() => { copyLabel.value = '' }, 1200)
  })
}

function onRelatedNavigate(path: (string | number)[]): void {
  emit('navigate', path)
}
</script>

<template>
  <div class="detail">
    <!-- Empty state -->
    <div v-if="!hasPath" class="empty-detail">
      Select a node to inspect
    </div>

    <template v-else>
      <!-- Key card -->
      <div class="det-card">
        <div class="det-label">Key</div>
        <template v-if="parent && !parentIsArray">
          <input
            v-model="renameValue"
            class="edit-input"
            @keydown.enter.prevent="doRename"
          />
          <div class="edit-row">
            <button class="ebtn ebtn-primary" @click="doRename">Rename</button>
          </div>
        </template>
        <template v-else>
          <div class="det-val val-key">{{ String(activeKey) }}</div>
        </template>
      </div>

      <!-- Type card -->
      <div class="det-card">
        <div class="det-label">Type</div>
        <div class="det-val">{{ typeLabel(activeVal) }}</div>
      </div>

      <!-- Value / Edit card (primitives only) -->
      <div v-if="!isObject(activeVal)" class="det-card">
        <div class="det-label">Value</div>
        <div style="margin-bottom: 6px">
          <select v-model="editType" class="type-select">
            <option value="string">string</option>
            <option value="number">number</option>
            <option value="boolean">boolean</option>
            <option value="null">null</option>
          </select>
        </div>
        <template v-if="editType === 'boolean'">
          <select v-model="editValue" class="edit-input">
            <option value="true">true</option>
            <option value="false">false</option>
          </select>
        </template>
        <template v-else-if="editType === 'null'">
          <input class="edit-input" placeholder="Change type to edit" disabled />
        </template>
        <template v-else>
          <textarea v-model="editValue" class="edit-input" rows="2"></textarea>
        </template>
        <div class="edit-row">
          <button class="ebtn ebtn-primary" @click="doApplyValue">Apply</button>
        </div>
      </div>

      <!-- Size card (objects/arrays) -->
      <div v-if="isObject(activeVal)" class="det-card">
        <div class="det-label">Size</div>
        <div class="det-val">
          {{ objKeys.length }} {{ Array.isArray(activeVal) ? 'items' : 'keys' }}
        </div>
      </div>

      <!-- Keys card (small objects) -->
      <div v-if="isObject(activeVal) && !Array.isArray(activeVal) && objKeys.length <= 10" class="det-card">
        <div class="det-label">Keys</div>
        <div class="det-val" style="display: flex; flex-wrap: wrap; gap: 4px">
          <span
            v-for="k in objKeys"
            :key="String(k)"
            class="key-chip"
          >{{ String(k) }}</span>
        </div>
      </div>

      <!-- Raw JSON preview (objects/arrays) -->
      <div v-if="isObject(activeVal)" class="det-card">
        <div class="det-label">Raw JSON</div>
        <RawJsonPreview :value="activeVal" />
      </div>

      <!-- Add child (objects/arrays) -->
      <div v-if="isObject(activeVal)" class="det-card">
        <div class="det-label">Add Child</div>
        <input
          v-if="!Array.isArray(activeVal)"
          v-model="newKey"
          class="edit-input"
          placeholder="Key name"
          style="margin-bottom: 4px"
        />
        <div style="margin-bottom: 4px">
          <select v-model="newType" class="type-select">
            <option value="string">string</option>
            <option value="number">number</option>
            <option value="boolean">boolean</option>
            <option value="null">null</option>
            <option value="object">object</option>
            <option value="array">array</option>
          </select>
        </div>
        <input v-model="newValue" class="edit-input" placeholder="Value" />
        <div class="edit-row">
          <button class="ebtn ebtn-primary" @click="doAddChild">Add</button>
        </div>
      </div>

      <!-- Path chip -->
      <div class="det-card">
        <div class="det-label">Path</div>
        <div class="path-chip" title="Click to copy" @click="doCopyPath">
          {{ copyLabel || pathStr }}
        </div>
      </div>

      <!-- Related values -->
      <RelatedValues
        v-if="activeKey !== null"
        :key-name="activeKey"
        :active-path="activePath"
        @navigate="onRelatedNavigate"
      />

      <!-- Delete -->
      <div class="det-card">
        <button class="ebtn ebtn-danger" style="width: 100%" @click="doDelete">
          Delete this node
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.detail {
  flex-shrink: 0;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.empty-detail {
  color: var(--color-text-tertiary);
  font-size: 12px;
  margin-top: 20px;
  text-align: center;
}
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
.det-val {
  font-size: 13px;
  word-break: break-all;
  line-height: 1.5;
}
.val-str { color: #0f8a5f; }
.val-num { color: #c47d0e; }
.val-bool { color: #b83a4b; }
.val-null { color: var(--color-text-tertiary); }
.val-key { color: #7a5af8; }
.edit-input {
  font-size: 12px;
  font-family: var(--font-mono);
  padding: 5px 7px;
  border: 0.5px solid var(--color-border-secondary);
  border-radius: var(--border-radius-md);
  background: var(--color-background-primary);
  color: var(--color-text-primary);
  width: 100%;
  resize: vertical;
}
.edit-input:focus {
  outline: none;
  border-color: var(--color-border-primary);
}
.edit-row {
  display: flex;
  gap: 4px;
  align-items: center;
  margin-top: 6px;
}
.ebtn {
  font-size: 11px;
  padding: 4px 8px;
  border: 0.5px solid var(--color-border-secondary);
  border-radius: var(--border-radius-md);
  cursor: pointer;
  white-space: nowrap;
}
.ebtn-primary {
  background: var(--color-background-info);
  color: #fff;
  border-color: var(--color-background-info);
}
.ebtn-primary:hover {
  opacity: 0.85;
}
.ebtn-danger {
  background: #d32f2f;
  color: #fff;
  border-color: #d32f2f;
}
.ebtn-danger:hover {
  opacity: 0.85;
}
.type-select {
  font-size: 11px;
  font-family: var(--font-mono);
  padding: 3px 6px;
  border: 0.5px solid var(--color-border-secondary);
  border-radius: var(--border-radius-md);
  background: var(--color-background-primary);
  color: var(--color-text-primary);
}
.path-chip {
  font-size: 11px;
  background: var(--color-background-secondary);
  border: 0.5px solid var(--color-border-tertiary);
  border-radius: var(--border-radius-md);
  padding: 4px 7px;
  word-break: break-all;
  line-height: 1.6;
  cursor: pointer;
}
.path-chip:hover {
  border-color: var(--color-border-primary);
}
.key-chip {
  font-size: 11px;
  background: var(--color-background-primary);
  border: 0.5px solid var(--color-border-tertiary);
  border-radius: 4px;
  padding: 2px 6px;
  color: #7a5af8;
}
</style>
