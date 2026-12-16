<script setup>
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowDown, ArrowUp, Delete, Plus, RefreshLeft } from '@element-plus/icons-vue'
import { useMaterialStore } from '../composables/useMaterialStore.js'
import {
  columnTitle,
  defaultSignColumns,
  makeCustomColumn,
  moveColumn,
} from '../utils/signColumns.js'

/* 签到表表头编辑：改列名、显隐、上下移排序、调宽、增删空白自定义列。
   改动直接写 config.signColumns（自动存本地），预览与打印实时生效。 */
const { config } = useMaterialStore()

const visibleCount = computed(() => config.signColumns.filter((c) => c.visible).length)

const widthOptions = [
  { label: '窄', value: 1 },
  { label: '较窄', value: 2 },
  { label: '中', value: 3 },
  { label: '较宽', value: 4 },
  { label: '宽', value: 5 },
]

function onToggle(col, val) {
  if (!val && visibleCount.value <= 1) {
    ElMessage.warning('至少保留一列显示')
    col.visible = true
    return
  }
  col.visible = val
}

function move(index, delta) {
  config.signColumns = moveColumn(config.signColumns, index, delta)
}

function addCustom(title = '备注') {
  config.signColumns = [...config.signColumns, makeCustomColumn(title)]
}

function removeColumn(index) {
  if (config.signColumns.length <= 1) {
    ElMessage.warning('至少保留一列')
    return
  }
  const col = config.signColumns[index]
  const rest = config.signColumns.filter((_, i) => i !== index)
  if (col.visible && !rest.some((c) => c.visible)) rest[0].visible = true
  config.signColumns = rest
}

function restoreDefault() {
  config.signColumns = defaultSignColumns()
  ElMessage.success('表头已恢复默认')
}
</script>

<template>
  <div class="sign-header-editor">
    <div class="editor-head">
      <span class="sec-title">签到表表头</span>
      <el-button size="small" :icon="RefreshLeft" @click="restoreDefault">恢复默认表头</el-button>
    </div>

    <div class="col-list">
      <div
        v-for="(col, i) in config.signColumns"
        :key="col.id"
        class="col-row"
        :class="{ hidden: !col.visible }"
      >
        <div class="col-move">
          <el-button
            size="small"
            text
            :icon="ArrowUp"
            :disabled="i === 0"
            title="上移"
            @click="move(i, -1)"
          />
          <el-button
            size="small"
            text
            :icon="ArrowDown"
            :disabled="i === config.signColumns.length - 1"
            title="下移"
            @click="move(i, 1)"
          />
        </div>

        <el-input
          v-model="col.title"
          class="col-title"
          maxlength="12"
          :placeholder="columnTitle({ ...col, title: '' })"
          clearable
        />

        <el-tag size="small" :type="col.field === 'custom' ? 'warning' : 'info'" class="col-kind">
          {{ col.field === 'custom' ? '空白列' : '内置' }}
        </el-tag>

        <label class="col-field">
          <span>宽度</span>
          <el-select v-model="col.width" size="small" class="col-width">
            <el-option
              v-for="w in widthOptions"
              :key="w.value"
              :label="w.label"
              :value="w.value"
            />
          </el-select>
        </label>

        <label class="col-field">
          <span>显示</span>
          <el-switch
            :model-value="col.visible"
            size="small"
            @update:model-value="(v) => onToggle(col, v)"
          />
        </label>

        <el-button
          size="small"
          text
          type="danger"
          :icon="Delete"
          title="删除这一列（恢复默认表头可找回）"
          @click="removeColumn(i)"
        />
      </div>
    </div>

    <div class="editor-foot">
      <el-button :icon="Plus" @click="addCustom('备注')">添加空白列</el-button>
      <el-button text @click="addCustom('联系电话')">+ 联系电话</el-button>
      <el-button text @click="addCustom('备注')">+ 备注</el-button>
    </div>
  </div>
</template>

<style scoped>
.editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.col-list {
  display: grid;
  gap: 8px;
}
.col-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 12px;
  border: 1px solid rgba(190, 215, 248, 0.7);
  border-radius: 12px;
  background: #f7fbff;
}
.col-row.hidden {
  opacity: 0.55;
  background: #f4f6f8;
}
.col-move {
  display: flex;
  flex-direction: column;
}
.col-move :deep(.el-button) {
  margin-left: 0;
  height: 18px;
  padding: 0 4px;
}
.col-title {
  width: 150px;
  flex: 0 1 150px;
}
.col-kind {
  flex: none;
}
.col-field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: #7d90a6;
}
.col-width {
  width: 76px;
}
.col-del-spacer {
  width: 32px;
  flex: none;
}
.editor-foot {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 14px;
}
.editor-foot :deep(.el-button) {
  margin-left: 0;
}
@media (max-width: 560px) {
  .col-title {
    flex: 1 1 120px;
    width: auto;
  }
  .col-del-spacer {
    display: none;
  }
}
</style>
