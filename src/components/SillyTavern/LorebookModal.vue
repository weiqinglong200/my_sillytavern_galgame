<template>
  <div class="lorebook-modal-overlay" @click.self="$emit('close')">
    <div class="lorebook-modal-content" v-if="!editingBook">
      <div class="modal-header">
        <h2>世界书管理 (Lorebooks)</h2>
        <button @click="$emit('close')" class="close-btn">×</button>
      </div>

      <div class="modal-body">
        <div v-if="lorebooks.length > 0" class="list">
          <div v-for="book in lorebooks" :key="book.id" class="book-card">
            <div class="book-info">
              <h3>{{ book.name }}</h3>
              <p>{{ book.description || '无描述' }}</p>
              <span class="count">条目数: {{ book.entries.length }}</span>
            </div>
            <div class="book-actions">
              <button class="edit-btn" @click="editBook(book)">编辑内容</button>
              <button class="delete-btn" @click="deleteBook(book.id)">删除</button>
            </div>
          </div>
        </div>
        <div v-else style="flex: 1; display: flex; align-items: center; justify-content: center; color: #666;">
          还没有创建任何世界书
        </div>

        <div class="actions-bar">
          <button class="create-btn" @click="createNewBook">新建世界书</button>
        </div>
      </div>
    </div>

    <LorebookEditor v-else :book="editingBook" @close="editingBook = null" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useSillytavern } from '../../composables/useSillytavern';
import type { Lorebook } from '../../sillytavern/types';
import LorebookEditor from './LorebookEditor.vue';

defineEmits(['close']);

const { lorebooks, saveLorebook, deleteLorebook } = useSillytavern();

const editingBook = ref<Lorebook | null>(null);

const createNewBook = async () => {
  const name = prompt('输入新世界书名称:');
  if (!name) return;

  const newBook: Lorebook = {
    id: crypto.randomUUID(),
    name,
    description: '',
    recursiveScanning: true,
    caseSensitive: false,
    matchWholeWords: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    entries: []
  };
  await saveLorebook(newBook);
};

const editBook = (book: Lorebook) => {
  editingBook.value = book;
};

const deleteBook = async (id: string) => {
  if (confirm('确定删除这本世界书吗？')) {
    await deleteLorebook(id);
  }
};
</script>

<style scoped>
.lorebook-modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10000;
}

.lorebook-modal-content {
  background: #1a1a1a;
  border: 1px solid #333;
  width: 800px;
  max-height: 80vh;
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
  gap: 20px;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.book-card {
  background: #222;
  border: 1px solid #444;
  padding: 15px;
  border-radius: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.book-info h3 {
  margin: 0 0 5px 0;
  color: #88c0d0;
}

.book-info p {
  margin: 0 0 10px 0;
  color: #999;
  font-size: 0.9rem;
}

.count {
  font-size: 0.8rem;
  color: #a3be8c;
  background: #111;
  padding: 3px 8px;
  border-radius: 12px;
}

.book-actions {
  display: flex;
  gap: 10px;
}

.edit-btn {
  background: #3a5a7a;
  border: 1px solid #4a6a8a;
  color: #fff;
  padding: 6px 15px;
  border-radius: 4px;
  cursor: pointer;
}
.edit-btn:hover { background: #4a6a8a; }

.delete-btn {
  background: transparent;
  border: 1px solid #ff4444;
  color: #ff4444;
  padding: 6px 15px;
  border-radius: 4px;
  cursor: pointer;
}
.delete-btn:hover { background: rgba(255, 0, 0, 0.1); }

.actions-bar {
  display: flex;
  justify-content: flex-end;
  border-top: 1px dashed #444;
  padding-top: 15px;
}

.create-btn {
  background: transparent;
  border: 1px dashed #88c0d0;
  color: #88c0d0;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
}
.create-btn:hover {
  background: rgba(136, 192, 208, 0.1);
}
</style>
