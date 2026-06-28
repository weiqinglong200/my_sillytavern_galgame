<template>
  <div class="lorebook-editor-overlay" @click.self="$emit('close')">
    <div class="lorebook-editor-content">
      <div class="modal-header">
        <div class="header-left">
          <input v-model="localBook.name" class="book-name-input" placeholder="世界书名称" />
          <span class="entry-count">{{ localBook.entries.length }} 个条目</span>
        </div>
        <div class="header-right">
          <button class="save-btn" @click="save">保存世界书</button>
          <button @click="$emit('close')" class="close-btn">×</button>
        </div>
      </div>

      <div class="modal-body">
        <div class="sidebar">
          <div class="sidebar-header">
            <button class="add-btn" @click="addEntry">+ 新建条目</button>
          </div>
          <div class="entry-list">
            <div
              v-for="entry in localBook.entries"
              :key="entry.id"
              class="entry-item"
              :class="{ active: selectedEntryId === entry.id, disabled: entry.selective === false }"
              @click="selectedEntryId = entry.id"
            >
              <div class="entry-item-main">
                <span class="entry-name">{{ entry.comment || '未命名条目' }}</span>
                <span class="entry-keys" v-if="entry.keys && entry.keys.length">{{ entry.keys.join(', ') }}</span>
              </div>
              <input type="checkbox" v-model="entry.selective" @click.stop />
            </div>
            <div v-if="localBook.entries.length === 0" class="empty-text">
              点击上方按钮添加词条
            </div>
          </div>
        </div>

        <div class="editor-pane" v-if="selectedEntry">
          <div class="field-row header-row">
            <input v-model="selectedEntry.comment" class="entry-name-input" placeholder="条目名称 (仅作备注)" />
            <button class="delete-btn" @click="deleteSelectedEntry">删除条目</button>
          </div>

          <div class="field">
            <label>关键字 (以英文逗号分隔，触发此词条的条件)</label>
            <input v-model="keysString" placeholder="例如: 苹果, 🍎, apple" />
          </div>

          <div class="field">
            <label>次要关键字 (可选，必须同时满足主关键字和次要关键字才会触发)</label>
            <input v-model="secondaryKeysString" placeholder="例如: 红色, 绿色" />
          </div>

          <div class="field content-field">
            <label>世界书内容 (注入到提示词中的文本)</label>
            <textarea v-model="selectedEntry.content" rows="10" placeholder="在这里输入世界设定的具体内容..."></textarea>
          </div>

          <details class="advanced-settings">
            <summary>高级设置 (Advanced Settings)</summary>
            <div class="advanced-grid">
              <div class="field-row checkbox-row">
                <label><input type="checkbox" v-model="selectedEntry.caseSensitive" /> 区分大小写 (Case Sensitive)</label>
              </div>
              <div class="field-row checkbox-row">
                <label><input type="checkbox" v-model="selectedEntry.matchWholeWords" /> 全词匹配 (Match Whole Words)</label>
              </div>
              <div class="field-row checkbox-row">
                <label><input type="checkbox" v-model="selectedEntry.constant" /> 始终激活 (Always On)</label>
              </div>

              <div class="field">
                <label>插入位置 (Insertion Position)</label>
                <select v-model="selectedEntry.position">
                  <option value="before_char">角色设定前 (Before Character)</option>
                  <option value="after_char">角色设定后 (After Character)</option>
                  <option value="before_example">示例对话前 (Before Example)</option>
                  <option value="after_example">示例对话后 (After Example)</option>
                  <option value="top">最顶部 (Top of Prompt)</option>
                  <option value="bottom">最底部 (Bottom of Prompt)</option>
                </select>
              </div>

              <div class="field">
                <label>插入顺序 (Order) <small>数字越小越靠前</small></label>
                <input type="number" v-model.number="selectedEntry.order" />
              </div>

              <div class="field">
                <label>权重 (Probability) <small>通常设为100</small></label>
                <input type="number" v-model.number="selectedEntry.probability" />
              </div>
            </div>
          </details>
        </div>
        <div class="editor-pane empty-editor" v-else>
          请在左侧选择一个条目进行编辑
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Lorebook, LorebookEntry } from '../../sillytavern/types';
import { useSillytavern } from '../../composables/useSillytavern';

const props = defineProps<{
  book: Lorebook
}>();

const emit = defineEmits(['close']);
const { saveLorebook } = useSillytavern();

// 深度克隆，防止直接修改引发响应式问题，直到点击保存
const localBook = ref<Lorebook>(JSON.parse(JSON.stringify(props.book)));
const selectedEntryId = ref<string | null>(null);

const selectedEntry = computed(() => {
  if (!selectedEntryId.value) return null;
  return localBook.value.entries.find(e => e.id === selectedEntryId.value) || null;
});

// 处理逗号分隔的字符串和数组的转换
const keysString = computed({
  get: () => selectedEntry.value?.keys.join(', ') || '',
  set: (val: string) => {
    if (selectedEntry.value) {
      selectedEntry.value.keys = val.split(',').map(s => s.trim()).filter(Boolean);
    }
  }
});

