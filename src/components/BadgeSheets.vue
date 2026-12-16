<script setup>
import { computed } from 'vue'
import { fitSize, pad } from '../utils/people.js'

/* 参会证：90×130mm 胸卡，按纸张与边距算每页放几张（列/行算法与原版一致）。 */
const props = defineProps({
  config: { type: Object, required: true },
  people: { type: Array, required: true },
  paperWidth: { type: Number, required: true }, // mm
  paperHeight: { type: Number, required: true }, // mm
})

const layout = computed(() => {
  const contentW = props.paperWidth - 2 * props.config.margin
  const contentH = props.paperHeight - 2 * props.config.margin
  const gap = 3
  const cols = Math.max(1, Math.floor((contentW + gap) / (90 + gap)))
  const rows = Math.max(1, Math.floor((contentH + gap) / (130 + gap)))
  return { cols, perPage: cols * rows }
})

const pages = computed(() => {
  const per = layout.value.perPage
  const out = []
  for (let i = 0; i < props.people.length; i += per) {
    out.push({ items: props.people.slice(i, i + per), start: i })
  }
  return out
})

function nameSize(person) {
  return fitSize(11, 74, person.name, 13)
}
</script>

<template>
  <section v-if="!people.length" class="mt-sheet">
    <div class="mt-empty">名单为空，先到「名单管理」贴人</div>
  </section>
  <section v-for="(page, pi) in pages" :key="pi" class="mt-sheet">
    <div class="mt-badgegrid" :style="{ '--cols': layout.cols }">
      <div v-for="(p, k) in page.items" :key="k" class="mt-badge">
        <span class="hole" aria-hidden="true"></span>
        <span class="cap">参会证</span>
        <div class="bd-name" :style="{ '--bd-name': nameSize(p) + 'mm' }">{{ p.name }}</div>
        <div v-if="p.org" class="bd-org">{{ p.org }}</div>
        <div v-if="p.duty" class="bd-duty">{{ p.duty }}</div>
        <div v-if="p.seat" class="bd-seat">座位 {{ p.seat }}</div>
        <div class="bd-foot">
          <span>{{ config.org }}</span>
          <span>{{ pad(page.start + k + 1) }}</span>
        </div>
      </div>
    </div>
    <div class="mt-pagefoot">
      <span>胸卡 90×130mm · 顶部圆孔装挂绳</span>
      <span>第 {{ pi + 1 }} / {{ pages.length }} 页 · 共 {{ people.length }} 张</span>
    </div>
  </section>
</template>
