<template>
  <div class="preset-modal-overlay" @click.self="$emit('close')">
    <div class="preset-modal-content">
      <div class="modal-header">
        <h2>预设与设定管理</h2>
        <button @click="$emit('close')" class="close-btn">×</button>
      </div>

      <div class="modal-body">
        <div class="sidebar">
          <h3>系统预设 (Presets)</h3>
          <div class="list">
            <div
              v-for="preset in presets"
              :key="preset.id"
              class="list-item"
              :class="{ active: selectedPresetId === preset.id }"
              @click="selectedPresetId = preset.id"
            >
              {{ preset.name }}
            </div>
          </div>
          <button class="add-btn" @click="createPreset">新建预设</button>
          <button class="add-btn mt-2" @click="importPresetFromJson">导入预设</button>

          <h3 class="mt-4">世界书 (Lorebooks)</h3>
          <div v-if="lorebooks.length > 0" class="list">
            <div
              v-for="book in lorebooks"
              :key="book.id"
              class="list-item"
            >
              <label class="checkbox-label">
                <input
                  type="checkbox"
                  :checked="activeLorebookIds.includes(book.id)"
                  @change="toggleLorebook(book.id)"
                />
                {{ book.name }}
              </label>
              <!-- 简单示意，省略深度编辑 -->
              <span class="count">({{ book.entries.length }})</span>
            </div>
          </div>
          <div v-else style="padding: 10px; color: #666; font-size: 0.9rem;">
            暂无世界书
          </div>
        </div>

        <div class="editor-pane" v-if="editingPreset">
          <div class="editor-header">
            <input v-model="editingPreset.name" class="title-input" />
            <div class="header-actions">
              <button class="save-btn" @click="saveCurrentPreset">保存修改</button>
              <button class="delete-btn" @click="deleteCurrentPreset">删除</button>
            </div>
          </div>

          <div class="tabs">
            <button :class="{ active: activeTab === 'prompts' }" @click="activeTab = 'prompts'">系统提示词</button>
            <button :class="{ active: activeTab === 'params' }" @click="activeTab = 'params'">采样参数</button>
          </div>

          <div class="tab-content" v-if="activeTab === 'prompts'">
            <div class="field">
              <label>系统提示词序列 (Prompts List)</label>
              <div class="prompt-list">
                <div v-for="(p, idx) in editingPreset.settings.prompts" :key="p.identifier || idx" class="prompt-item">
                  <div class="prompt-header">
                    <input type="checkbox" v-model="p.enabled" />
                    <input v-model="p.name" class="prompt-name-input" placeholder="提示词块名称" />
                  </div>
                  <textarea v-model="p.content" rows="4"></textarea>
                </div>
              </div>
            </div>

            <div class="field">
              <label>System Prompt (Main fallback)</label>
              <!-- Raw JSON settings.main maps to main prompt in SillyTavern usually -->
              <textarea v-model="editingPreset.settings.main" rows="8"></textarea>
            </div>
            <div class="field">
              <label>NSFW Prompt</label>
              <textarea v-model="editingPreset.settings.nsfw" rows="4"></textarea>
            </div>
          </div>

          <div class="tab-content" v-if="activeTab === 'params'">
            <div class="field-row">
              <label>Temperature ({{ editingPreset.settings.temperature ?? editingPreset.settings.temp_openai ?? 1.0 }})</label>
              <input type="range" min="0" max="2" step="0.05" v-model.number="editingPreset.settings.temp_openai" />
            </div>
            <div class="field-row">
              <label>Max Tokens</label>
              <input type="number" v-model.number="editingPreset.settings.openai_max_tokens" />
            </div>
            <div class="field-row">
              <label>Top P ({{ editingPreset.settings.top_p ?? editingPreset.settings.top_p_openai ?? 1.0 }})</label>
              <input type="range" min="0" max="1" step="0.05" v-model.number="editingPreset.settings.top_p_openai" />
            </div>
            <div class="field-row">
              <label>Presence Penalty ({{ editingPreset.settings.presence_penalty ?? editingPreset.settings.pres_pen_openai ?? 0 }})</label>
              <input type="range" min="-2" max="2" step="0.1" v-model.number="editingPreset.settings.pres_pen_openai" />
            </div>
            <div class="field-row">
              <label>Frequency Penalty ({{ editingPreset.settings.frequency_penalty ?? editingPreset.settings.freq_pen_openai ?? 0 }})</label>
              <input type="range" min="-2" max="2" step="0.1" v-model.number="editingPreset.settings.freq_pen_openai" />
            </div>
            <div class="field-row checkbox">
              <label>
                <input type="checkbox" v-model="editingPreset.settings.stream_openai" />
                Enable Streaming
              </label>
            </div>
          </div>

        </div>
        <div v-else class="empty-editor">
          选择一个预设进行编辑
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useSillytavern } from '../../composables/useSillytavern';
import type { ChatPreset } from '../../sillytavern/types';
import { importPreset, importJsonFile } from '../../sillytavern/importer';

defineEmits(['close']);

const { presets, lorebooks, activeLorebookIds, toggleLorebook, savePreset, deletePreset } = useSillytavern();

const selectedPresetId = ref<string | null>(null);
const activeTab = ref<'prompts' | 'params'>('prompts');

const editingPreset = ref<ChatPreset | null>(null);

// Watch for presets to load and set default selection
watch(presets, (newPresets) => {
  if (newPresets.length > 0 && !selectedPresetId.value) {
    selectedPresetId.value = newPresets[0].id;
  }
}, { immediate: true });

