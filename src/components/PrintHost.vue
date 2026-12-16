<script setup>
import DeskCards from './DeskCards.vue'
import SignSheets from './SignSheets.vue'
import BadgeSheets from './BadgeSheets.vue'
import CertificateSheets from './CertificateSheets.vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'

/* 打印区：四类物料常驻渲染、屏幕上隐藏（material.css 里 .print-host display:none）。
   这样不管当前在哪个菜单页，一键打印全部 / Ctrl+P 都能打出勾选的全部物料；
   预览页里看到的纸面是另一份屏幕渲染，打印时会被隐藏，不会重复出纸。 */
const store = useMaterialStore()
const { config, people, paper } = store
</script>

<template>
  <div class="print-host" aria-hidden="true">
    <div class="panel-view" data-type="cards">
      <div
        class="mt-doc"
        :data-paper="config.paper"
        :style="{ '--fit': 1, '--mt-margin': config.margin + 'mm' }"
      >
        <DeskCards :config="config" :people="people" :paper-width="paper.w" />
      </div>
    </div>
    <div class="panel-view" data-type="sign">
      <div
        class="mt-doc"
        :data-paper="config.paper"
        :style="{ '--fit': 1, '--mt-margin': config.margin + 'mm' }"
      >
        <SignSheets :config="config" :people="people" :paper-height="paper.h" />
      </div>
    </div>
    <div class="panel-view" data-type="badge">
      <div
        class="mt-doc"
        :data-paper="config.paper"
        :style="{ '--fit': 1, '--mt-margin': config.margin + 'mm' }"
      >
        <BadgeSheets
          :config="config"
          :people="people"
          :paper-width="paper.w"
          :paper-height="paper.h"
        />
      </div>
    </div>
    <div class="panel-view" data-type="cert">
      <div
        class="mt-doc"
        data-paper="landscape"
        :style="{ '--fit': 1, '--mt-margin': config.margin + 'mm' }"
      >
        <CertificateSheets :config="config" :people="people" />
      </div>
    </div>
  </div>
</template>
