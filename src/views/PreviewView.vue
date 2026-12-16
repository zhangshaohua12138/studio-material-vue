<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { EditPen, Printer } from '@element-plus/icons-vue'
import DeskCards from '../components/DeskCards.vue'
import SignSheets from '../components/SignSheets.vue'
import BadgeSheets from '../components/BadgeSheets.vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'

/* 物料预览页（桌牌/签到表/参会证各一页）：真实 mm 纸面按容器宽度缩放。
   这里渲染的是屏幕预览，打印走 PrintHost 的常驻打印区，不会重复出纸。 */
const emit = defineEmits(['navigate'])
const props = defineProps({
  type: { type: String, required: true }, // cards | sign | badge
})

const store = useMaterialStore()
const { config, people, paper, pageCounts } = store

const label = computed(
  () => ({ cards: '桌牌', sign: '签到表', badge: '参会证' })[props.type] || '',
)
const pages = computed(() => pageCounts.value[props.type] || 0)

const previewHost = ref(null)
const fit = ref(1)
/* 工具栏与纸面同宽：缩放后纸面像素宽，wrap 居中，两者左右边对齐 */
const sheetWidthPx = computed(() => Math.round(((paper.value.w * 96) / 25.4) * fit.value))
let resizeObserver = null

function measureFit() {
  const host = previewHost.value
  if (!host || !host.clientWidth) return
  const px = (paper.value.w * 96) / 25.4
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
watch(() => config.paper, () => nextTick(measureFit))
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
          {{ config.paper === 'portrait' ? '纵向' : '横向' }} · 页边距 {{ config.margin }}mm
        </template>
        <template v-else>名单是空的，先到「名单管理」贴人</template>
      </span>
      <div class="preview-actions">
        <el-button v-if="type === 'sign'" :icon="EditPen" @click="emit('navigate', 'meeting')">
          编辑表头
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

    <div class="preview-host">
      <div
        class="mt-doc"
        :data-paper="config.paper"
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
          v-else
          :config="config"
          :people="people"
          :paper-width="paper.w"
          :paper-height="paper.h"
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
}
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
</style>
