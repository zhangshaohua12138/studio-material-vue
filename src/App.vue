<script setup>
import { computed, onBeforeUnmount, onMounted, provide, ref } from 'vue'
import { ElMessage } from 'element-plus'
import LoginView from './views/LoginView.vue'
import AdminLayout from './layout/AdminLayout.vue'
import DashboardView from './views/DashboardView.vue'
import MeetingSettingsView from './views/MeetingSettingsView.vue'
import RosterView from './views/RosterView.vue'
import PreviewView from './views/PreviewView.vue'
import SystemSettingsView from './views/SystemSettingsView.vue'
import PrintHost from './components/PrintHost.vue'
import { createMaterialStore, MATERIAL_STORE_KEY } from './composables/useMaterialStore.js'
import { isAuthenticated, logout } from './composables/useAuth.js'

/* 会议物料管理端（独立项目）
   先过登录页（输入密钥），进去是经典上左右布局：
   顶栏 / 左侧菜单 / 右侧内容。数据只存浏览器本地缓存。 */

const store = createMaterialStore()
provide(MATERIAL_STORE_KEY, store)

const authed = ref(isAuthenticated())

/* 页面切换：状态 + hash 同步（#/dashboard、#/preview-cards …），刷新不丢当前页 */
const PAGES = {
  dashboard: { title: '工作台', crumb: [] },
  meeting: { title: '会议设置', crumb: [] },
  roster: { title: '名单管理', crumb: [] },
  'preview-cards': { title: '桌牌预览', crumb: ['物料预览'] },
  'preview-sign': { title: '签到表预览', crumb: ['物料预览'] },
  'preview-badge': { title: '参会证预览', crumb: ['物料预览'] },
  system: { title: '系统设置', crumb: [] },
}

function pageFromHash() {
  const name = window.location.hash.replace(/^#\/?/, '')
  return PAGES[name] ? name : 'dashboard'
}

const page = ref(pageFromHash())
const pageMeta = computed(() => PAGES[page.value])
const previewType = computed(() =>
  page.value.startsWith('preview-') ? page.value.slice('preview-'.length) : null,
)

function navigate(name) {
  if (!PAGES[name]) return
  page.value = name
  const hash = `#/${name}`
  if (window.location.hash !== hash) window.location.hash = hash
}

function onHashChange() {
  page.value = pageFromHash()
}

function onLogin() {
  authed.value = true
  navigate(page.value)
}

function onLogout() {
  logout()
  authed.value = false
  ElMessage.success('已退出登录')
}

onMounted(() => {
  window.addEventListener('hashchange', onHashChange)
  window.addEventListener('beforeprint', store.onBeforePrint)
  window.addEventListener('afterprint', store.onAfterPrint)
})
onBeforeUnmount(() => {
  window.removeEventListener('hashchange', onHashChange)
  window.removeEventListener('beforeprint', store.onBeforePrint)
  window.removeEventListener('afterprint', store.onAfterPrint)
})
</script>

<template>
  <LoginView v-if="!authed" @login="onLogin" />
  <template v-else>
    <AdminLayout
      :active="page"
      :title="pageMeta.title"
      :crumb="pageMeta.crumb"
      @navigate="navigate"
      @logout="onLogout"
    >
      <DashboardView v-if="page === 'dashboard'" @navigate="navigate" />
      <MeetingSettingsView v-else-if="page === 'meeting'" />
      <RosterView v-else-if="page === 'roster'" />
      <PreviewView v-else-if="previewType" :key="previewType" :type="previewType" @navigate="navigate" />
      <SystemSettingsView v-else-if="page === 'system'" />
    </AdminLayout>
    <!-- 常驻打印区：屏幕隐藏，打印时只出勾选物料（见 PrintHost / material.css） -->
    <PrintHost />
  </template>
</template>

<style>
html,
body {
  margin: 0;
  padding: 0;
}
* {
  box-sizing: border-box;
}
</style>
