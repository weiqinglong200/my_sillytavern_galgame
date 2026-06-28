<template>
  <div class="modal-backdrop" @click="$emit('close')">
    <div class="modal-box" @click.stop>
      <div class="modal-header">
        <h2 class="glitch-text" :data-text="title">{{ title }}</h2>
        <button class="close-btn" @click="$emit('close')">
          <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
      <div class="modal-body">
        <slot></slot>
      </div>
      <!-- 装饰性破损边角 -->
      <div class="corner top-left"></div>
      <div class="corner bottom-right"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
}>()
defineEmits(['close'])
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-box {
  background: var(--color-bg-panel);
  border: 1px solid #333;
  width: 600px;
  max-width: 90vw;
  max-height: 80vh;
  padding: 30px;
  position: relative;
  box-shadow: 0 10px 40px rgba(0,0,0,0.8), inset 0 0 20px rgba(0,0,0,0.5);
  display: flex;
  flex-direction: column;
}

/* 装饰角 */
.corner {
  position: absolute;
  width: 15px; height: 15px;
  border: 1px solid var(--color-blood-primary);
}
.top-left { top: -1px; left: -1px; border-right: none; border-bottom: none; }
.bottom-right { bottom: -1px; right: -1px; border-left: none; border-top: none; }

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
  border-bottom: 1px solid #222;
  padding-bottom: 15px;
}

.modal-header h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.5rem;
  font-weight: 300;
  letter-spacing: 2px;
  color: #ccc;
  position: relative;
}

/* 纯CSS Glitch效果用于标题 */
.glitch-text::before, .glitch-text::after {
  content: attr(data-text);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: var(--color-bg-panel);
  opacity: 0;
}

.close-btn {
  background: transparent;
  border: none;
  color: #666;
  cursor: pointer;
  padding: 5px;
  transition: color var(--transition-fast);
}
.close-btn:hover {
  color: var(--color-blood-text);
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  font-family: var(--font-sans);
  color: #aaa;
}
</style>
