<template>
  <div class="map-container">
    <div class="map-header">
      <h1 class="glitch-text" data-text="青 石 村 及 周 边">青 石 村 及 周 边</h1>
      <button class="close-map-btn" @click="$emit('close')">
        <svg viewBox="0 0 24 24" width="32" height="32" stroke="currentColor" stroke-width="1" fill="none">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>

    <div class="map-viewport">
      <!-- SVG连线层，用于连接节点 -->
      <svg class="map-lines" width="100%" height="100%">
        <defs>
          <filter id="blood-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
        <!-- 连线路径 (简单示意) -->
        <line x1="15%" y1="80%" x2="25%" y2="65%" class="path-line" />
        <line x1="25%" y1="65%" x2="40%" y2="70%" class="path-line" />
        <line x1="25%" y1="65%" x2="20%" y2="45%" class="path-line" />
        <line x1="40%" y1="70%" x2="55%" y2="50%" class="path-line" />
        <line x1="20%" y1="45%" x2="45%" y2="30%" class="path-line" />
        <line x1="55%" y1="50%" x2="75%" y2="55%" class="path-line" />
        <line x1="45%" y1="30%" x2="70%" y2="20%" class="path-line danger-path" />
        <line x1="75%" y1="55%" x2="85%" y2="35%" class="path-line danger-path" />
        <line x1="70%" y1="20%" x2="90%" y2="15%" class="path-line core-path" />
        <line x1="85%" y1="35%" x2="90%" y2="15%" class="path-line core-path" />
      </svg>

      <!-- 节点渲染 -->
      <div v-for="node in mapNodes" :key="node.id"
           class="map-node"
           :class="[`zone-${node.zone}`, { 'is-hovered': hoveredNode === node.id }]"
           :style="{ left: node.x, top: node.y }"
           @mouseenter="hoveredNode = node.id"
           @mouseleave="hoveredNode = null"
           @click="handleNodeClick(node)">

        <div class="node-icon">
          <!-- 危险区域使用特定图标，安全区使用圆形 -->
          <div class="inner-circle"></div>
          <div class="pulse-ring" v-if="node.zone === 'core' || node.zone === 'death'"></div>
        </div>
        <div class="node-label">{{ node.name }}</div>

        <!-- 悬停信息面板 -->
        <Transition name="fade-fast">
          <div v-if="hoveredNode === node.id" class="node-tooltip">
            <h3>{{ node.name }}</h3>
            <p class="desc">{{ node.desc }}</p>
            <div class="status" v-if="node.status"><span class="label">状态:</span> {{ node.status }}</div>
          </div>
        </Transition>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineEmits(['close'])

const hoveredNode = ref<string | null>(null)

// 节点数据结构设计
interface MapNode {
  id: string
  name: string
  zone: 'safe' | 'farm' | 'forest' | 'danger' | 'core' | 'death'
  x: string
  y: string
  desc: string
  status?: string
}

const mapNodes = ref<MapNode[]>([
  // 一、村口区域 (左下)
  { id: 'bridge', name: '青石桥', zone: 'safe', x: '15%', y: '80%', desc: '进入村庄的唯一通道，傍晚时分没人敢靠近。', status: '死寂' },
  { id: 'committee', name: '村委会', zone: 'safe', x: '25%', y: '65%', desc: '村里最大的建筑，现在的临时指挥点，保存着失踪名单。', status: '封锁' },

  // 二、生活区 (偏下中)
  { id: 'street', name: '老街', zone: 'safe', x: '40%', y: '70%', desc: '长度不到300米的商业街，下午五点就全部关门。' },
  { id: 'shop', name: '王婶杂货铺', zone: 'safe', x: '38%', y: '60%', desc: '消息最灵通的地方，什么都卖。' },
  { id: 'school', name: '废弃小学', zone: 'safe', x: '50%', y: '75%', desc: '十年前停用，无人管理，目前作为临时据点。' },

  // 三、农田区域 (偏左上)
  { id: 'farm', name: '稻田区', zone: 'farm', x: '20%', y: '45%', desc: '白天正常，夜晚异常安静。最近常发现没有伤口的家禽残骸。' },
  { id: 'waterwheel', name: '老水车', zone: 'farm', x: '12%', y: '35%', desc: '废弃的百年水车，夜晚常听见嗡嗡声。', status: '侦察区' },

  // 四、山脚区域 (中上)
  { id: 'shrine', name: '土地庙', zone: 'forest', x: '45%', y: '30%', desc: '香火暴增的小庙，墙上贴满了失踪者的照片，气氛压抑。' },
  { id: 'cabin', name: '猎人小屋', zone: 'forest', x: '55%', y: '50%', desc: '废弃的木屋，里面有一些旧捕兽夹和零件。', status: '可探索' },

  // 五、外围林区 (右中)
  { id: 'trail', name: '老猎道', zone: 'danger', x: '75%', y: '55%', desc: '树林密集，容易迷路，地面经常出现大量动物白骨。', status: '极度危险' },
  { id: 'dead_trees', name: '枯树坡', zone: 'danger', x: '65%', y: '40%', desc: '大片死亡树林，树干布满密密麻麻类似虫蛀的小孔。' },

  // 六、核心恐怖区域 (右上)
  { id: 'reservoir', name: '黑水水库', zone: 'core', x: '70%', y: '20%', desc: '常年起雾，能见度极低。散落着警车残骸和白骨，但没有尸体。' },
  { id: 'mine', name: '废弃矿洞', zone: 'core', x: '85%', y: '35%', desc: '几十年前关闭的极深矿洞，内部复杂。小偷死亡的地点。', status: '巢穴边缘' },

  // 七、死亡禁区 (最右上角)
  { id: 'blood_forest', name: '血树林', zone: 'death', x: '80%', y: '10%', desc: '树皮呈暗红色，地面覆盖大量虫卵，空气中始终有振翅声。' },
  { id: 'nest', name: '母巢区', zone: 'death', x: '90%', y: '25%', desc: '数十万只蚊虫活动的繁殖中心，地面像活着一样蠕动。', status: '禁区' },
  { id: 'relic_pit', name: '遗物坑', zone: 'death', x: '95%', y: '10%', desc: '故事核心区域。上古遗物所在地，异变的源头。', status: '感染源头' },
])

