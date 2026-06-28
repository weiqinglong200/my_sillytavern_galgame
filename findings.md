# Findings

## Design Requirements
- **Theme**: Horror RPG / GalGame
- **Visual Style**: Dark Realism, Immersive cinematic layout (Classic Visual Novel). No solid text boxes, gradient vignette instead. Glitch effects on hover. Muted, cold, bloody colors.
- **Key Elements**:
  - Narrative UI (bottom gradient, serif/modern font mix)
  - Interactive Map: Contains multiple locations from `青石村.md` (青石桥, 村委会, 老街, 王婶杂货铺, 废弃小学, 稻田区, 老水车, 土地庙, 猎人小屋, 老猎道, 枯树坡, 黑水水库, 废弃矿洞, 血树林, 母巢区, 遗物坑). Must have a "glowing border" effect (流光边框). Must be scary/bloody.
  - Interactive Menus: Settings, Hide UI, Save, Load, History. Modeled as high-end text links with glitch/noise hover states.
  - Modals: Content-filled placeholders for modals when menus/map nodes are clicked.
  - Custom internal alert/notification system (no native browser alerts).
- **Technical Requirements**:
  - Vue3.
  - High-end design, modern typography, sophisticated micro-interactions.
  - Semantic HTML, Unique IDs for testing, performant.
  - NO EMOJIS. Use SVG/high-end icons.
  - Fully localized in Chinese.

## Location Data to Incorporate into Map
1. **村口区域 (Entrance)**: 青石桥 (Qingshi Bridge), 村委会 (Village Committee)
2. **生活区 (Living Area)**: 老街 (Old Street), 王婶杂货铺 (Aunt Wang's Grocery), 废弃小学 (Abandoned School)
3. **农田区域 (Farmlands)**: 稻田区 (Paddy Fields), 老水车 (Old Waterwheel)
4. **山脚区域 (Foothills - Borderline)**: 土地庙 (Earth Shrine), 猎人小屋 (Hunter's Cabin)
5. **外围林区 (Outer Forest)**: 老猎道 (Old Hunting Trail), 枯树坡 (Dead Tree Slope)
6. **核心恐怖区域 (Core Horror Zones)**: 黑水水库 (Black Water Reservoir), 废弃矿洞 (Abandoned Mine)
7. **死亡禁区 (Death Zones)**: 血树林 (Blood Forest), 母巢区 (Brood Nest), 遗物坑 (Relic Pit)