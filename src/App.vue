<template>
  <div id="game-container" :class="{ 'hide-ui': uiHidden }">
    <!-- 0. 全局流光边框特效 (全新改版：明显、炫彩、流动的跑马灯效果) -->
    <div class="global-glow-border"></div>
    <div class="global-glow-shadow"></div>

    <!-- 1. 背景层 (Dark Vignette Background) -->
    <div class="background-layer">
      <!-- 增加细微网格纹理，避免纯黑无聊 -->
      <div class="bg-image"></div>
      <div class="vignette"></div>
    </div>

    <!-- 2. 地图视图 (核心交互重点) -->
    <Transition name="fade">
      <MapSystem v-show="currentView === 'map'" @close="currentView = 'vn'" />
    </Transition>

    <!-- 3. VN 对话层 (Classic Visual Novel Layout) -->
    <Transition name="fade">
      <div v-show="currentView === 'vn'" class="vn-layer">
        <!-- 对话渐变遮罩框 -->
        <div class="dialogue-vignette">
          <div class="dialogue-content">
            <div class="character-name">{{ currentDialog.name }}</div>
            <div class="dialogue-text">
              <!-- 打字机特效由内部控制，这里做简化 -->
              <p>{{ currentDialog.text }}</p>
            </div>
          </div>

          <!-- 右下角交互菜单 -->
          <div class="interactive-menu">
            <button class="menu-btn glitch-hover" @click="currentView = 'map'">[ MAP ]</button>
            <button class="menu-btn glitch-hover" @click="stModals.chat = true">[ CHAT ({{ chats.length }}) ]</button>
            <button class="menu-btn glitch-hover" @click="openModal('log')">[ LOG ]</button>
            <button class="menu-btn glitch-hover" @click="openModal('save')">[ SAVE ]</button>
            <button class="menu-btn glitch-hover" @click="openModal('load')">[ LOAD ]</button>
            <button class="menu-btn glitch-hover" @click="openModal('config')">[ SYSTEM ]</button>
            <button class="menu-btn glitch-hover" @click="toggleUI">[ HIDE ]</button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 恢复UI的隐形层 -->
    <div v-if="uiHidden" class="restore-ui-layer" @click="toggleUI">
      <span class="restore-hint">点击任意处恢复界面</span>
    </div>

    <!-- 4. 模态框与通知系统 -->
    <Transition name="modal-fade">
      <GameModal v-if="activeModal" :title="modalTitle" @close="activeModal = null">
        <!-- 根据 activeModal 渲染不同内容 -->
        <div v-if="activeModal === 'log'" class="placeholder-content">
          <p class="old-log">阿伟：村子里安静得可怕...</p>
          <p class="old-log">阿伟：空气中有一股淡淡的血腥味。</p>
          <p class="old-log text-red">未知的嗡鸣声在山谷中回荡...</p>
        </div>
        <div v-if="activeModal === 'save'" class="placeholder-content">
          <div class="save-slot empty">空白存档</div>
          <div class="save-slot empty">空白存档</div>
        </div>
        <div v-if="activeModal === 'load'" class="placeholder-content">
          <div class="save-slot">存档 1: 青石桥的黄昏 - 01:23:45</div>
        </div>
        <div v-if="activeModal === 'config'" class="placeholder-content">
          <!-- 这里我们将原有的设置换为SillyTavern的全局管理按钮 -->
          <div class="st-config-menu">
            <button @click="stModals.settings = true">系统设置 (Settings)</button>
            <button @click="stModals.presets = true">预设管理 (Presets)</button>
            <button @click="stModals.lorebooks = true">世界书 (Lorebooks)</button>
          </div>
        </div>
      </GameModal>
    </Transition>

    <!-- 5. SillyTavern 核心组件 -->
    <ChatModal v-if="stModals.chat" @close="stModals.chat = false" />
    <SettingsModal v-if="stModals.settings" @close="stModals.settings = false" />
    <PresetModal v-if="stModals.presets" @close="stModals.presets = false" />
    <LorebookModal v-if="stModals.lorebooks" @close="stModals.lorebooks = false" />

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import MapSystem from './components/MapSystem.vue'
import GameModal from './components/GameModal.vue'

// 引入 SillyTavern 组件
import ChatModal from './components/SillyTavern/ChatModal.vue'
import SettingsModal from './components/SillyTavern/SettingsModal.vue'
import PresetModal from './components/SillyTavern/PresetModal.vue'
import LorebookModal from './components/SillyTavern/LorebookModal.vue'
import { useSillytavern } from './composables/useSillytavern'

const { chats, loadAll } = useSillytavern()

onMounted(() => {
  loadAll();
})

const currentView = ref<'vn' | 'map'>('vn')
const uiHidden = ref(false)
const activeModal = ref<string | null>(null)

// SillyTavern UI 状态
const stModals = reactive({
  chat: false,
  settings: false,
  presets: false,
  lorebooks: false
})

// 临时测试文本
const currentDialog = ref({
  name: '阿伟',
  text: '终于回来了... 可是，为什么连一声狗叫都没有？这可是傍晚，大家都去哪了？'
})

const modalTitle = ref('')

const openModal = (type: string) => {
  activeModal.value = type
  switch (type) {
    case 'log': modalTitle.value = '调查记录'; break;
    case 'save': modalTitle.value = '保存记忆'; break;
    case 'load': modalTitle.value = '唤醒记忆'; break;
    case 'config': modalTitle.value = '系统设置'; break;
  }
}

