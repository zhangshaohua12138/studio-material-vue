<script setup>
import { computed } from 'vue'
import { buildCertificates } from '../utils/certificate.js'
import { fitSize } from '../utils/people.js'

/* 证书：一人一页、固定横版 A4（不受会议纸张方向设置影响，见 material.css 命名页）。
   预览页传 pageIndex 时只渲染当前一页（翻页预览），打印区不传则渲染全部。 */
const props = defineProps({
  config: { type: Object, required: true },
  people: { type: Array, required: true },
  pageIndex: { type: Number, default: -1 }, // >=0 时只显示该页（0 起）
})

const certs = computed(() => buildCertificates(props.people, props.config.certificate, props.config))
const shown = computed(() =>
  props.pageIndex >= 0 ? certs.value.slice(props.pageIndex, props.pageIndex + 1) : certs.value,
)

function nameSize(cert) {
  return fitSize(13, 150, cert.person.name, 13)
}
function titleSize(cert) {
  return fitSize(15, 200, cert.title, 15)
}
</script>

<template>
  <section v-if="!people.length" class="mt-sheet mt-cert-sheet">
    <div class="mt-empty">名单为空，先到「名单管理」贴人</div>
  </section>
  <section v-for="cert in shown" :key="cert.index" class="mt-sheet mt-cert-sheet">
    <div class="mt-cert-frame">
      <div class="mt-cert-corner tl"></div>
      <div class="mt-cert-corner tr"></div>
      <div class="mt-cert-corner bl"></div>
      <div class="mt-cert-corner br"></div>
      <h4 class="mt-cert-title" :style="{ '--cert-title': titleSize(cert) + 'mm' }">
        {{ cert.title }}
      </h4>
      <div class="mt-cert-name" :style="{ '--cert-name': nameSize(cert) + 'mm' }">
        {{ cert.person.name }}
      </div>
      <p v-if="cert.person.org || cert.person.duty" class="mt-cert-org">
        {{ [cert.person.org, cert.person.duty].filter(Boolean).join(' · ') }}
      </p>
      <p class="mt-cert-body">{{ cert.body }}</p>
      <div class="mt-cert-sign">
        <div v-if="cert.signOff" class="mt-cert-signoff">{{ cert.signOff }}</div>
        <div v-if="cert.date" class="mt-cert-date">{{ cert.date }}</div>
      </div>
    </div>
    <div class="mt-pagefoot">
      <span>{{ config.title }}</span>
      <span>{{ cert.index }} / {{ certs.length }}</span>
    </div>
  </section>
</template>
