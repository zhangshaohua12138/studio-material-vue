import { computed, reactive, ref, watch } from 'vue'
import { defaultSignColumns, normalizeSignColumns } from '../utils/signColumns.js'
import { defaultCertificate, normalizeCertificate } from '../utils/certificate.js'
import {

  blankMeetingData,
  buildMeetingLibrary,
  createMeetingRecord,
  duplicateMeetingRecord,
  nextCurrentAfterDelete,
} from '../utils/meetings.js'
// structuredClone cannot clone Vue reactive proxies; state is JSON-safe
function cloneData(v){ return v==null? v : JSON.parse(JSON.stringify(v)) }

/* 本地缓存：多会议记录存浏览器 localStorage，不发任何网络请求。
   v2 结构：{ meetings: [{id, createdAt, updatedAt, data}], currentId }。
   旧版 v1 单份配置首次打开时自动迁移为第一条会议，内容不丢。 */

export const STORAGE_KEY = 'studio-material-vue:config:v1'
export const MEETINGS_KEY = 'studio-material-vue:meetings:v2'

/** 与原版完全相同的默认值。 */
export const DEFAULTS = {
  title: '全区安全生产工作会议',
  org: 'XX 区应急管理局',
  date: '2026-12-18 09:00',
  place: '区政务中心 3 号楼报告厅',
  list: [
    '张建国,区委办公室,主任,A-01',
    '李海涛,区应急管理局,副局长,A-02',
    '王丽娟,区应急管理局,科长,A-03',
    '陈志强,区公安分局,副大队长,A-04',
    '赵明远,区消防救援大队,大队长,A-05',
    '刘洋,区市场监管局,局长,A-06',
    '孙晓红,区住建局,副局长,A-07',
    '周文斌,城东街道办事处,主任,B-01',
    '吴秀兰,城西街道办事处,副主任,B-02',
    '郑国庆,区交通运输局,科长,B-03',
  ].join('\n'),
  paper: 'landscape',
  margin: 10,
  cardSize: 18,
  rows: 18,
  printTypes: ['cards', 'sign', 'badge'],
  signColumns: defaultSignColumns(),
  certificate: defaultCertificate(),
}

/** 把任意来源的配置与默认值合并修复（老缓存/迁移数据都能平滑升级）。 */
export function normalizeConfig(saved) {
  const merged = { ...cloneData(DEFAULTS), ...(saved && typeof saved === 'object' ? saved : {}) }
  if (typeof merged.list !== 'string') merged.list = DEFAULTS.list
  if (!Array.isArray(merged.printTypes)) merged.printTypes = [...DEFAULTS.printTypes]
  merged.printTypes = merged.printTypes.filter((t) =>
    ['cards', 'sign', 'badge', 'cert'].includes(t),
  )
  merged.paper = merged.paper === 'portrait' ? 'portrait' : 'landscape'
  merged.margin = Number(merged.margin) || DEFAULTS.margin
  merged.cardSize = Number(merged.cardSize) || DEFAULTS.cardSize
  merged.rows = Number(merged.rows) || DEFAULTS.rows
  merged.signColumns = normalizeSignColumns(saved?.signColumns)
  merged.certificate = normalizeCertificate(saved?.certificate)
  return merged
}

function loadLibrary() {
  let v2raw = null
  let v1raw = null
  try {
    v2raw = localStorage.getItem(MEETINGS_KEY)
    v1raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    /* 隐私模式读不到就用默认 */
  }
  return buildMeetingLibrary({ v2raw, v1raw, defaults: DEFAULTS, normalizeData: normalizeConfig })
}

/**
 * 返回当前会议的响应式 config（各页面照旧直接读写），
 * 以及会议记录的增删切换。改动防抖 300ms 后写入 localStorage，
 * 并同步进当前会议记录、刷新其 updatedAt。
 */
export function useLocalConfig() {
  const library = loadLibrary()
  const meetings = ref(library.meetings)
  const currentId = ref(library.currentId)
  const current = computed(
    () => meetings.value.find((m) => m.id === currentId.value) || meetings.value[0],
  )
  const config = reactive(cloneData(current.value.data))
  const savedAt = ref(null)
  let timer = null
  let loading = false

  function persist() {
    try {
      localStorage.setItem(
        MEETINGS_KEY,
        JSON.stringify({ meetings: meetings.value, currentId: currentId.value }),
      )
      savedAt.value = new Date()
    } catch {
      /* 写不进去时静默失败，功能本身不受影响 */
    }
  }

  function schedulePersist() {
    clearTimeout(timer)
    timer = setTimeout(persist, 300)
  }

  function syncCurrent(touch) {
    const record = current.value
    if (!record) return
    record.data = cloneData({ ...config })
    if (touch) record.updatedAt = Date.now()
  }

  watch(
    config,
    () => {
      if (loading) return
      syncCurrent(true)
      schedulePersist()
    },
    { deep: true },
  )

  persist()

  function loadIntoConfig(record) {
    loading = true
    Object.assign(config, cloneData(record.data))
    setTimeout(() => {
      loading = false
    }, 0)
  }

  function switchMeeting(id) {
    if (id === currentId.value) return false
    const target = meetings.value.find((m) => m.id === id)
    if (!target) return false
    syncCurrent(false)
    currentId.value = id
    loadIntoConfig(target)
    persist()
    return true
  }

  function createMeeting(name) {
    syncCurrent(false)
    const record = createMeetingRecord(blankMeetingData(DEFAULTS, name))
    meetings.value = [record, ...meetings.value]
    currentId.value = record.id
    loadIntoConfig(record)
    persist()
    return record
  }

  function duplicateMeeting(id) {
    syncCurrent(false)
    const source = meetings.value.find((m) => m.id === id)
    if (!source) return null
    const copy = duplicateMeetingRecord(source)
    const idx = meetings.value.findIndex((m) => m.id === id)
    meetings.value = [...meetings.value.slice(0, idx + 1), copy, ...meetings.value.slice(idx + 1)]
    persist()
    return copy
  }

  function deleteMeeting(id) {
    if (meetings.value.length <= 1) return false
    const nextId = nextCurrentAfterDelete(meetings.value, id, currentId.value)
    meetings.value = meetings.value.filter((m) => m.id !== id)
    if (nextId !== currentId.value) {
      currentId.value = nextId
      loadIntoConfig(current.value)
    }
    persist()
    return true
  }

  function resetToDefaults() {
    Object.assign(config, cloneData(DEFAULTS))
  }

  return {
    config,
    savedAt,
    resetToDefaults,
    meetings,
    currentId,
    currentMeeting: current,
    switchMeeting,
    createMeeting,
    duplicateMeeting,
    deleteMeeting,
  }
}
