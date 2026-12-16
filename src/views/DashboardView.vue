<script setup>
import { computed } from 'vue'
import {
  Printer,
  Download,
  Upload,
  Setting,
  UserFilled,
  View,
  DocumentChecked,
  Notebook,
} from '@element-plus/icons-vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'
import { columnTitle, visibleSignColumns } from '../utils/signColumns.js'

/* 工作台（参考教育平台首页）：
   问候语 + 两张粉彩大卡（本次会议 / 物料概览）+ 快捷操作 chips +
   页数环形/条形小图；右侧栏：粉彩统计小卡 + 物料清单 + 签到表表头。 */
const emit = defineEmits(['navigate'])
const store = useMaterialStore()
const { config, people, pageCounts } = store

const materials = computed(() => [
  { key: 'cards', label: '桌牌', pages: pageCounts.value.cards, page: 'preview-cards', color: '#2f7bff' },
  { key: 'sign', label: '签到表', pages: pageCounts.value.sign, page: 'preview-sign', color: '#4cc38a' },
  { key: 'badge', label: '参会证', pages: pageCounts.value.badge, page: 'preview-badge', color: '#f59e0b' },
])
const signHeaders = computed(() => visibleSignColumns(config.signColumns).map(columnTitle))
const totalPages = computed(() => materials.value.reduce((s, m) => s + m.pages, 0))
const maxPages = computed(() => Math.max(1, ...materials.value.map((m) => m.pages)))

const miniStats = computed(() => [
  { label: '参会人数', value: people.value.length, unit: '人', page: 'roster', cls: 'mini-blue' },
  { label: '桌牌', value: pageCounts.value.cards, unit: '页', page: 'preview-cards', cls: 'mini-cream' },
  { label: '签到表', value: pageCounts.value.sign, unit: '页', page: 'preview-sign', cls: 'mini-green' },
  { label: '参会证', value: pageCounts.value.badge, unit: '页', page: 'preview-badge', cls: 'mini-pink' },
])

const printTypeLabels = computed(() =>
  config.printTypes
    .map((t) => ({ cards: '桌牌', sign: '签到表', badge: '参会证' })[t])
    .filter(Boolean),
)


/* 环形图：三类物料页数占比（纯 SVG，参考图的蓝/绿/橙圆环） */
const R = 34
const CIRC = 2 * Math.PI * R
function ringDash(pages) {
  const frac = totalPages.value ? pages / totalPages.value : 0
  return `${(frac * CIRC).toFixed(1)} ${CIRC.toFixed(1)}`
}
function ringPct(pages) {
  return totalPages.value ? Math.round((pages / totalPages.value) * 100) : 0
}
</script>

