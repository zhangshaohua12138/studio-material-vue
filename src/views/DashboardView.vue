<script setup>
import { computed, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Printer,
  Download,
  Upload,
  Setting,
  UserFilled,
  View,
  DocumentChecked,
  Notebook,
  Plus,
  Search,
  CopyDocument,
  Delete,
  Calendar,
} from '@element-plus/icons-vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'
import { columnTitle, visibleSignColumns } from '../utils/signColumns.js'

/* 工作台（参考教育平台首页）：
   问候语 + 两张粉彩大卡（本次会议 / 物料概览）+ 快捷操作 chips；
   右侧栏：粉彩统计小卡 + 物料清单 + 签到表表头。 */
const emit = defineEmits(['navigate'])
const store = useMaterialStore()
const { config, people, pageCounts } = store

const materials = computed(() => [
  { key: 'cards', label: '桌牌', pages: pageCounts.value.cards, page: 'preview-cards', color: '#2f7bff' },
  { key: 'sign', label: '签到表', pages: pageCounts.value.sign, page: 'preview-sign', color: '#4cc38a' },
  { key: 'badge', label: '参会证', pages: pageCounts.value.badge, page: 'preview-badge', color: '#f59e0b' },
  { key: 'cert', label: '证书', pages: pageCounts.value.cert, page: 'preview-cert', color: '#b08d3e' },
])
const signHeaders = computed(() => visibleSignColumns(config.signColumns).map(columnTitle))
const totalPages = computed(() => materials.value.reduce((s, m) => s + m.pages, 0))

const miniStats = computed(() => [
  { label: '参会人数', value: people.value.length, unit: '人', page: 'roster', cls: 'mini-blue' },
  { label: '桌牌', value: pageCounts.value.cards, unit: '页', page: 'preview-cards', cls: 'mini-cream' },
  { label: '签到表', value: pageCounts.value.sign, unit: '页', page: 'preview-sign', cls: 'mini-green' },
  { label: '参会证', value: pageCounts.value.badge, unit: '页', page: 'preview-badge', cls: 'mini-pink' },
  { label: '证书', value: pageCounts.value.cert, unit: '页', page: 'preview-cert', cls: 'mini-gold' },
])

const printTypeLabels = computed(() =>
  config.printTypes
    .map((t) => ({ cards: '桌牌', sign: '签到表', badge: '参会证', cert: '证书' })[t])
    .filter(Boolean),
)

function togglePrintType(key) {
  const i = config.printTypes.indexOf(key)
  if (i >= 0) config.printTypes.splice(i, 1)
  else config.printTypes.push(key)
}


/* 会议记录：每次会议都留一条，点哪条就切到哪条，
   上面的卡片和右侧栏随之变成那场会议的内容。 */
const meetingKeyword = ref('')
const filteredMeetings = computed(() => {
  const kw = meetingKeyword.value.trim().toLowerCase()
  if (!kw) return store.meetingSummaries.value
  return store.meetingSummaries.value.filter((m) =>
    [m.title, m.org, m.place].some((v) => (v || '').toLowerCase().includes(kw)),
  )
})

