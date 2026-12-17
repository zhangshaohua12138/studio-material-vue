<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Upload, Download, Plus, Delete, Connection } from '@element-plus/icons-vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'
import { mergePeople, peopleToListText } from '../utils/mergeRoster.js'

/* 名单管理：粘贴/导入名单、多份名单合并去重、解析结果表格、导出 CSV。 */
const store = useMaterialStore()
const { config, people } = store

const tableRows = computed(() => people.value.map((p, i) => ({ index: i + 1, ...p })))

/* ---- 多份名单合并去重：粘贴或导入多份，预览新增/重复，确认后并入当前会议名单 ---- */
const mergeSources = ref(['', ''])
const mergePreview = computed(() =>
  mergePeople(people.value, mergeSources.value.filter((t) => t.trim())),
)
const hasMergeInput = computed(() => mergeSources.value.some((t) => t.trim()))

function addMergeSource(text = '') {
  mergeSources.value.push(text)
}
function removeMergeSource(i) {
  mergeSources.value.splice(i, 1)
  if (!mergeSources.value.length) mergeSources.value.push('')
}
function onMergeFiles(file) {
  const raw = file?.raw
  if (!raw) return
  const reader = new FileReader()
  reader.onload = () => {
    const text = String(reader.result || '')
    const emptyIdx = mergeSources.value.findIndex((t) => !t.trim())
    if (emptyIdx >= 0) mergeSources.value[emptyIdx] = text
    else mergeSources.value.push(text)
    ElMessage.success(`已加入「${raw.name}」，看下方预览确认合并`)
  }
  reader.onerror = () => ElMessage.error(`文件「${raw.name}」读取失败，请确认是 CSV / TXT 文本文件。`)
  reader.readAsText(raw, 'utf-8')
}
function confirmMerge() {
  const { added, duplicates, addedPeople } = mergePreview.value
  if (!added) {
    ElMessage.warning('没有新增人员，都是重复的，不用合并。')
    return
  }
  const base = config.list.replace(/\s+$/, '')
  config.list = (base ? base + '\n' : '') + peopleToListText(addedPeople)
  mergeSources.value = ['', '']
  ElMessage.success(`合并完成：新增 ${added} 人，跳过重复 ${duplicates} 人`)
}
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
          <el-button :icon="Upload">导入名单 CSV（覆盖）</el-button>
        </el-upload>
        <el-button :icon="Download" @click="store.exportRoster">导出名单 CSV</el-button>
        <el-button :icon="Download" @click="store.exportSign">导出签到表 CSV</el-button>
      </div>
    </el-card>

    <el-card shadow="never" class="roster-card">
      <template #header>
        <div class="card-head">
          <span class="sec-title">合并导入多份名单</span>
          <span class="people-count">按姓名 + 单位去重</span>
        </div>
      </template>
      <p class="form-hint merge-hint">
        各单位报上来的名单一份贴一个框（或一次导入多个 CSV / TXT 文件），
        先看预览：新增几人、重复几人，确认后才并入当前会议名单，原名单不动。
      </p>
      <div v-for="(text, i) in mergeSources" :key="i" class="merge-source">
        <div class="merge-source-head">
          <span>第 {{ i + 1 }} 份名单</span>
          <el-button
            v-if="mergeSources.length > 1"
            link
            type="danger"
            :icon="Delete"
            @click="removeMergeSource(i)"
          >
            移除
          </el-button>
        </div>
        <el-input
          v-model="mergeSources[i]"
          type="textarea"
          :rows="5"
          spellcheck="false"
          placeholder="一行一人：姓名,单位,职务,座位号（格式同上，带表头也能认）"
        />
      </div>
      <div class="roster-actions merge-actions">
        <el-button :icon="Plus" @click="addMergeSource()">再加一份</el-button>
        <el-upload
          :auto-upload="false"
          :show-file-list="false"
          multiple
          accept=".csv,.txt,.tsv"
          :on-change="onMergeFiles"
        >
          <el-button :icon="Upload">导入多个名单文件</el-button>
        </el-upload>
      </div>

      <el-alert
        v-if="hasMergeInput"
        :type="mergePreview.added ? 'success' : 'warning'"
        :closable="false"
        show-icon
        class="merge-preview"
        :title="`合并预览：共解析 ${mergePreview.parsed} 人 · 新增 ${mergePreview.added} 人 · 重复 ${mergePreview.duplicates} 人（合并后共 ${people.length + mergePreview.added} 人）`"
      >
        <div v-if="mergePreview.duplicatePeople.length" class="merge-dups">
          重复将跳过：{{
            mergePreview.duplicatePeople
              .map((p) => (p.org ? `${p.name}（${p.org}）` : p.name))
              .join('、')
          }}
        </div>
      </el-alert>
      <div class="roster-actions merge-actions">
        <el-button
          type="primary"
          :icon="Connection"
          :disabled="!mergePreview.added"
          @click="confirmMerge"
        >
          确认合并{{ mergePreview.added ? `（新增 ${mergePreview.added} 人）` : '' }}
        </el-button>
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
  align-items: center;
  gap: 12px;
}
.people-count {
  font-size: 13px;
  font-weight: 600;
  color: #7d90a6;
  white-space: nowrap;
  flex: none;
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
  align-items: center;
}
.roster-actions .el-button { white-space: nowrap; }
.roster-actions :deep(.el-button) {
  margin-left: 0;
}
.merge-hint {
  margin: 0 0 12px;
}
.merge-source {
  margin-bottom: 12px;
}
.merge-source-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #42566b;
}
.merge-actions {
  margin-top: 12px;
}
.merge-preview {
  margin-top: 14px;
}
.merge-dups {
  margin-top: 4px;
  font-size: 12.5px;
  line-height: 1.7;
}
</style>
