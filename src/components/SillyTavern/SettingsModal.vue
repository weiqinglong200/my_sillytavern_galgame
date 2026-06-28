<template>
  <div class="settings-modal-overlay" @click.self="$emit('close')">
    <div class="settings-modal-content">
      <div class="modal-header">
        <h2>酒馆设置 (Settings)</h2>
        <button @click="$emit('close')" class="close-btn">×</button>
      </div>

      <div class="modal-body" v-if="localSettings">
        <div class="section">
          <h3>角色设定</h3>
          <div class="field-group">
            <div class="field">
              <label>玩家名称 (User Name)</label>
              <input v-model="localSettings.userName" />
            </div>
            <div class="field">
              <label>AI角色名称 (Character Name)</label>
              <input v-model="localSettings.characterName" />
            </div>
          </div>
        </div>

        <div class="section">
          <h3>主 API 配置</h3>
          <div class="field">
            <label>API Base URL</label>
            <input v-model="localSettings.api.baseUrl" placeholder="https://api.openai.com/v1" />
          </div>
          <div class="field">
            <label>API Key</label>
            <input type="password" v-model="localSettings.api.apiKey" placeholder="sk-..." />
          </div>
          <div class="field">
            <label>Model</label>
            <div class="model-input-group">
              <input v-model="localSettings.api.model" placeholder="gpt-3.5-turbo" />
              <button class="fetch-models-btn" @click="fetchModels" :disabled="isFetchingModels">
                {{ isFetchingModels ? '获取中...' : '获取' }}
              </button>
            </div>
            <select v-if="availableModels.length > 0" v-model="localSettings.api.model" class="model-select">
              <option v-for="m in availableModels" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>
        </div>

        <div class="section">
          <h3>次 API 配置 (用于总结/变量分流)</h3>
          <label class="checkbox-label mb-2">
            <input type="checkbox" :checked="localSettings.apiMode === 'dual'" @change="toggleApiMode" />
            启用次 API
          </label>
          <div v-if="localSettings.apiMode === 'dual' && localSettings.api.secondary" class="sub-fields">
            <div class="field">
              <label>Secondary Base URL</label>
              <input v-model="localSettings.api.secondary.baseUrl" />
            </div>
            <div class="field">
              <label>Secondary API Key</label>
              <input type="password" v-model="localSettings.api.secondary.apiKey" />
            </div>
            <div class="field">
              <label>Secondary Model</label>
              <input v-model="localSettings.api.secondary.model" />
            </div>
          </div>
        </div>

        <div class="section">
          <h3>系统选项</h3>
          <div class="field">
            <label>UI 模式</label>
            <select v-model="localSettings.uiMode">
              <option value="chat">仅聊天模式 (Chat)</option>
              <option value="game">游戏模式 (Game View)</option>
            </select>
          </div>
          <div class="field">
            <label>当前预设 (Preset)</label>
            <select v-model="localSettings.activePresetId">
              <option :value="null">-- 未选择 --</option>
              <option v-for="p in presets" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </div>
        </div>
      </div>
      <div class="modal-body" v-else>
        <p style="padding: 20px;">正在加载设置...</p>
      </div>

      <div class="modal-footer">
        <button class="save-btn" @click="save" :disabled="!localSettings">保存设置</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useSillytavern } from '../../composables/useSillytavern';
import type { AppSettings } from '../../sillytavern/types';

defineEmits(['close']);

const { settings, presets, updateSettings } = useSillytavern();

const localSettings = ref<AppSettings | null>(null);
const availableModels = ref<string[]>([]);
const isFetchingModels = ref(false);

