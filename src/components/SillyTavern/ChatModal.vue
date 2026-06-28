<template>
  <div class="chat-modal-overlay" @click.self="$emit('close')">
    <div class="chat-modal-content">
      <div class="chat-modal-header">
        <h2>对话管理</h2>
        <button @click="$emit('close')" class="close-btn">×</button>
      </div>

      <div class="chat-modal-body">
        <div class="sidebar">
          <button class="new-chat-btn" @click="handleCreateChat">新建对话</button>

          <div v-if="chats.length > 0" class="chat-list">
            <div
              v-for="chat in chats"
              :key="chat.id"
              class="chat-item"
              :class="{ active: activeChatId === chat.id }"
              @click="loadChat(chat.id)"
            >
              <span class="chat-name">{{ chat.name }}</span>
              <button class="delete-btn" @click.stop="deleteChat(chat.id)">删除</button>
            </div>
          </div>
          <div v-else style="padding: 20px; color: #666; text-align: center; font-size: 0.9rem;">
            暂无聊天记录
          </div>
        </div>

        <div class="main-content">
          <div v-if="activeChat" class="chat-view">
            <VariablePanel />
            <Chat />
          </div>
          <div v-else class="empty-state">
            <p>请选择一个对话或新建对话</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSillytavern } from '../../composables/useSillytavern';
import Chat from './Chat.vue';
import VariablePanel from './VariablePanel.vue';

defineEmits(['close']);

const { chats, activeChat, activeChatId, createChat, loadChat, deleteChat } = useSillytavern();

const handleCreateChat = async () => {
  await createChat();
};
</script>

<style scoped>
.chat-modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10000;
}

.chat-modal-content {
  background: #1a1a1a;
  border: 1px solid #333;
  width: 90vw;
  height: 90vh;
  display: flex;
  flex-direction: column;
  color: #eee;
}

.chat-modal-header {
  padding: 15px 20px;
  border-bottom: 1px solid #333;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #111;
}

.chat-modal-header h2 {
  margin: 0;
  font-family: var(--font-serif, serif);
  font-size: 1.2rem;
}

.close-btn {
  background: none;
  border: none;
  color: #888;
  font-size: 1.5rem;
  cursor: pointer;
}

.close-btn:hover {
  color: #fff;
}

.chat-modal-body {
  display: flex;
  flex: 1;
  overflow: hidden;
  height: 100%; /* 确保它有明确高度 */
  min-height: 0;
}

.sidebar {
  width: 250px;
  border-right: 1px solid #333;
  display: flex;
  flex-direction: column;
  background: #141414;
  height: 100%; /* 让侧边栏撑满高度 */
}

.new-chat-btn {
  margin: 15px;
  padding: 10px;
  background: #2a2a2a;
  border: 1px solid #444;
  color: #ccc;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.new-chat-btn:hover {
  background: #333;
  color: #fff;
}

.chat-list {
  flex: 1;
  overflow-y: auto;
  padding: 0 10px 10px;
}

.chat-item {
  padding: 10px;
  margin-bottom: 5px;
  background: #1e1e1e;
  border: 1px solid transparent;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 4px;
}

.chat-item:hover {
  background: #252525;
}

.chat-item.active {
  border-color: #555;
  background: #2a2a2a;
}

.chat-name {
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 150px;
}

.delete-btn {
  background: none;
  border: none;
  color: #666;
  font-size: 0.8rem;
  cursor: pointer;
  padding: 2px 5px;
}

.delete-btn:hover {
  color: #ff4444;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100%; /* 必须加明确高度限制 */
}

.chat-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100%; /* 撑满剩余高度 */
  min-height: 0;
}

.empty-state {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  color: #666;
}
</style>