const toggleUI = () => {
  uiHidden.value = !uiHidden.value
}
</script>

<style scoped>
#game-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

/* 0. 全局炫彩流光边框 (核心改进：旋转角度渐变+遮罩掏空) */
.global-glow-border {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  pointer-events: none;
  z-index: 9999;
  padding: 23px; /* 边框厚度，根据要求增加20像素变得非常粗犷炫彩 */
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  overflow: hidden;
}

.global-glow-border::before {
  content: '';
  position: absolute;
  top: -50%; left: -50%; width: 200%; height: 200%;
  /* 结合暗黑写实与高级故障感的五彩流光：血红 + 赛博青/紫交替，非常显眼 */
  background: conic-gradient(
    transparent 0%,
    rgba(255,0,0,0.2) 5%,
    #ff0000 10%,
    #ff0055 13%,
    #00e5ff 16%,
    #ff0000 20%,
    transparent 30%,
    transparent 50%,
    rgba(255,0,0,0.2) 55%,
    #ff0000 60%,
    #9d00ff 63%,
    #ff0055 66%,
    #ff0000 70%,
    transparent 80%
  );
  animation: rotateLight 4s linear infinite;
}

@keyframes rotateLight {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.global-glow-shadow {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  pointer-events: none;
  z-index: 9998;
  /* 屏幕内部的环境氛围光，以及一个非常微弱的常驻底框 */
  box-shadow: inset 0 0 30px rgba(255, 0, 0, 0.15), inset 0 0 10px rgba(0, 229, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
}


/* 1. 背景层 */
.background-layer {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 0;
}
.bg-image {
  width: 100%; height: 100%;
  background-color: #070709;
  /* 添加微弱的网格和深红中心微光，让背景不至于绝对死黑 */
  background-image:
    radial-gradient(circle at center, rgba(138,3,3,0.15) 0%, transparent 60%),
    linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px);
  background-size: 100% 100%, 40px 40px, 40px 40px;
}
.vignette {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: radial-gradient(circle, transparent 40%, rgba(0,0,0,0.9) 100%);
  pointer-events: none;
}

/* 3. 对话层 */
.vn-layer {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.dialogue-vignette {
  width: 100%;
  height: 35vh; /* 占底部35% */
  background: linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.7) 60%, transparent 100%);
  display: flex;
  position: relative;
}

.dialogue-content {
  flex: 1;
  padding: 0 10vw;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding-bottom: 5vh;
}

.character-name {
  font-family: var(--font-serif);
  font-size: 1.8rem;
  color: var(--color-text-name);
  margin-bottom: 1rem;
  letter-spacing: 2px;
  text-shadow: 0 0 10px rgba(187, 51, 51, 0.5);
  border-left: 3px solid var(--color-blood-primary);
  padding-left: 10px;
}

.dialogue-text p {
  font-family: var(--font-serif);
  font-size: 1.4rem;
  line-height: 1.8;
  color: var(--color-text-main);
  margin: 0;
  text-shadow: 1px 1px 3px rgba(0,0,0,0.8);
}

.interactive-menu {
  position: absolute;
  right: 5vw;
  bottom: 5vh;
  display: flex;
  gap: 15px;
}

.menu-btn {
  background: transparent;
  border: none;
  color: var(--color-text-muted);
  font-family: var(--font-sans);
  font-size: 0.9rem;
  letter-spacing: 1px;
  cursor: pointer;
  transition: var(--transition-fast);
  padding: 5px;
}

/* 隐藏UI状态 */
.hide-ui .vn-layer {
  opacity: 0;
  pointer-events: none;
}

.restore-ui-layer {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 999;
  cursor: pointer;
}
.restore-hint {
  position: absolute;
  bottom: 20px;
  right: 20px;
  color: rgba(255,255,255,0.2);
  font-size: 0.8rem;
}

/* Vue Transitions */
.fade-enter-active, .fade-leave-active { transition: opacity 0.5s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.modal-fade-enter-active, .modal-fade-leave-active { transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1); }
.modal-fade-enter-from, .modal-fade-leave-to { opacity: 0; transform: scale(0.98); }

/* 模态框内部占位样式 */
.placeholder-content { padding: 10px 0; }
.old-log { font-family: var(--font-serif); margin-bottom: 10px; color: #aaa;}
.text-red { color: var(--color-blood-text); }
.save-slot { padding: 15px; border: 1px solid #333; margin-bottom: 10px; cursor: pointer; transition: all 0.2s;}
.save-slot:hover { border-color: var(--color-blood-primary); background: rgba(138,3,3,0.1); }
.save-slot.empty { color: #555; border-style: dashed; }
.setting-row { display: flex; justify-content: space-between; margin-bottom: 15px; }

/* ST Config Menu */
.st-config-menu {
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 10px;
}

.st-config-menu button {
  background: transparent;
  border: 1px solid #444;
  color: #ccc;
  padding: 15px;
  font-family: var(--font-serif);
  font-size: 1.1rem;
  letter-spacing: 2px;
  cursor: pointer;
  transition: all 0.3s;
}

.st-config-menu button:hover {
  background: rgba(138,3,3,0.2);
  border-color: var(--color-blood-primary);
  color: #fff;
}
</style>
