<script setup>
import { computed } from 'vue'
import {
  cellValue,
  columnTitle,
  columnWidths,
  visibleSignColumns,
} from '../utils/signColumns.js'

/* 签到表：每页行数可调，自动分页，末页补空行保持版面（行高算法与原版一致）。 */
const props = defineProps({
  config: { type: Object, required: true },
  people: { type: Array, required: true },
  paperHeight: { type: Number, required: true }, // mm
})

/** 根据纸高/边距/期望行数，算出实际每页行数与行高。 */
const layout = computed(() => {
  const contentH = props.paperHeight - 2 * props.config.margin
  const headH = 30
  const footH = 12
  const avail = Math.max(60, contentH - headH - footH)
  let want = parseInt(props.config.rows, 10) || 18
  let rowH = avail / want
  if (rowH < 6) {
    want = Math.max(5, Math.floor(avail / 6))
    rowH = avail / want
  }
  if (rowH > 14) {
    want = Math.ceil(avail / 14)
    rowH = avail / want
  }
  return { rowsPerPage: want, rowHeight: rowH }
})

const pages = computed(() => {
  const per = layout.value.rowsPerPage
  const out = []
  for (let i = 0; i < props.people.length; i += per) {
    out.push({ items: props.people.slice(i, i + per), start: i })
  }
  return out
})

const subLine = computed(() =>
  [
    props.config.org,
    props.config.date ? '时间：' + props.config.date : '',
    props.config.place ? '地点：' + props.config.place : '',
  ]
    .filter(Boolean)
    .join(' · '),
)

/* 表头：按 config.signColumns 的列名/显隐/顺序/宽度渲染 */
const columns = computed(() => visibleSignColumns(props.config.signColumns))
const widths = computed(() => columnWidths(props.config.signColumns))
const colClass = (col) =>
  col.field === 'index' ? 'c-index' : col.field === 'seat' ? 'c-seat' : col.field === 'sign' ? 'c-sign' : ''

defineExpose({ pageCount: computed(() => pages.value.length) })
</script>

<template>
  <section v-if="!people.length" class="mt-sheet mt-signpage">
    <div class="mt-empty">名单为空，先到「名单管理」贴人</div>
  </section>
  <section
    v-for="(page, pi) in pages"
    :key="pi"
    class="mt-sheet mt-signpage"
    :style="{ '--row-h': layout.rowHeight.toFixed(2) + 'mm' }"
  >
    <div class="mt-head">
      <h4>{{ config.title }} · 签到表</h4>
      <p>{{ subLine }}</p>
      <span class="tag">签到表</span>
    </div>
    <table class="mt-table">
      <colgroup>
        <col v-for="(col, ci) in columns" :key="col.id" :style="{ width: widths[ci] + '%' }" />
      </colgroup>
      <thead>
        <tr>
          <th v-for="col in columns" :key="col.id" :class="colClass(col)">
            {{ columnTitle(col) }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(p, k) in page.items" :key="k">
          <td v-for="col in columns" :key="col.id" :class="colClass(col)">
            {{ cellValue(col, p, page.start + k + 1) }}
          </td>
        </tr>
        <!-- 末页补空行，保持整页版面 -->
        <tr
          v-for="b in layout.rowsPerPage - page.items.length"
          :key="'blank-' + b"
          class="blank"
        >
          <td v-for="col in columns" :key="col.id" :class="colClass(col)">
            {{ col.field === 'index' ? page.start + page.items.length + b : '' }}
          </td>
        </tr>
      </tbody>
    </table>
    <div class="mt-pagefoot">
      <span>未到场人员请在表后注明原因</span>
      <span>
        第 {{ pi + 1 }} / {{ pages.length }} 页 · 应到 {{ people.length }} 人 · 实到 ______
        人
      </span>
    </div>
  </section>
</template>