const handleNodeClick = (node: MapNode) => {
  // 这里可以触发进入具体地点的逻辑或打开地点详情模态框
  console.log('Navigate to:', node.name)
}
</script>

<style scoped>
.map-container {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  /* 这里的背景只做简单黑底透视，因为现在流光和网格已放在最外层 App.vue 中 */
  background-color: transparent;
  z-index: 20;
  overflow: hidden;
}

.map-header {
  position: absolute;
  top: 30px;
  left: 40px;
  right: 40px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 30;
}

.map-header h1 {
  font-family: var(--font-serif);
  font-size: 2rem;
  color: #888;
  letter-spacing: 5px;
  margin: 0;
}

.close-map-btn {
  background: transparent;
  border: none;
  color: #666;
  cursor: pointer;
  transition: all 0.3s;
}
.close-map-btn:hover {
  color: #ccc;
  transform: scale(1.1) rotate(90deg);
}

.map-viewport {
  position: relative;
  width: 100%;
  height: 100%;
}

.map-lines {
  position: absolute;
  top: 0; left: 0;
  pointer-events: none;
}
.path-line {
  stroke: rgba(255, 255, 255, 0.15);
  stroke-width: 1.5;
  stroke-dasharray: 4 4;
}
.danger-path {
  stroke: rgba(138, 3, 3, 0.4);
}
.core-path {
  stroke: rgba(200, 10, 10, 0.8);
  stroke-dasharray: none;
  filter: url(#blood-glow);
}

.map-node {
  position: absolute;
  transform: translate(-50%, -50%); /* 居中对齐 */
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 22;
}

.node-icon {
  width: 12px; height: 12px;
  border-radius: 50%;
  background: #555;
  position: relative;
  transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  box-shadow: 0 0 10px rgba(0,0,0,0.8);
}
.inner-circle {
  position: absolute;
  top: 2px; left: 2px; right: 2px; bottom: 2px;
  background: #222;
  border-radius: 50%;
}

.zone-danger .node-icon { background: #884444; }
.zone-core .node-icon { background: var(--color-blood-primary); }
.zone-death .node-icon {
  background: #ff0000;
  box-shadow: 0 0 15px rgba(255,0,0,0.6);
}

.pulse-ring {
  position: absolute;
  top: -50%; left: -50%; width: 200%; height: 200%;
  border-radius: 50%;
  border: 1px solid var(--color-blood-primary);
  animation: ripple 2s linear infinite;
  opacity: 0;
}
.zone-death .pulse-ring { border-color: red; animation-duration: 1s; }

@keyframes ripple {
  0% { transform: scale(0.5); opacity: 1; }
  100% { transform: scale(2); opacity: 0; }
}

.node-label {
  margin-top: 8px;
  font-family: var(--font-serif);
  font-size: 0.85rem;
  color: #888;
  text-shadow: 1px 1px 2px #000;
  transition: all 0.3s;
  white-space: nowrap;
}

.map-node.is-hovered .node-icon {
  transform: scale(1.5);
  background: #fff;
}
.map-node.is-hovered.zone-core .node-icon,
.map-node.is-hovered.zone-death .node-icon {
  background: #ff4d4d;
}
.map-node.is-hovered .node-label {
  color: #fff;
  text-shadow: 0 0 5px rgba(255,255,255,0.5);
}

/* 工具提示 Tooltip */
.node-tooltip {
  position: absolute;
  top: 100%;
  margin-top: 15px;
  width: 220px;
  background: rgba(10, 10, 10, 0.95);
  border: 1px solid #333;
  padding: 12px;
  pointer-events: none;
  box-shadow: 0 10px 20px rgba(0,0,0,0.8);
  border-left: 2px solid #555;
  z-index: 100;
}

.zone-danger .node-tooltip { border-left-color: #884444; }
.zone-core .node-tooltip { border-left-color: var(--color-blood-primary); }
.zone-death .node-tooltip { border-left-color: #ff0000; background: rgba(20, 5, 5, 0.95);}

.node-tooltip h3 {
  margin: 0 0 8px 0;
  font-family: var(--font-serif);
  font-size: 1.1rem;
  color: #ccc;
}
.zone-death .node-tooltip h3 { color: var(--color-blood-text); }

.node-tooltip .desc {
  margin: 0;
  font-size: 0.8rem;
  line-height: 1.5;
  color: #999;
}

.node-tooltip .status {
  margin-top: 10px;
  font-size: 0.75rem;
  color: #d4a373; /* 一种偏暗黄的警示色 */
}
.zone-death .node-tooltip .status { color: #ff4d4d; font-weight: bold; }

.fade-fast-enter-active, .fade-fast-leave-active { transition: opacity 0.2s, transform 0.2s; }
.fade-fast-enter-from, .fade-fast-leave-to { opacity: 0; transform: translateY(-5px); }
</style>