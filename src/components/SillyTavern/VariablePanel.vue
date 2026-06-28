<template>
  <div class="variable-panel">
    <div class="header" @click="isOpen = !isOpen">
      <h3>当前变量</h3>
      <span class="toggle-icon">{{ isOpen ? '▼' : '▶' }}</span>
    </div>

    <div v-show="isOpen" class="content">
      <div v-if="!isEditing">
        <ul v-if="hasVariables" class="var-list">
          <li v-for="(val, key) in activeChat?.variables" :key="key">
            <span class="var-name">{{ key }}</span>: <span class="var-value">{{ val }}</span>
          </li>
        </ul>
        <div v-else class="no-vars">暂无变量</div>
        <button class="action-btn mt-2" @click="startEdit">编辑变量</button>
      </div>

      <div v-else class="editor">
        <div v-for="(item, idx) in draftList" :key="idx" class="var-row">
          <input
            v-model="item.key"
            placeholder="变量名"
            class="var-input name-input"
          />
          <input
            v-model="item.value"
            placeholder="值"
            class="var-input value-input"
          />
          <button class="delete-btn" @click="removeVar(idx)">×</button>
        </div>

        <div class="edit-actions">
          <button class="action-btn outline" @click="addVar">添加变量</button>
          <div class="right-actions">
            <button class="action-btn text" @click="isEditing = false">取消</button>
            <button class="action-btn primary" @click="save">保存</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useSillytavern } from '../../composables/useSillytavern';

const { activeChat, updateVariables } = useSillytavern();

const isOpen = ref(false);
const isEditing = ref(false);

interface DraftItem {
  key: string;
  value: string;
  originalKey?: string;
}

const draftList = ref<DraftItem[]>([]);

const hasVariables = computed(() => {
  return activeChat.value?.variables && Object.keys(activeChat.value.variables).length > 0;
});

const startEdit = () => {
  if (!activeChat.value) return;
  const vars = activeChat.value.variables || {};
  draftList.value = Object.entries(vars).map(([k, v]) => ({
    key: k,
    value: String(v),
    originalKey: k
  }));
  isEditing.value = true;
};

const addVar = () => {
  draftList.value.push({ key: '', value: '' });
};

const removeVar = (idx: number) => {
  draftList.value.splice(idx, 1);
};

const save = async () => {
  if (!activeChat.value) return;

  const updates: Record<string, string | number> = {};

  // Find deleted keys and mark them as empty string (as null isn't supported)
  if (activeChat.value.variables) {
    const currentKeys = Object.keys(activeChat.value.variables);
    const draftKeys = draftList.value.map(i => i.key.trim()).filter(Boolean);

    for (const key of currentKeys) {
      if (!draftKeys.includes(key)) {
         updates[key] = '';
      }
    }
  }

  // Add updated/new keys
  for (const item of draftList.value) {
    const k = item.key.trim();
    if (k) {
      const num = Number(item.value);
      updates[k] = Number.isNaN(num) ? item.value : num;
    }
  }

  await updateVariables(updates);
  isEditing.value = false;
};
</script>

<style scoped>
.variable-panel {
  background: #111;
  border-bottom: 1px solid #333;
  flex-shrink: 0; /* 防止变量面板被挤压或者挤占其他空间 */
}

.header {
  padding: 10px 20px;
  background: #1a1a1a;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  user-select: none;
}

.header h3 {
  margin: 0;
  font-size: 0.9rem;
  color: #aaa;
}

.toggle-icon {
  font-size: 0.8rem;
  color: #666;
}

.content {
  padding: 15px 20px;
  border-top: 1px solid #222;
}

.var-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.var-list li {
  background: #222;
  padding: 5px 10px;
  border-radius: 4px;
  font-size: 0.85rem;
  border: 1px solid #333;
}

.var-name {
  color: #88c0d0;
  font-weight: bold;
}

.var-value {
  color: #a3be8c;
}

.no-vars {
  color: #666;
  font-size: 0.9rem;
  font-style: italic;
}

.editor {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.var-row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.var-input {
  background: #000;
  border: 1px solid #444;
  color: #eee;
  padding: 6px 10px;
  border-radius: 4px;
}

.name-input {
  flex: 1;
  color: #88c0d0;
}

.value-input {
  flex: 2;
  color: #a3be8c;
}

.delete-btn {
  background: none;
  border: none;
  color: #ff4444;
  font-size: 1.2rem;
  cursor: pointer;
  padding: 0 5px;
}

.delete-btn:hover {
  background: rgba(255, 0, 0, 0.1);
  border-radius: 4px;
}

.edit-actions {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #333;
}

.right-actions {
  display: flex;
  gap: 10px;
}

.action-btn {
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.85rem;
  transition: all 0.2s;
}

.mt-2 {
  margin-top: 10px;
}

.action-btn.outline {
  background: transparent;
  border: 1px solid #555;
  color: #ccc;
}
.action-btn.outline:hover { background: #222; }

.action-btn.text {
  background: transparent;
  border: none;
  color: #888;
}
.action-btn.text:hover { color: #ccc; }

.action-btn.primary {
  background: #3a5a7a;
  border: 1px solid #4a6a8a;
  color: #fff;
}
.action-btn.primary:hover { background: #4a6a8a; }
</style>