function formatUpdated(ts) {
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  const today = new Date()
  const sameDay = d.toDateString() === today.toDateString()
  return sameDay
    ? `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`
    : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function openMeeting(m) {
  if (m.isCurrent) return
  if (store.switchMeeting(m.id)) ElMessage.success(`已切换到「${m.title}」`)
}

async function onCreateMeeting() {
  let name = ''
  try {
    const { value } = await ElMessageBox.prompt('给这场会议起个名字', '新建会议', {
      confirmButtonText: '创建',
      cancelButtonText: '取消',
      inputPlaceholder: '例如：全区安全生产工作会议',
      inputValue: '',
    })
    name = value || ''
  } catch {
    return
  }
  const record = store.createMeeting(name)
  ElMessage.success(`已新建「${record.data.title}」，先填会议信息和名单`)
  emit('navigate', 'meeting')
}

function onDuplicateMeeting(m) {
  const copy = store.duplicateMeeting(m.id)
  if (copy) ElMessage.success(`已复制为「${copy.data.title}」`)
}

async function onDeleteMeeting(m) {
  if (store.meetings.value.length <= 1) {
    ElMessage.warning('只剩这一场会议了，不能删除。')
    return
  }
  try {
    await ElMessageBox.confirm(
      `删除会议记录「${m.title}」？它的名单和设置会一起删掉，不能恢复。`,
      '删除会议',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  if (store.deleteMeeting(m.id)) ElMessage.success('已删除这条会议记录')
}


</script>

<template>
  <div class="dashboard">
    <!-- 中间主列 -->
    <div class="dash-center">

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
            {{ pageCounts.badge }} 页、证书 {{ pageCounts.cert }} 页。纸张 A4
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

      <!-- 会议记录：填满下方区域，每场会议一条，点开即切换 -->
      <section class="meetings-panel">
        <div class="meetings-head">
          <div>
            <div class="sec-title">会议记录</div>
            <p class="meetings-sub">
              共 {{ store.meetings.value.length }} 场会议，点任意一条就切换过去，
              上面的信息、名单和预览都会跟着变。
            </p>
          </div>
          <div class="meetings-tools">
            <el-input
              v-model="meetingKeyword"
              placeholder="搜会议名称 / 主办单位"
              clearable
              class="meetings-search"
            >
              <template #prefix><el-icon><Search /></el-icon></template>
            </el-input>
            <el-button type="primary" @click="onCreateMeeting">
              <el-icon><Plus /></el-icon>新建会议
            </el-button>
          </div>
        </div>

        <div v-if="filteredMeetings.length" class="meeting-list">
          <article
            v-for="m in filteredMeetings"
            :key="m.id"
            class="meeting-card"
            :class="{ current: m.isCurrent }"
            @click="openMeeting(m)"
          >
            <span class="meeting-icon"><el-icon :size="20"><Calendar /></el-icon></span>
            <div class="meeting-main">
              <div class="meeting-title-row">
                <h3>{{ m.title }}</h3>
                <span v-if="m.isCurrent" class="current-badge">当前会议</span>
              </div>
              <p class="meeting-meta">
                {{ [m.org, m.date, m.place].filter(Boolean).join(' · ') || '还没填会议信息' }}
              </p>
              <p class="meeting-stats">
                参会 <b>{{ m.peopleCount }}</b> 人 · 物料 <b>{{ m.totalPages }}</b> 页 ·
                最近修改 {{ formatUpdated(m.updatedAt) }}
              </p>
            </div>
            <div class="meeting-actions" @click.stop>
              <el-button size="small" :disabled="m.isCurrent" @click="openMeeting(m)">
                {{ m.isCurrent ? '已打开' : '打开' }}
              </el-button>
              <el-button size="small" @click="onDuplicateMeeting(m)">
                <el-icon><CopyDocument /></el-icon>复制
              </el-button>
              <el-button
                size="small"
                type="danger"
                plain
                :disabled="store.meetings.value.length <= 1"
                @click="onDeleteMeeting(m)"
              >
                <el-icon><Delete /></el-icon>删除
              </el-button>
            </div>
          </article>
        </div>
        <el-empty
          v-else
          :description="meetingKeyword ? '没搜到这场会议，换个关键词试试' : '还没有会议记录，点右上角新建一场'"
          :image-size="72"
        />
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
            <button
              type="button"
              class="side-tag side-tag-btn"
              :class="{ on: config.printTypes.includes(m.key) }"
              :aria-pressed="config.printTypes.includes(m.key)"
              :title="config.printTypes.includes(m.key) ? '点击取消打印' : '点击勾选打印'"
              @click="togglePrintType(m.key)"
            >
              {{ config.printTypes.includes(m.key) ? '✓ 已勾选打印' : '未勾选' }}
            </button>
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
  align-items: stretch;
}
.pastel-card {
  height: 100%;
  box-sizing: border-box;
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
  white-space: nowrap;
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
  align-items: stretch;
}
.mini-card {
  height: 100%;
  box-sizing: border-box;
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
.mini-gold { background: linear-gradient(150deg, #f7ecd2, #fdf8ec); grid-column: span 2; }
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
.side-tag-btn {
  border: 1px solid transparent;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}
.side-tag-btn:hover { border-color: #b9d4ff; color: #2f7bff; }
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

/* 会议记录 */
.meetings-panel {
  margin-top: 24px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(190, 215, 248, 0.55);
  border-radius: 18px;
  box-shadow: 0 10px 30px -12px rgba(47, 123, 255, 0.18);
  padding: 20px 22px 22px;
}
.meetings-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.meetings-sub {
  margin: 8px 0 0;
  font-size: 13px;
  color: #7d90a6;
}
.meetings-tools {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  flex: none;
}
.meetings-tools .el-button { margin-left: 0; white-space: nowrap; }
.meetings-search {
  width: 220px;
}
.meeting-list {
  display: grid;
  gap: 12px;
  margin-top: 18px;
}
.meeting-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 18px;
  border-radius: 14px;
  border: 1px solid #e3edfa;
  background: linear-gradient(140deg, #f7fbff, #ffffff 65%);
  cursor: pointer;
  transition: all 0.15s ease;
}
.meeting-card:hover {
  border-color: #95bfff;
  transform: translateY(-1px);
  box-shadow: 0 10px 22px -14px rgba(47, 123, 255, 0.45);
}
.meeting-card.current {
  border-color: #2f7bff;
  background: linear-gradient(140deg, #e3efff, #f2f8ff 70%);
  cursor: default;
}
.meeting-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  color: #fff;
  background: linear-gradient(140deg, #4a9bff, #2f7bff);
  flex: none;
}
.meeting-main {
  flex: 1;
  min-width: 0;
}
.meeting-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.meeting-title-row h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #16283c;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.current-badge { flex: none; white-space: nowrap; }
.current-badge {
  font-size: 11.5px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #3b8cff, #2f7bff);
  padding: 2px 10px;
  border-radius: 999px;
}
.meeting-meta {
  margin: 6px 0 0;
  font-size: 13px;
  color: #5b7189;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.meeting-stats {
  margin: 5px 0 0;
  font-size: 12.5px;
  color: #7d90a6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.meeting-stats b {
  color: #f06423;
  font-size: 14px;
}
.meeting-actions {
  display: flex;
  gap: 8px;
  flex: none;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-end;
}
.meeting-actions .el-button { margin-left: 0; white-space: nowrap; }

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
  .meetings-search {
    width: 100%;
  }
  .meetings-tools {
    width: 100%;
  }
  .meeting-card {
    flex-wrap: wrap;
  }
  .meeting-actions {
    width: 100%;
    flex-wrap: wrap;
    justify-content: flex-start;
    padding-left: 58px;
  }
  .meeting-stats { white-space: normal; }
  .meeting-meta {
    white-space: normal;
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
