import { reactive, ref, watch } from 'vue'
import { defaultSignColumns, normalizeSignColumns } from '../utils/signColumns.js'

/* 本地缓存：整份配置（含名单文本与物料设置）存浏览器 localStorage，
   不发任何网络请求。独立部署、离线打开都能用，刷新不丢。 */

export const STORAGE_KEY = 'studio-material-vue:config:v1'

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
  paper: 'landscape', // landscape 横向 / portrait 纵向
  margin: 10, // 页边距 mm
  cardSize: 18, // 桌牌字号 mm
  rows: 18, // 签到表每页行数
  printTypes: ['cards', 'sign', 'badge'],
  signColumns: defaultSignColumns(), // 签到表表头（列名/显隐/顺序/宽度/自定义列）
}

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(DEFAULTS)
    const saved = JSON.parse(raw)
    // 与默认值合并：以后新增字段时老缓存也能平滑升级；类型不对就回退默认
    const merged = { ...structuredClone(DEFAULTS), ...saved }
    if (typeof merged.list !== 'string') merged.list = DEFAULTS.list
    if (!Array.isArray(merged.printTypes)) merged.printTypes = [...DEFAULTS.printTypes]
    merged.paper = merged.paper === 'portrait' ? 'portrait' : 'landscape'
    merged.margin = Number(merged.margin) || DEFAULTS.margin
    merged.cardSize = Number(merged.cardSize) || DEFAULTS.cardSize
    merged.rows = Number(merged.rows) || DEFAULTS.rows
    merged.signColumns = normalizeSignColumns(saved.signColumns)
    return merged
  } catch {
    return structuredClone(DEFAULTS)
  }
}

/**
 * 返回响应式 config；任何改动防抖 300ms 后写入 localStorage。
 * savedAt 为最近一次保存的时间（null 表示尚未保存过），供界面显示「本地已保存」。
 */
export function useLocalConfig() {
  const config = reactive(loadInitial())
  const savedAt = ref(null)
  let timer = null

  watch(
    config,
    () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
          savedAt.value = new Date()
        } catch {
          // 隐私模式等场景写不进去时静默失败，功能本身不受影响
        }
      }, 300)
    },
    { deep: true },
  )

  /** 恢复默认（调用方负责先弹确认框）。 */
  function resetToDefaults() {
    Object.assign(config, structuredClone(DEFAULTS))
  }

  return { config, savedAt, resetToDefaults }
}
