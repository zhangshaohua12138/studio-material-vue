<script setup>
import { computed } from 'vue'
import { Upload, Download } from '@element-plus/icons-vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'

/* 名单管理：粘贴/导入名单、解析结果表格、导出 CSV。 */
const store = useMaterialStore()
const { config, people } = store

const tableRows = computed(() => people.value.map((p, i) => ({ index: i + 1, ...p })))
</script>

<template>
  <div class="roster">
    <el-card shadow="never" class="roster-card">
      <template #header>
        <div class="card-head">
          <span class="sec-title">参会名单</span>
          <span class="people-count">共 {{ people.length }} 人</span>
        </div>
      </template>
      <el-form label-position="top" :model="config">
        <el-form-item label="一行一人：姓名,单位,职务,座位号">
          <el-input
            v-model="config.list"
            type="textarea"
            :rows="12"
            spellcheck="false"
            placeholder="张建国,区委办公室,主任,A-01"
          />
          <div class="form-hint">
            后三列可留空。逗号 / 分号 / 制表符 / 中文标点都认，带表头、带序号列、引号包裹也能处理。
          </div>
        </el-form-item>
      </el-form>
      <div class="roster-actions">
        <el-upload
          :auto-upload="false"
          :show-file-list="false"
          accept=".csv,.txt,.tsv"
          :on-change="store.onImportFile"
        >
          <el-button :icon="Upload">导入名单 CSV</el-button>
        </el-upload>
        <el-button :icon="Download" @click="store.exportRoster">导出名单 CSV</el-button>
        <el-button :icon="Download" @click="store.exportSign">导出签到表 CSV</el-button>
      </div>
    </el-card>

    <el-card shadow="never" class="roster-card">
      <template #header><span class="sec-title">解析结果</span></template>
      <el-table :data="tableRows" stripe border max-height="520" empty-text="名单是空的，先在上面贴人">
        <el-table-column prop="index" label="序号" width="70" align="center" />
        <el-table-column prop="name" label="姓名" min-width="110" />
        <el-table-column prop="org" label="单位" min-width="160" />
        <el-table-column prop="duty" label="职务" min-width="110" />
        <el-table-column prop="seat" label="座位" width="100" align="center" />
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.roster-card {
  margin-bottom: 16px;
  max-width: 980px;
}
.card-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.people-count {
  font-size: 13px;
  font-weight: 600;
  color: #2f7bff !important;
  color: #7d90a6;
}
.form-hint {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: #7d90a6;
}
.roster-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.roster-actions :deep(.el-button) {
  margin-left: 0;
}
</style>
