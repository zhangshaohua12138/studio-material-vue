<script setup>
import { RefreshLeft } from '@element-plus/icons-vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'

/* 系统设置：只保留功能项（数据状态 + 恢复默认）。密钥固定，不可修改。 */
const store = useMaterialStore()
const { config, people, savedText } = store
</script>

<template>
  <div class="system-settings">
    <el-card shadow="never" class="settings-card">
      <template #header><span class="sec-title">数据</span></template>
      <div class="status-rows">
        <div class="status-row"><span>存储方式</span><b>浏览器本地缓存</b></div>
        <div class="status-row"><span>保存状态</span><b>{{ savedText }}</b></div>
        <div class="status-row"><span>当前会议</span><b>{{ config.title || '未填写' }}</b></div>
        <div class="status-row"><span>参会人数</span><b>{{ people.length }} 人</b></div>
      </div>
      <el-button :icon="RefreshLeft" @click="store.onReset">恢复默认数据</el-button>
    </el-card>
  </div>
</template>

<style scoped>
.settings-card {
  max-width: 720px;
}
.status-rows {
  display: grid;
  gap: 10px;
  margin-bottom: 18px;
}
.status-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #f7fbff;
  font-size: 13.5px;
  color: #7d90a6;
}
.status-row b {
  color: #22374d;
  font-weight: 600;
  text-align: right;
  word-break: break-all;
}
</style>
