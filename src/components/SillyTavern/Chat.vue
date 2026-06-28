<template>
  <div v-if="activeChat" class="chat-container">
    <div class="messages" ref="messagesRef">
      <div v-if="!activeChat.messages || activeChat.messages.length === 0" class="empty-messages">
        目前没有聊天记录。在下方输入框打字发送，开始对话吧！
      </div>
      <div
        v-for="msg in activeChat.messages"
        :key="msg.id"
        class="message"
        :class="msg.role"
      >
        <div v-if="editingId === msg.id" class="edit-row">
          <textarea v-model="editDraft" class="edit-input" rows="3"></textarea>
          <div class="edit-actions">
            <button @click="confirmEdit">重新生成</button>
            <button @click="cancelEdit">取消</button>
          </div>
        </div>
        <div v-else class="message-content-wrapper">
          <div class="bubble">
            <!-- 简单渲染，实际项目可能需要 markdown 渲染器 -->
            {{ msg.content }}
          </div>
          <div class="msg-actions">
            <button v-if="msg.role === 'user'" @click="startEdit(msg)">编辑并重新生成</button>
            <button @click="deleteMessagesFrom(msg.id)">删除后续</button>
            <button @click="branchFromMessage(msg.id)">从此分支</button>
          </div>
        </div>
      </div>
    </div>

    <div class="input-bar">
      <textarea
        v-model="input"
        @keydown.enter.prevent="handleSend"
        :disabled="isSending"
        placeholder="输入消息... (Enter发送, Shift+Enter换行)"
        rows="3"
      ></textarea>
      <button @click="handleSendClick" :disabled="isSending || !input.trim()">
        {{ isSending ? '发送中...' : '发送' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { useSillytavern } from '../../composables/useSillytavern';

const { activeChat, isSending, sendMessage, editMessage, deleteMessagesFrom, branchFromMessage } = useSillytavern();

const input = ref('');
const editingId = ref<string | null>(null);
const editDraft = ref('');
const messagesRef = ref<HTMLElement | null>(null);

// 自动滚动到底部
watch(() => activeChat.value?.messages.length, async () => {
  await nextTick();
  if (messagesRef.value) {
    messagesRef.value.scrollTop = messagesRef.value.scrollHeight;
  }
});

const handleSendClick = async () => {
  if (!input.value.trim() || isSending.value) return;
  const content = input.value;
  input.value = ''; // 提前清空提升体验
  await sendMessage(content);
};

const handleSend = async (e?: KeyboardEvent) => {
  if (e && e.shiftKey) return; // Shift+Enter 允许换行

  if (!input.value.trim() || isSending.value) return;
  const content = input.value;
  input.value = ''; // 提前清空提升体验
  await sendMessage(content);
};

const startEdit = (msg: { id: string; content: string }) => {
  editingId.value = msg.id;
  editDraft.value = msg.content;
};

const cancelEdit = () => {
  editingId.value = null;
  editDraft.value = '';
};

const confirmEdit = async () => {
  if (!editingId.value || !editDraft.value.trim()) return;
  await editMessage(editingId.value, editDraft.value);
  editingId.value = null;
  editDraft.value = '';
};
</script>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background: #181818;
  overflow: hidden;
}

.messages {
  flex: 1 1 0; /* 这里的 1 1 0 是关键，防止子元素溢出撑破父元素 */
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.empty-messages {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  font-size: 0.95rem;
}

.message {
  display: flex;
  flex-direction: column;
  max-width: 80%;
}

.message.user {
  align-self: flex-end;
}

.message.assistant {
  align-self: flex-start;
}

.message-content-wrapper {
  display: flex;
  flex-direction: column;
}

.message.user .message-content-wrapper {
  align-items: flex-end;
}

.message.assistant .message-content-wrapper {
  align-items: flex-start;
}

.bubble {
  padding: 12px 16px;
  border-radius: 8px;
  line-height: 1.5;
  white-space: pre-wrap;
  font-size: 0.95rem;
}

.message.user .bubble {
  background: #2b3a4a;
  color: #e0e0e0;
  border-bottom-right-radius: 2px;
}

.message.assistant .bubble {
  background: #252525;
  color: #ccc;
  border: 1px solid #333;
  border-bottom-left-radius: 2px;
}

.msg-actions {
  display: flex;
  gap: 8px;
  margin-top: 5px;
  opacity: 0;
  transition: opacity 0.2s;
}

.message:hover .msg-actions {
  opacity: 1;
}

.msg-actions button {
  background: none;
  border: none;
  color: #666;
  font-size: 0.75rem;
  cursor: pointer;
  padding: 2px 5px;
}

.msg-actions button:hover {
  color: #aaa;
  background: #333;
  border-radius: 3px;
}

.edit-row {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: #222;
  padding: 15px;
  border-radius: 8px;
  border: 1px solid #444;
}

.edit-input {
  width: 100%;
  background: #111;
  color: #eee;
  border: 1px solid #444;
  padding: 10px;
  border-radius: 4px;
  font-family: inherit;
  resize: vertical;
}

.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.edit-actions button {
  padding: 6px 12px;
  background: #333;
  border: 1px solid #555;
  color: #eee;
  cursor: pointer;
  border-radius: 4px;
}

.edit-actions button:hover {
  background: #444;
}

.input-bar {
  padding: 15px;
  background: #111;
  border: 10px solid red; /* 为你特意标红的 10px 边框 */
  display: flex;
  gap: 10px;
}

.input-bar textarea {
  flex: 1;
  background: #222;
  border: 1px solid #444;
  color: #eee;
  padding: 10px;
  border-radius: 4px;
  resize: none;
  font-family: inherit;
  line-height: 1.5;
}

.input-bar textarea:focus {
  outline: none;
  border-color: #666;
}

.input-bar button {
  padding: 0 20px;
  background: #3a2a2a;
  border: 1px solid #555;
  color: #fff;
  cursor: pointer;
  border-radius: 4px;
  font-weight: bold;
}

.input-bar button:hover:not(:disabled) {
  background: #4a3a3a;
}

.input-bar button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
