<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, EditPen, Printer } from '@element-plus/icons-vue'
import DeskCards from '../components/DeskCards.vue'
import SignSheets from '../components/SignSheets.vue'
import BadgeSheets from '../components/BadgeSheets.vue'
import CertificateSheets from '../components/CertificateSheets.vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'

/* 物料预览页（桌牌/签到表/参会证/证书各一页）：真实 mm 纸面按容器宽度缩放。
   证书固定横版 A4、一人一页，预览翻页逐张看；打印仍走 PrintHost 全部页。
   这里渲染的是屏幕预览，打印走 PrintHost 的常驻打印区，不会重复出纸。 */
const emit = defineEmits(['navigate'])
const props = defineProps({
  type: { type: String, required: true }, // cards | sign | badge | cert
})

const store = useMaterialStore()
const { config, people, paper, pageCounts } = store

const label = computed(
  () => ({ cards: '桌牌', sign: '签到表', badge: '参会证', cert: '证书' })[props.type] || '',
)
/* 证书固定横版；其余物料跟会议纸张方向 */
const isCert = computed(() => props.type === 'cert')
const previewPaper = computed(() => (isCert.value ? { w: 297, h: 210 } : paper.value))
/* 证书翻页预览：当前页 0 起，名单变化时钳回有效范围 */
const certPage = ref(0)
watch(
  () => people.value.length,
  (n) => {
    if (certPage.value > Math.max(0, n - 1)) certPage.value = Math.max(0, n - 1)
  },
)
const pages = computed(() => pageCounts.value[props.type] || 0)

const previewHost = ref(null)
const fit = ref(1)
/* 工具栏与纸面同宽：缩放后纸面像素宽，wrap 居中，两者左右边对齐 */
const sheetWidthPx = computed(() => Math.round(((previewPaper.value.w * 96) / 25.4) * fit.value))
let resizeObserver = null

function measureFit() {
  const host = previewHost.value
  if (!host || !host.clientWidth) return
  const px = (previewPaper.value.w * 96) / 25.4
  fit.value = Math.max(0.15, Math.min(1, (host.clientWidth - 2) / px))
}

onMounted(() => {
  measureFit()
  if (window.ResizeObserver && previewHost.value) {
    resizeObserver = new ResizeObserver(measureFit)
    resizeObserver.observe(previewHost.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
watch([() => config.paper, () => props.type], () => nextTick(measureFit))
</script>

<template>
  <section class="preview-page">
   <div ref="previewHost" class="preview-measure">
    <div class="preview-wrap" :style="{ width: sheetWidthPx + 'px' }">
    <div class="preview-bar">
      <span class="sec-title preview-title">{{ label }}预览</span>
      <span class="preview-meta">
        <template v-if="people.length">
          名单 {{ people.length }} 人 · {{ label }}共 <b>{{ pages }}</b> 页 · 纸张 A4
          {{ isCert ? '横向（证书固定横版）' : config.paper === 'portrait' ? '纵向' : '横向' }} ·
          页边距 {{ config.margin }}mm
        </template>
        <template v-else>名单是空的，先到「名单管理」贴人</template>
      </span>
      <div class="preview-actions">
        <el-button v-if="type === 'sign'" :icon="EditPen" @click="emit('navigate', 'meeting')">
          编辑表头
        </el-button>
        <el-button v-if="isCert" :icon="EditPen" @click="emit('navigate', 'meeting')">
          证书设置
        </el-button>
        <el-button :icon="Printer" @click="store.printOne(type)">打印{{ label }}</el-button>
        <el-button type="primary" :icon="Printer" @click="store.printAll">
          一键打印全部
        </el-button>
      </div>
    </div>

    <el-alert
      v-if="!people.length"
      title="名单是空的，先到「名单管理」贴人或导入 CSV"
      type="warning"
      show-icon
      :closable="false"
      class="empty-alert"
    />

    <div v-if="isCert && people.length" class="cert-pager">
      <el-button :icon="ArrowLeft" :disabled="certPage <= 0" @click="certPage -= 1">上一张</el-button>
      <span class="cert-pager-meta">
        第 <b>{{ certPage + 1 }}</b> / {{ people.length }} 张 · {{ people[certPage]?.name }}
      </span>
      <el-select v-model="certPage" class="cert-pager-select" filterable>
        <el-option
          v-for="(person, i) in people"
          :key="i"
          :label="`${i + 1}. ${person.name}`"
          :value="i"
        />
      </el-select>
      <el-button :disabled="certPage >= people.length - 1" @click="certPage += 1">
        下一张<el-icon class="el-icon--right"><ArrowRight /></el-icon>
      </el-button>
    </div>

    <div class="preview-host">
      <div
        class="mt-doc"
        :data-paper="isCert ? 'landscape' : config.paper"
        :style="{ '--fit': fit, '--mt-margin': config.margin + 'mm' }"
      >
        <DeskCards v-if="type === 'cards'" :config="config" :people="people" :paper-width="paper.w" />
        <SignSheets
          v-else-if="type === 'sign'"
          :config="config"
          :people="people"
          :paper-height="paper.h"
        />
        <BadgeSheets
          v-else-if="type === 'badge'"
          :config="config"
          :people="people"
          :paper-width="paper.w"
          :paper-height="paper.h"
        />
        <CertificateSheets
          v-else
          :config="config"
          :people="people"
          :page-index="certPage"
        />
      </div>
    </div>
    </div>
   </div>
  </section>
</template>

<style scoped>
.preview-measure { width: 100%; }
.preview-wrap {
  box-sizing: border-box;
  max-width: 100%;
  margin: 0 auto;
}
.preview-bar {
  box-sizing: border-box;
  display: flex;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(190, 215, 248, 0.55);
  border-radius: 16px;
  box-shadow: 0 10px 30px -12px rgba(47, 123, 255, 0.18);
  padding: 14px 18px;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.preview-title { margin-right: 4px; }
.preview-meta { flex: 1;
  font-size: 13px;
  line-height: 1.7;
  color: #42566b;
}
.preview-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
  flex: none;
}
.preview-actions .el-button { white-space: nowrap; }
.preview-actions :deep(.el-button) {
  margin-left: 0;
}
.empty-alert {
  margin-bottom: 14px;
}
.preview-host {
  overflow-x: auto;
  padding-bottom: 6px;
}
.cert-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.cert-pager-meta {
  font-size: 13px;
  color: #42566b;
}
.cert-pager-select {
  width: 180px;
}
.cert-pager .el-button { margin-left: 0; white-space: nowrap; }
</style>
