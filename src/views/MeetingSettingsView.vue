<script setup>
import { useMaterialStore } from '../composables/useMaterialStore.js'
import SignHeaderEditor from '../components/SignHeaderEditor.vue'
import { CERT_TYPES } from '../utils/certificate.js'

/* 会议设置：会议信息 + 物料设置 + 打印内容勾选（改动自动存本地）。 */
const { config } = useMaterialStore()
</script>

<template>
  <el-card shadow="never" class="settings-card">
    <el-form label-position="top" :model="config">
      <div class="sec-title form-sec">会议信息</div>
      <el-row :gutter="16">
        <el-col :xs="24" :sm="12">
          <el-form-item label="会议名称">
            <el-input v-model="config.title" placeholder="全区安全生产工作会议" clearable />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item label="主办单位">
            <el-input v-model="config.org" placeholder="XX 区应急管理局" clearable />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item label="会议时间">
            <el-input v-model="config.date" placeholder="2026-12-18 09:00" clearable />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item label="会议地点">
            <el-input v-model="config.place" placeholder="区政务中心 3 号楼报告厅" clearable />
          </el-form-item>
        </el-col>
      </el-row>

      <div class="sec-title form-sec">物料设置</div>
      <el-row :gutter="16">
        <el-col :xs="12" :sm="6">
          <el-form-item label="纸张">
            <el-select v-model="config.paper" style="width: 100%">
              <el-option label="A4 横向" value="landscape" />
              <el-option label="A4 纵向" value="portrait" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="12" :sm="6">
          <el-form-item label="页边距">
            <el-select v-model="config.margin" style="width: 100%">
              <el-option v-for="m in [5, 8, 10, 12, 15, 20]" :key="m" :label="m + ' mm'" :value="m" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="12" :sm="6">
          <el-form-item label="桌牌字号">
            <el-select v-model="config.cardSize" style="width: 100%">
              <el-option label="12 mm（小）" :value="12" />
              <el-option label="15 mm（中）" :value="15" />
              <el-option label="18 mm（大）" :value="18" />
              <el-option label="22 mm（特大）" :value="22" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="12" :sm="6">
          <el-form-item label="签到表每页行数">
            <el-select v-model="config.rows" style="width: 100%">
              <el-option v-for="r in [14, 16, 18, 20, 24, 28]" :key="r" :label="r + ' 行'" :value="r" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <div class="sec-title form-sec">打印内容</div>
      <el-form-item label="一键打印全部时打印以下物料">
        <el-checkbox-group v-model="config.printTypes" class="print-checks">
          <el-checkbox value="cards" label="桌牌" />
          <el-checkbox value="sign" label="签到表" />
          <el-checkbox value="badge" label="参会证" />
          <el-checkbox value="cert" label="证书" />
        </el-checkbox-group>
      </el-form-item>
    </el-form>
  </el-card>

  <el-card shadow="never" class="settings-card sign-card">
    <el-form label-position="top" :model="config.certificate">
      <div class="sec-title form-sec">证书设置</div>
      <el-row :gutter="16">
        <el-col :xs="24" :sm="8">
          <el-form-item label="证书标题">
            <el-select
              v-model="config.certificate.title"
              filterable
              allow-create
              default-first-option
              style="width: 100%"
              placeholder="荣誉证书"
            >
              <el-option v-for="t in CERT_TYPES" :key="t" :label="t" :value="t" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="8">
          <el-form-item label="颁发单位">
            <el-input
              v-model="config.certificate.issuer"
              placeholder="留空则用主办单位"
              clearable
            />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="8">
          <el-form-item label="颁发日期">
            <el-input v-model="config.certificate.date" placeholder="2026年12月18日" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="正文模板">
            <el-input
              v-model="config.certificate.body"
              type="textarea"
              :rows="3"
              spellcheck="false"
              placeholder="兹证明 {姓名} 同志参加了「{会议名称}」，特发此证。"
            />
            <div class="form-hint">
              占位符：{姓名} {单位} {职务} {座位号} {会议名称} {颁发单位} {日期}，按当前会议名单一人一页批量生成，横版
              A4。在上方「打印内容」勾选证书后，一键打印全部会一并打出。
            </div>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item label="落款">
            <el-input
              v-model="config.certificate.signOff"
              placeholder="留空则用颁发单位"
              clearable
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </el-card>

  <el-card shadow="never" class="settings-card sign-card">
    <SignHeaderEditor />
  </el-card>
</template>

<style scoped>
.settings-card {
  max-width: 880px;
}
.print-checks {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.form-sec { margin: 6px 0 16px; }
.form-sec:not(:first-child) { margin-top: 22px; }
.sign-card { margin-top: 16px; }
.form-hint {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: #7d90a6;
}
</style>
