<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Fold, Expand, Menu, Printer, SwitchButton, Reading, OfficeBuilding } from '@element-plus/icons-vue'
import SideMenu from './SideMenu.vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'
import { OFFICIAL_SITE_URL } from '../config.js'

/* 管理端布局（参考教育平台后台视觉）：
   鲜蓝渐变顶栏（标题 + 会议 meta 行 / 紫色药丸按钮 + 操作区）/
   白色侧栏菜单（选中项蓝色药丸）/ 浅蓝渐变内容区。
   桌面侧栏可折叠成图标栏；窄屏收进抽屉，顶栏汉堡按钮打开。 */
const props = defineProps({
  active: { type: String, required: true },
  title: { type: String, required: true },
  crumb: { type: Array, default: () => [] },
})
const emit = defineEmits(['navigate', 'logout'])

const store = useMaterialStore()
const { config } = store

const collapsed = ref(false)
const drawerOpen = ref(false)
const isMobile = ref(false)
let mediaQuery = null

function onMediaChange(event) {
  isMobile.value = event.matches
  if (!event.matches) drawerOpen.value = false
}

onMounted(() => {
  mediaQuery = window.matchMedia('(max-width: 820px)')
  isMobile.value = mediaQuery.matches
  mediaQuery.addEventListener?.('change', onMediaChange)
})
onBeforeUnmount(() => mediaQuery?.removeEventListener?.('change', onMediaChange))

const asideWidth = computed(() => (collapsed.value ? '68px' : '220px'))

/* 顶栏 meta 行：当前会议信息（随会议设置实时变化） */
const headerMeta = computed(() =>
  [config.title, config.org, config.date].filter(Boolean).join('　·　'),
)

function onSelect(index) {
  drawerOpen.value = false
  emit('navigate', index)
}
</script>

<template>
  <el-container class="admin-shell">
    <div class="shell-frame">
      <!-- 上：鲜蓝顶栏 -->
      <el-header class="admin-header" height="auto">
        <div class="header-left">
          <el-button
            v-if="isMobile"
            text
            class="icon-btn"
            aria-label="打开菜单"
            @click="drawerOpen = true"
          >
            <el-icon :size="20"><Menu /></el-icon>
          </el-button>
          <el-button
            v-else
            text
            class="icon-btn"
            :aria-label="collapsed ? '展开菜单' : '折叠菜单'"
            @click="collapsed = !collapsed"
          >
            <el-icon :size="20"><Expand v-if="collapsed" /><Fold v-else /></el-icon>
          </el-button>
          <div class="header-heading">
            <div class="header-title-row">
              <el-icon class="header-book" :size="19"><Reading /></el-icon>
              <span class="header-title">会议物料管理端</span>
            </div>
            <div class="header-meta">{{ headerMeta || '会议信息未填写' }}</div>
          </div>
        </div>
        <div class="header-right">
          <button type="button" class="purple-pill" @click="store.printAll">
            <el-icon :size="14"><Printer /></el-icon>
            <span>一键打印全部</span>
          </button>
          <span
            class="saved-text"
            title="数据只保存在这台设备的浏览器里，刷新不丢"
          >
            {{ store.savedText.value }}
          </span>
          <el-link
            class="official-link"
            :href="OFFICIAL_SITE_URL"
            target="_blank"
            :underline="false"
          >
            <el-icon :size="15"><OfficeBuilding /></el-icon>
            <span>返回官网</span>
          </el-link>
          <el-button text class="logout-btn" :icon="SwitchButton" @click="emit('logout')">
            <span class="logout-text">退出登录</span>
          </el-button>
        </div>
      </el-header>

      <el-container class="admin-body">
        <!-- 左：白色侧栏菜单（桌面） -->
        <el-aside v-if="!isMobile" class="admin-aside" :width="asideWidth">
          <SideMenu :active="active" :collapsed="collapsed" @select="onSelect" />
        </el-aside>

        <!-- 右：浅蓝渐变内容区 -->
        <el-main class="admin-main">
          <div class="main-deco" aria-hidden="true"></div>
          <div class="main-inner">
            <template v-if="active !== 'dashboard'">
              <el-breadcrumb class="page-crumb" separator="/">
                <el-breadcrumb-item>会议物料管理端</el-breadcrumb-item>
                <el-breadcrumb-item v-for="item in crumb" :key="item">{{ item }}</el-breadcrumb-item>
                <el-breadcrumb-item>{{ title }}</el-breadcrumb-item>
              </el-breadcrumb>
              <h1 class="page-title">{{ title }}</h1>
            </template>
            <slot />
          </div>
        </el-main>
      </el-container>
    </div>

    <!-- 移动端：抽屉菜单 -->
    <el-drawer
      v-model="drawerOpen"
      direction="ltr"
      size="248px"
      title="会议物料管理端"
      class="menu-drawer"
    >
      <SideMenu :active="active" @select="onSelect" />
    </el-drawer>
  </el-container>