<template>
  <div class="dashboard">
    <!-- 中间主列 -->
    <div class="dash-center">
      <h1 class="greeting">你好，我是<span class="greeting-accent">物料助手</span></h1>
      <p class="greeting-sub">
        一份名单，三样物料——桌牌、签到表、参会证我来帮您一键生成~
      </p>

      <el-alert
        v-if="!people.length"
        title="名单还是空的，先到「名单管理」贴人或导入 CSV"
        type="warning"
        show-icon
        :closable="false"
        class="dash-alert"
      />

      <div class="pastel-row">
        <!-- 粉彩蓝卡：本次会议 -->
        <section class="pastel-card pastel-blue">
          <div class="pastel-head">
            <h2>本次会议</h2>
            <span class="pastel-badge badge-blue"><el-icon :size="20"><DocumentChecked /></el-icon></span>
          </div>
          <ol class="pastel-list">
            <li><span>会议名称</span>{{ config.title || '未填写' }}</li>
            <li><span>主办单位</span>{{ config.org || '未填写' }}</li>
            <li><span>会议时间</span>{{ config.date || '未填写' }}</li>
            <li><span>会议地点</span>{{ config.place || '未填写' }}</li>
          </ol>
          <button type="button" class="pastel-link" @click="emit('navigate', 'meeting')">
            修改会议设置 →
          </button>
        </section>

        <!-- 粉彩粉卡：物料概览 -->
        <section class="pastel-card pastel-pink">
          <div class="pastel-head">
            <h2>物料概览</h2>
            <span class="pastel-badge badge-pink"><el-icon :size="20"><Notebook /></el-icon></span>
          </div>
          <div class="overview-nums">
            <span>参会人数：<b class="num-orange">{{ people.length }}</b> 人</span>
            <span>物料总页数：<b class="num-orange">{{ totalPages }}</b> 页</span>
          </div>
          <p class="overview-desc">
            桌牌 {{ pageCounts.cards }} 页、签到表 {{ pageCounts.sign }} 页、参会证
            {{ pageCounts.badge }} 页。纸张 A4
            {{ config.paper === 'portrait' ? '纵向' : '横向' }}，页边距 {{ config.margin }}mm，
            打印内容{{ printTypeLabels.length ? '已勾选' + printTypeLabels.join('、') : '尚未勾选' }}。
          </p>
          <button type="button" class="pastel-link" @click="emit('navigate', 'preview-cards')">
            查看物料预览 →
          </button>
        </section>
      </div>

      <p class="chips-label">您可以从这些开始准备会议物料：</p>
      <div class="chips">
        <button type="button" class="chip chip-primary" @click="store.printAll">
          <el-icon><Printer /></el-icon>一键打印全部
        </button>
        <button type="button" class="chip" @click="emit('navigate', 'roster')">
          <el-icon><Upload /></el-icon>导入名单
        </button>
        <button type="button" class="chip" @click="store.exportRoster">
          <el-icon><Download /></el-icon>导出名单
        </button>
        <button type="button" class="chip" @click="store.exportSign">
          <el-icon><Download /></el-icon>导出签到表
        </button>
        <button type="button" class="chip" @click="emit('navigate', 'meeting')">
          <el-icon><Setting /></el-icon>会议设置
        </button>
        <button type="button" class="chip" @click="emit('navigate', 'roster')">
          <el-icon><UserFilled /></el-icon>名单管理
        </button>
        <button type="button" class="chip" @click="emit('navigate', 'preview-cards')">
          <el-icon><View /></el-icon>物料预览
        </button>
      </div>

      <!-- 页数小图：圆环 + 条形（参考报告页） -->
      <section class="chart-card">
        <div class="sec-title">物料页数</div>
        <div class="chart-body">
          <div class="rings">
            <div v-for="m in materials" :key="m.key" class="ring-item">
              <svg class="ring" viewBox="0 0 84 84" aria-hidden="true">
                <circle cx="42" cy="42" :r="R" class="ring-track" />
                <circle
                  cx="42"
                  cy="42"
                  :r="R"
                  class="ring-value"
                  :stroke="m.color"
                  :stroke-dasharray="ringDash(m.pages)"
                />
                <text x="42" y="46" class="ring-text">{{ ringPct(m.pages) }}%</text>
              </svg>
              <span class="ring-label">{{ m.label }} {{ m.pages }} 页</span>
            </div>
          </div>
          <div class="bars">
            <div class="sec-title bars-title">页数分布</div>
            <div v-for="m in materials" :key="m.key" class="bar-row">
              <span class="bar-label">{{ m.label }}</span>
              <span class="bar-track">
                <span
                  class="bar-fill"
                  :style="{ width: (m.pages / maxPages) * 100 + '%', background: m.color }"
                ></span>
              </span>
              <span class="bar-num">{{ m.pages }}</span>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- 右侧栏 -->
    <aside class="dash-side">
      <section class="side-panel">
        <div class="sec-title">本次会议安排</div>
        <div class="mini-grid">
          <button
            v-for="s in miniStats"
            :key="s.label"
            type="button"
            class="mini-card"
            :class="s.cls"
            @click="emit('navigate', s.page)"
          >
            <span class="mini-label">{{ s.label }}</span>
            <span class="mini-value">{{ s.value }}<small>{{ s.unit }}</small></span>
          </button>
        </div>

        <h3 class="side-subtitle">物料清单</h3>
        <ul class="side-list">
          <li v-for="m in materials" :key="m.key">
            <span class="dot" :style="{ background: m.color }"></span>
            {{ m.label }}：{{ m.pages }} 页
            <span class="side-tag" :class="{ on: config.printTypes.includes(m.key) }">
              {{ config.printTypes.includes(m.key) ? '已勾选打印' : '未勾选' }}
            </span>
          </li>
        </ul>

        <h3 class="side-subtitle">打印设置</h3>
        <p class="side-text">
          A4 {{ config.paper === 'portrait' ? '纵向' : '横向' }} · 页边距 {{ config.margin }}mm ·
          桌牌字号 {{ config.cardSize }}mm · 签到表每页 {{ config.rows }} 行
        </p>

        <h3 class="side-subtitle">签到表表头</h3>
        <div class="header-chips">
          <span v-for="(h, i) in signHeaders" :key="i" class="header-chip">{{ h }}</span>
        </div>
        <el-button size="small" class="edit-headers" @click="emit('navigate', 'meeting')">
          编辑表头
        </el-button>
      </section>
    </aside>
  </div>