const secondaryKeysString = computed({
  get: () => selectedEntry.value?.secondaryKeys.join(', ') || '',
  set: (val: string) => {
    if (selectedEntry.value) {
      selectedEntry.value.secondaryKeys = val.split(',').map(s => s.trim()).filter(Boolean);
    }
  }
});

const addEntry = () => {
  const newEntry: LorebookEntry = {
    id: crypto.randomUUID(),
    comment: '新条目',
    keys: [],
    secondaryKeys: [],
    content: '',
    selective: true,
    selectiveLogic: 'and_any',
    addMemo: false,
    caseSensitive: false,
    matchWholeWords: false,
    constant: false,
    position: 'before_char',
    probability: 100,
    order: 100
  };
  localBook.value.entries.push(newEntry);
  selectedEntryId.value = newEntry.id;
};

const deleteSelectedEntry = () => {
  if (!selectedEntryId.value) return;
  if (confirm('确定删除此条目吗？')) {
    localBook.value.entries = localBook.value.entries.filter(e => e.id !== selectedEntryId.value);
    selectedEntryId.value = null;
  }
};

const save = async () => {
  try {
    // 强制转换为普通对象，防止 DataCloneError
    await saveLorebook(JSON.parse(JSON.stringify(localBook.value)));
    alert('保存成功！');
  } catch (error) {
    alert('保存失败: ' + String(error));
    console.error(error);
  }
};
</script>

<style scoped>
.lorebook-editor-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10001;
}

.lorebook-editor-content {
  background: #1a1a1a;
  border: 1px solid #333;
  width: 95vw;
  max-width: 1400px;
  height: 90vh;
  display: flex;
  flex-direction: column;
  color: #eee;
  border-radius: 8px;
}

.modal-header {
  padding: 15px 20px;
  border-bottom: 1px solid #333;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #111;
  border-radius: 8px 8px 0 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 15px;
}

.book-name-input {
  background: transparent;
  border: none;
  border-bottom: 1px dashed #555;
  color: #fff;
  font-size: 1.2rem;
  font-weight: bold;
  padding: 5px;
}
.book-name-input:focus { outline: none; border-color: #88c0d0; }

.entry-count {
  color: #888;
  font-size: 0.9rem;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 15px;
}

.save-btn {
  background: #3a5a7a;
  border: none;
  color: white;
  padding: 8px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
}
.save-btn:hover { background: #4a6a8a; }

.close-btn { background: none; border: none; color: #888; font-size: 1.5rem; cursor: pointer; }
.close-btn:hover { color: #fff; }

.modal-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 300px;
  background: #141414;
  border-right: 1px solid #333;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 15px;
  border-bottom: 1px solid #222;
}

.add-btn {
  width: 100%;
  padding: 10px;
  background: #2b3a4a;
  border: none;
  color: #fff;
  border-radius: 4px;
  cursor: pointer;
}
.add-btn:hover { background: #3a5a7a; }

.entry-list {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.entry-item {
  padding: 10px;
  background: #1e1e1e;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  border-left: 3px solid transparent;
}

.entry-item:hover { background: #2a2a2a; }
.entry-item.active { background: #2b3a4a; border-left-color: #88c0d0; }
.entry-item.disabled { opacity: 0.5; }

.entry-item-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.entry-name {
  font-weight: bold;
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.entry-keys {
  font-size: 0.75rem;
  color: #88c0d0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 4px;
}

.editor-pane {
  flex: 1;
  padding: 20px 30px;
  overflow-y: auto;
  background: #181818;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.empty-editor {
  justify-content: center;
  align-items: center;
  color: #666;
  font-size: 1.1rem;
}

.header-row {
  justify-content: space-between;
  margin-bottom: 10px;
}

.entry-name-input {
  background: transparent;
  border: none;
  color: #88c0d0;
  font-size: 1.5rem;
  font-weight: bold;
  flex: 1;
}
.entry-name-input:focus { outline: none; border-bottom: 1px solid #444; }

.delete-btn {
  background: transparent;
  border: 1px solid #ff4444;
  color: #ff4444;
  padding: 5px 15px;
  border-radius: 4px;
  cursor: pointer;
}
.delete-btn:hover { background: rgba(255,0,0,0.1); }

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field label {
  color: #aaa;
  font-size: 0.9rem;
}

.field input[type="text"], .field input:not([type]), .field select {
  background: #111;
  border: 1px solid #333;
  color: #eee;
  padding: 10px;
  border-radius: 4px;
  font-family: inherit;
}
.field input:focus, .field select:focus, .field textarea:focus {
  outline: none;
  border-color: #88c0d0;
}

.content-field {
  flex: 1;
}

.content-field textarea {
  background: #111;
  border: 1px solid #333;
  color: #eee;
  padding: 15px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 0.95rem;
  resize: vertical;
  flex: 1;
  min-height: 200px;
}

.advanced-settings {
  background: #222;
  border: 1px solid #333;
  border-radius: 6px;
  padding: 15px;
}

.advanced-settings summary {
  color: #888;
  cursor: pointer;
  user-select: none;
  font-weight: bold;
}
.advanced-settings summary:hover { color: #aaa; }

.advanced-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-top: 20px;
}

.checkbox-row {
  display: flex;
  align-items: center;
}
.checkbox-row label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: #ccc;
}
</style>