const fetchModels = async () => {
  if (!localSettings.value) return;
  const baseUrl = localSettings.value.api.baseUrl;
  const apiKey = localSettings.value.api.apiKey;

  if (!baseUrl) {
    alert('请先填写 API Base URL');
    return;
  }

  isFetchingModels.value = true;
  try {
    const url = baseUrl.endsWith('/v1') ? baseUrl + '/models' : baseUrl + '/v1/models';

    // 如果没有填 API Key，也允许尝试获取（有些代理站不需要鉴权）
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers
    });

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

    const data = await response.json();

    // 兼容多种返回格式
    let modelsList = [];
    if (data && data.data && Array.isArray(data.data)) {
      modelsList = data.data;
    } else if (Array.isArray(data)) {
      modelsList = data;
    }

    if (modelsList.length > 0) {
      availableModels.value = modelsList.map((m: any) => m.id || m.name || m);
      if (availableModels.value.length > 0) {
        // 如果当前模型不在列表里，默认选第一个
        if (!availableModels.value.includes(localSettings.value.api.model)) {
          localSettings.value.api.model = availableModels.value[0];
        }
      } else {
        alert('获取到了数据，但未能解析出模型列表');
      }
    } else {
      throw new Error('返回的数据格式不符合标准，或者模型列表为空');
    }
  } catch (error) {
    console.error('获取模型失败:', error);
    alert('获取模型失败: ' + String(error));
  } finally {
    isFetchingModels.value = false;
  }
};

// Watch settings value instead of just onMounted because it might be fetched asynchronously
watch(settings, (newSettings) => {
  if (newSettings) {
    localSettings.value = JSON.parse(JSON.stringify(newSettings));
  }
}, { immediate: true });

const save = async () => {
  if (localSettings.value) {
    await updateSettings(localSettings.value);
    alert('设置已保存');
  }
};

const toggleApiMode = (e: Event) => {
  if (!localSettings.value) return;
  const target = e.target as HTMLInputElement;
  localSettings.value.apiMode = target.checked ? 'dual' : 'single';
};
</script>

<style scoped>
.settings-modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10000;
}

.settings-modal-content {
  background: #1a1a1a;
  border: 1px solid #333;
  width: 600px;
  max-height: 90vh;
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

.modal-header h2 { margin: 0; font-size: 1.2rem; }
.close-btn { background: none; border: none; color: #888; font-size: 1.5rem; cursor: pointer; }
.close-btn:hover { color: #fff; }

.modal-body {
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 25px;
}

.section {
  background: #222;
  padding: 20px;
  border-radius: 6px;
  border: 1px solid #333;
}

.section h3 {
  margin-top: 0;
  margin-bottom: 15px;
  font-size: 1rem;
  color: #88c0d0;
  border-bottom: 1px solid #333;
  padding-bottom: 8px;
}

.field-group {
  display: flex;
  gap: 15px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 15px;
  flex: 1;
}

.field:last-child { margin-bottom: 0; }

.field label {
  font-size: 0.85rem;
  color: #aaa;
}

.field input, .field select {
  background: #111;
  border: 1px solid #444;
  color: #eee;
  padding: 10px;
  border-radius: 4px;
  font-family: inherit;
}

.field input:focus, .field select:focus {
  outline: none;
  border-color: #88c0d0;
}

.model-input-group {
  display: flex;
  gap: 10px;
}

.model-input-group input {
  flex: 1;
}

.fetch-models-btn {
  background: #2b3a4a;
  border: 1px solid #3a5a7a;
  color: #fff;
  padding: 0 15px;
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
}

.fetch-models-btn:hover:not(:disabled) {
  background: #3a5a7a;
}

.fetch-models-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.model-select {
  margin-top: 8px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  color: #ccc;
}

.mb-2 { margin-bottom: 10px; }

.sub-fields {
  margin-top: 15px;
  padding-left: 15px;
  border-left: 2px solid #444;
}

.modal-footer {
  padding: 15px 20px;
  border-top: 1px solid #333;
  background: #111;
  display: flex;
  justify-content: flex-end;
  border-radius: 0 0 8px 8px;
}

.save-btn {
  background: #3a5a7a;
  border: 1px solid #4a6a8a;
  color: #fff;
  padding: 8px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
}

.save-btn:hover {
  background: #4a6a8a;
}
</style>
