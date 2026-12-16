<script setup>
import { computed } from 'vue'
import { fitSize } from '../utils/people.js'

/* 桌牌：一页一张，对折后上下两面都朝外可读（下半部分旋转 180°）。 */
const props = defineProps({
  config: { type: Object, required: true },
  people: { type: Array, required: true },
  paperWidth: { type: Number, required: true }, // mm
})

const availWidth = computed(() => props.paperWidth - 2 * props.config.margin - 16)

function nameSize(person) {
  return fitSize(Number(props.config.cardSize) || 18, availWidth.value, person.name)
}
function orgSize(person) {
  // 单位允许折两行，所以宽度预算翻倍
  return fitSize(5, availWidth.value * 2, person.org, 5)
}
</script>

<template>
  <section v-if="!people.length" class="mt-sheet">
    <div class="mt-empty">名单为空，先到「名单管理」贴人</div>
  </section>
  <section v-for="(p, i) in people" :key="i" class="mt-sheet mt-cardpage">
    <div class="mt-card">
      <div v-for="half in ['top', 'bot']" :key="half" class="mt-card-half" :class="half">
        <span class="nm" :style="{ '--card-name': nameSize(p) + 'mm' }">{{ p.name }}</span>
        <span v-if="p.org" class="og" :style="{ '--card-org': orgSize(p) + 'mm' }">{{ p.org }}</span>
        <span v-if="p.seat" class="seat">座位 {{ p.seat }}</span>
      </div>
      <span class="mt-fold">对折线</span>
    </div>
    <div class="mt-pagefoot">
      <span>沿中线对折，字面朝外立在桌上</span>
      <span>{{ config.title }} · {{ i + 1 }} / {{ people.length }}</span>
    </div>
  </section>
</template>