</template>

<style scoped>
.dashboard {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 330px;
  gap: 20px;
  align-items: start;
}
.greeting {
  margin: 6px 0 8px;
  font-size: 27px;
  font-weight: 800;
  color: #16283c;
}
.greeting-accent {
  color: #0ea5b7;
}
.greeting-sub {
  margin: 0 0 20px;
  font-size: 13.5px;
  color: #7d90a6;
}
.dash-alert {
  margin-bottom: 16px;
}

/* 两张粉彩大卡 */
.pastel-row {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 18px;
}
.pastel-card {
  border-radius: 18px;
  padding: 20px 22px;
  box-shadow: 0 14px 32px -16px rgba(47, 123, 255, 0.35);
  min-height: 196px;
  display: flex;
  flex-direction: column;
}
.pastel-blue {
  background: linear-gradient(140deg, #e3efff 0%, #f2f8ff 70%, #eaf4ff 100%);
}
.pastel-pink {
  background: linear-gradient(140deg, #ffe9e4 0%, #fff3ef 55%, #ffe4ec 100%);
  box-shadow: 0 14px 32px -16px rgba(244, 114, 182, 0.4);
}
.pastel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.pastel-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #16283c;
}
.pastel-badge {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  color: #fff;
  flex: none;
}
.badge-blue {
  background: linear-gradient(140deg, #4a9bff, #2f7bff);
  box-shadow: 0 8px 16px -6px rgba(47, 123, 255, 0.6);
}
.badge-pink {
  background: linear-gradient(140deg, #fb923c, #f472b6);
  box-shadow: 0 8px 16px -6px rgba(244, 114, 182, 0.6);
}
.pastel-list {
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 9px;
  font-size: 13.5px;
  color: #33506e;
}
.pastel-list span {
  display: inline-block;
  width: 62px;
  color: #7d90a6;
}
.overview-nums {
  display: flex;
  gap: 28px;
  flex-wrap: wrap;
  margin-top: 18px;
  font-size: 14px;
  color: #5b4a44;
}
.num-orange {
  font-size: 21px;
  color: #f06423;
}
.overview-desc {
  margin: 14px 0 0;
  font-size: 13.5px;
  line-height: 1.85;
  color: #5b4a44;
}
.pastel-link {
  margin-top: auto;
  padding: 14px 0 0;
  border: 0;
  background: none;
  cursor: pointer;
  text-align: left;
  font-size: 13px;
  font-weight: 600;
  color: #2f7bff;
  font-family: inherit;
}
.pastel-link:hover {
  text-decoration: underline;
}

/* 快捷 chips */
.chips-label {
  margin: 22px 0 12px;
  font-size: 13.5px;
  color: #42566b;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 16px;
  border-radius: 999px;
  border: 1px solid rgba(190, 215, 248, 0.8);
  background: rgba(255, 255, 255, 0.92);
  color: #33506e;
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;
  box-shadow: 0 4px 12px -6px rgba(47, 123, 255, 0.25);
  transition: all 0.15s ease;
}
.chip:hover {
  color: #2f7bff;
  border-color: #95bfff;
  transform: translateY(-1px);
}
.chip-primary {
  background: linear-gradient(135deg, #3b8cff, #2f7bff);
  border-color: transparent;
  color: #fff;
  font-weight: 600;
}
.chip-primary:hover {
  color: #fff;
  filter: brightness(1.06);
}

/* 页数小图 */
.chart-card {
  margin-top: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(190, 215, 248, 0.55);
  border-radius: 18px;
  box-shadow: 0 10px 30px -12px rgba(47, 123, 255, 0.18);
  padding: 18px 22px 22px;
}
.chart-body {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 36px;
  align-items: center;
  margin-top: 14px;
}
.rings {
  display: flex;
  gap: 22px;
}
.ring-item {
  display: grid;
  justify-items: center;
  gap: 6px;
}
.ring {
  width: 86px;
  height: 86px;
  transform: rotate(-90deg);
}
.ring-track {
  fill: none;
  stroke: #e8f1fd;
  stroke-width: 9;
}
.ring-value {
  fill: none;
  stroke-width: 9;
  stroke-linecap: round;
  transition: stroke-dasharray 0.4s ease;
}
.ring-text {
  transform: rotate(90deg);
  transform-origin: 42px 42px;
  text-anchor: middle;
  font-size: 14px;
  font-weight: 700;
  fill: #1d2b3a;
}
.ring-label {
  font-size: 12.5px;
  color: #7d90a6;
}
.bars-title {
  margin-bottom: 14px;
}
.bar-row {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr) 28px;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  font-size: 13px;
  color: #42566b;
}
.bar-track {
  height: 12px;
  border-radius: 6px;
  background: #eef5ff;
  overflow: hidden;
}
.bar-fill {
  display: block;
  height: 100%;
  border-radius: 6px;
  min-width: 0;
  transition: width 0.4s ease;
}
.bar-num {
  font-weight: 700;
  color: #1d2b3a;
}

/* 右侧栏 */
.side-panel {
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(190, 215, 248, 0.55);
  border-radius: 18px;
  box-shadow: 0 10px 30px -12px rgba(47, 123, 255, 0.18);
  padding: 18px 20px 20px;
}
.mini-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 14px;
}
.mini-card {
  border: 0;
  cursor: pointer;
  border-radius: 14px;
  padding: 14px 10px 12px;
  display: grid;
  justify-items: center;
  gap: 4px;
  font-family: inherit;
  transition: transform 0.15s ease;
}
.mini-card:hover {
  transform: translateY(-2px);
}
.mini-blue { background: linear-gradient(150deg, #e3efff, #f2f8ff); }
.mini-cream { background: linear-gradient(150deg, #fdf0dd, #fff8ec); }
.mini-green { background: linear-gradient(150deg, #dcf5e6, #f0fbf4); }
.mini-pink { background: linear-gradient(150deg, #ffe3ef, #fff2f7); }
.mini-label {
  font-size: 12.5px;
  color: #7d90a6;
}
.mini-value {
  font-size: 24px;
  font-weight: 800;
  color: #1d2b3a;
  line-height: 1.1;
}
.mini-value small {
  margin-left: 3px;
  font-size: 12px;
  font-weight: 500;
  color: #7d90a6;
}
.side-subtitle {
  margin: 20px 0 10px;
  font-size: 14px;
  font-weight: 700;
  color: #1d2b3a;
}
.side-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
  font-size: 13.5px;
  color: #42566b;
}
.side-list li {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
}
.side-tag {
  margin-left: auto;
  font-size: 11.5px;
  padding: 2px 9px;
  border-radius: 999px;
  background: #eef2f7;
  color: #94a6ba;
}
.side-tag.on {
  background: #e3efff;
  color: #2f7bff;
  font-weight: 600;
}
.side-text {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: #42566b;
}

@media (max-width: 1180px) {
  .dashboard {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 720px) {
  .pastel-row {
    grid-template-columns: 1fr;
  }
  .pastel-card {
    min-height: 0;
  }
  .greeting {
    font-size: 23px;
  }
  .chart-body {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  .rings {
    justify-content: space-around;
  }
}
.header-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.header-chip {
  padding: 3px 10px;
  border-radius: 999px;
  background: #eaf3ff;
  color: #2f6fd6;
  font-size: 12.5px;
  font-weight: 600;
}
.edit-headers {
  margin-top: 12px;
}
</style>