</template>

<style scoped>
.admin-shell {
  height: 100vh;
  height: 100dvh;
  padding: 14px;
  background:
    radial-gradient(900px 480px at 85% -10%, rgba(147, 197, 253, 0.45), transparent 60%),
    radial-gradient(700px 420px at -10% 110%, rgba(191, 219, 254, 0.5), transparent 60%),
    linear-gradient(160deg, #eef5ff 0%, #f7faff 55%, #eef4ff 100%);
  box-sizing: border-box;
}
.shell-frame {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  overflow: hidden;
  box-shadow:
    0 24px 60px -24px rgba(47, 123, 255, 0.35),
    0 4px 18px rgba(47, 123, 255, 0.08);
  background: #fff;
}

/* ---------- 顶栏 ---------- */
.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 20px;
  color: #fff;
  background:
    radial-gradient(520px 160px at 92% -40%, rgba(255, 255, 255, 0.28), transparent 65%),
    linear-gradient(92deg, #2f7bff 0%, #3b8cff 55%, #4a9bff 100%);
  z-index: 10;
}
.header-left,
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.header-right {
  flex: none;
}
.icon-btn {
  padding: 6px;
  color: #fff;
}
.icon-btn:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}
.header-heading {
  min-width: 0;
}
.header-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.header-book {
  color: #dbeafe;
}
.header-title {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.header-meta {
  margin-top: 3px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.82);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 46vw;
}
.purple-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  cursor: pointer;
  padding: 7px 16px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, #a855f7, #8b5cf6);
  box-shadow: 0 8px 18px -8px rgba(139, 92, 246, 0.8);
  transition: filter 0.15s ease, transform 0.15s ease;
  font-family: inherit;
}
.purple-pill:hover {
  filter: brightness(1.08);
}
.purple-pill:active {
  transform: translateY(1px);
}
.saved-text {
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.88);
  white-space: nowrap;
}
.official-link {
  color: #fff;
  font-size: 13px;
  gap: 5px;
}
.official-link:hover {
  color: #dbeafe;
}
.logout-btn {
  color: #fff;
}
.logout-btn:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}

/* ---------- 主体 ---------- */
.admin-body {
  flex: 1;
  min-height: 0;
}
.admin-aside {
  background: #fff;
  border-right: 1px solid #e8f1fd;
  overflow-x: hidden;
  overflow-y: auto;
  transition: width 0.2s ease;
  padding: 16px 10px;
  box-sizing: border-box;
}
.admin-main {
  position: relative;
  overflow-y: auto;
  padding: 22px 24px 44px;
  background:
    radial-gradient(760px 340px at 110% -6%, rgba(165, 205, 255, 0.5), transparent 62%),
    radial-gradient(620px 380px at -12% 108%, rgba(196, 224, 255, 0.55), transparent 62%),
    linear-gradient(165deg, #eaf3ff 0%, #f4f9ff 48%, #e9f2ff 100%);
}
.main-deco {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(420px 150px at 78% 12%, rgba(255, 255, 255, 0.65), transparent 70%),
    radial-gradient(360px 130px at 18% 88%, rgba(255, 255, 255, 0.5), transparent 70%);
}
.main-inner {
  position: relative;
  max-width: 1440px;
  margin: 0 auto;
}
.page-crumb {
  margin-bottom: 8px;
}
.page-title {
  margin: 0 0 18px;
  font-size: 22px;
  font-weight: 700;
  color: #1d2b3a;
}

@media (max-width: 1100px) {
  .saved-text {
    display: none;
  }
}
@media (max-width: 820px) {
  .admin-shell {
    padding: 0;
  }
  .shell-frame {
    border-radius: 0;
    box-shadow: none;
  }
  .admin-header {
    padding: 10px 12px;
  }
  .admin-main {
    padding: 16px 14px 40px;
  }
  .page-title {
    font-size: 19px;
    margin-bottom: 14px;
  }
  .official-link span,
  .logout-text {
    display: none;
  }
  .header-title {
    font-size: 15.5px;
  }
  .header-meta {
    max-width: 38vw;
    font-size: 11.5px;
  }
  .purple-pill {
    padding: 7px 12px;
    font-size: 12.5px;
  }
}
</style>

<style>
/* 抽屉菜单内边距收紧（el-drawer 内容区在 scoped 外） */
.menu-drawer .el-drawer__body {
  padding: 10px;
}
.menu-drawer .el-drawer__header {
  margin-bottom: 4px;
  font-weight: 700;
  color: #1d2b3a;
}
</style>