watch(selectedPresetId, (newId) => {
  if (!newId) {
    editingPreset.value = null;
    return;
  }
  const found = presets.value.find(p => p.id === newId);
  if (found) {
    editingPreset.value = JSON.parse(JSON.stringify(found)); // deep clone
  }
}, { immediate: true });

const createPreset = async () => {
  const { createDefaultPreset } = await import('../../sillytavern/types');
  const defaultPreset = createDefaultPreset();
  const newPreset: ChatPreset = {
    ...defaultPreset,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  await savePreset(newPreset);
  selectedPresetId.value = newPreset.id;
};

const saveCurrentPreset = async () => {
  if (editingPreset.value) {
    try {
      await savePreset(editingPreset.value);
      alert('保存成功');
    } catch (e) {
      console.error(e);
      alert('保存失败: ' + String(e));
    }
  }
};

const importPresetFromJson = async () => {
  const json = await importJsonFile<Record<string, any>>();
  if (!json) return;

  try {
    const imported = importPreset(json);
    const newPreset: ChatPreset = {
      ...imported,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    await savePreset(newPreset);
    selectedPresetId.value = newPreset.id;
    alert('预设导入成功！');
  } catch (err) {
    alert('导入失败，请检查文件格式。');
    console.error(err);
  }
};

const deleteCurrentPreset = async () => {
  if (editingPreset.value && confirm('确定删除该预设吗？')) {
    await deletePreset(editingPreset.value.id);
    selectedPresetId.value = presets.value[0]?.id || null;
  }
};
</script>

<style scoped>
.preset-modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10000;
}

.preset-modal-content {
  background: #1a1a1a;
  border: 1px solid #333;
  width: 90vw;
  max-width: 1200px;
  height: 90vh;
  display: flex;
  flex-direction: column;
  color: #eee;
}

.modal-header {
  padding: 15px 20px;
  border-bottom: 1px solid #333;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #111;
}

.modal-header h2 { margin: 0; font-size: 1.2rem; }
.close-btn { background: none; border: none; color: #888; font-size: 1.5rem; cursor: pointer; }
.close-btn:hover { color: #fff; }

.modal-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 280px;
  background: #141414;
  border-right: 1px solid #333;
  padding: 15px;
  overflow-y: auto;
}

.sidebar h3 {
  font-size: 0.9rem;
  color: #aaa;
  border-bottom: 1px solid #333;
  padding-bottom: 5px;
  margin-top: 0;
  margin-bottom: 10px;
}

.mt-4 { margin-top: 20px !important; }

.list { display: flex; flex-direction: column; gap: 5px; margin-bottom: 15px; }

.list-item {
  padding: 8px 10px;
  background: #1e1e1e;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  display: flex;
  justify-content: space-between;
}

.list-item:hover { background: #2a2a2a; }
.list-item.active { background: #2b3a4a; border-left: 3px solid #88c0d0; }

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  width: 100%;
}

.count { color: #666; font-size: 0.8rem; }

.add-btn {
  width: 100%;
  padding: 8px;
  background: transparent;
  border: 1px dashed #555;
  color: #ccc;
  cursor: pointer;
  border-radius: 4px;
}
.add-btn:hover { background: #222; }

.editor-pane {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  background: #181818;
}

.editor-header {
  padding: 20px;
  border-bottom: 1px solid #333;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title-input {
  background: transparent;
  border: none;
  border-bottom: 1px dashed #555;
  color: #fff;
  font-size: 1.5rem;
  font-weight: bold;
  font-family: inherit;
  width: 300px;
}
.title-input:focus { outline: none; border-bottom-color: #88c0d0; }

.header-actions { display: flex; gap: 10px; }
.save-btn { background: #3a5a7a; border: none; color: white; padding: 8px 15px; border-radius: 4px; cursor: pointer; }
.save-btn:hover { background: #4a6a8a; }
.delete-btn { background: transparent; border: 1px solid #555; color: #ff4444; padding: 8px 15px; border-radius: 4px; cursor: pointer; }
.delete-btn:hover { background: rgba(255,0,0,0.1); }

.tabs {
  display: flex;
  background: #111;
  border-bottom: 1px solid #333;
}
.tabs button {
  background: none;
  border: none;
  color: #888;
  padding: 12px 20px;
  cursor: pointer;
  font-size: 0.95rem;
}
.tabs button:hover { color: #ccc; background: #1a1a1a; }
.tabs button.active { color: #fff; border-bottom: 2px solid #88c0d0; background: #1a1a1a; }

.tab-content {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.field { display: flex; flex-direction: column; gap: 8px; }
.field label { color: #aaa; font-size: 0.9rem; }
.field textarea {
  background: #111;
  border: 1px solid #333;
  color: #eee;
  padding: 12px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 0.9rem;
  resize: vertical;
}

.prompt-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.prompt-item {
  background: #222;
  border: 1px solid #444;
  padding: 10px;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.prompt-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.prompt-name-input {
  background: transparent;
  border: none;
  color: #88c0d0;
  font-weight: bold;
  flex: 1;
}

.prompt-name-input:focus {
  outline: none;
  border-bottom: 1px solid #88c0d0;
}

.field-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #222;
  padding: 15px;
  border-radius: 4px;
}
.field-row label { color: #ccc; }
.field-row input[type="range"] { width: 200px; }
.field-row input[type="number"] {
  background: #111; border: 1px solid #444; color: #fff; padding: 5px 10px; border-radius: 4px; width: 100px; text-align: right;
}
.checkbox { justify-content: flex-start; }

.empty-editor {
  flex: 1; display: flex; justify-content: center; align-items: center; color: #666; font-size: 1.1rem;
}
</style>
