import { computed, inject, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useLocalConfig } from './useLocalConfig.js'
import { parsePeople, exportRosterCsv, exportSignCsv } from '../utils/people.js'

/* 全局共享状态：App 创建一份，通过 provide/inject 分发给各页面，
   保证会议设置、名单、预览、打印看到的是同一份 config。 */

export const MATERIAL_STORE_KEY = Symbol('material-store')

export function createMaterialStore() {
  const {
    config, savedAt, resetToDefaults,
    meetings, currentId, currentMeeting,
    switchMeeting, createMeeting, duplicateMeeting, deleteMeeting,
  } = useLocalConfig()

  const people = computed(() => parsePeople(config.list))
  const paper = computed(() =>
    config.paper === 'portrait' ? { w: 210, h: 297 } : { w: 297, h: 210 },
  )

  /* 页数统计（与各预览组件相同的分页算法）；任意一份会议配置都能算 */
  function calcPageCounts(cfg, n) {
    if (!n) return { cards: 0, sign: 0, badge: 0, cert: 0 }
    const p = cfg.paper === 'portrait' ? { w: 210, h: 297 } : { w: 297, h: 210 }
    const contentH = p.h - 2 * cfg.margin
    const avail = Math.max(60, contentH - 30 - 12)
    let want = parseInt(cfg.rows, 10) || 18
    const rowH = avail / want
    if (rowH < 6) want = Math.max(5, Math.floor(avail / 6))
    else if (rowH > 14) want = Math.ceil(avail / 14)
    const contentW = p.w - 2 * cfg.margin
    const cols = Math.max(1, Math.floor((contentW + 3) / 93))
    const badgeRows = Math.max(1, Math.floor((contentH + 3) / 133))
    return { cards: n, sign: Math.ceil(n / want), badge: Math.ceil(n / (cols * badgeRows)), cert: n }
  }
  const pageCounts = computed(() => calcPageCounts(config, people.value.length))

  /* 会议记录摘要：工作台列表用（人数/页数按各自配置算），最近修改在前 */
  const meetingSummaries = computed(() =>
    [...meetings.value]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((m) => {
        const isCurrent = m.id === currentId.value
        const count = isCurrent ? people.value.length : parsePeople(m.data.list).length
        const pages = calcPageCounts(isCurrent ? config : m.data, count)
        return {
          id: m.id,
          createdAt: m.createdAt,
          updatedAt: m.updatedAt,
          title: (isCurrent ? config.title : m.data.title) || '未命名会议',
          org: isCurrent ? config.org : m.data.org,
          date: isCurrent ? config.date : m.data.date,
          place: isCurrent ? config.place : m.data.place,
          peopleCount: count,
          totalPages: pages.cards + pages.sign + pages.badge + pages.cert,
          isCurrent,
        }
      }),
  )

  const savedText = computed(() => {
    if (!savedAt.value) return '本地保存'
    const t = savedAt.value
    const hh = String(t.getHours()).padStart(2, '0')
    const mm = String(t.getMinutes()).padStart(2, '0')
    const ss = String(t.getSeconds()).padStart(2, '0')
    return `本地已保存 ${hh}:${mm}:${ss}`
  })

  /* 打印：动态 @page（方向 + 边距 0，边距由纸面 padding 实现） */
  watch(
    () => config.paper,
    (value) => {
      let style = document.getElementById('material-page-style')
      if (!style) {
        style = document.createElement('style')
        style.id = 'material-page-style'
        document.head.appendChild(style)
      }
      // 证书固定横版 A4：用命名页，与纵向物料同批打印也不冲突
      style.textContent =
        `@page { size: A4 ${value === 'portrait' ? 'portrait' : 'landscape'}; margin: 0; }` +
        `@page certificate { size: A4 landscape; margin: 0; }` +
        `.print-host .panel-view[data-type="cert"] .mt-sheet { page: certificate; }`
    },
    { immediate: true },
  )

  /* 打印区（PrintHost）常驻渲染四类物料、屏幕上隐藏；
     打印时只显示带 is-print 的类型，其余管理端界面全部隐藏（见 material.css）。 */
  function applyPrintSelection(types) {
    document.querySelectorAll('.print-host .panel-view').forEach((el) => {
      el.classList.toggle('is-print', types.includes(el.dataset.type))
    })
  }
  function clearPrintSelection() {
    document
      .querySelectorAll('.print-host .panel-view.is-print')
      .forEach((el) => el.classList.remove('is-print'))
  }

  function printTypes(types) {
    if (!types.length) {
      ElMessage.warning('至少勾选一种物料再打印。')
      return
    }
    if (!people.value.length) {
      ElMessage.warning('名单是空的，先贴人再打印。')
      return
    }
    applyPrintSelection(types)
    window.print()
    setTimeout(clearPrintSelection, 800)
  }

  /** 一键打印全部：只打「会议设置」里勾选的类型。 */
  const printAll = () => printTypes([...config.printTypes])
  /** 打印某一种物料（预览页按钮）。 */
  const printOne = (type) => printTypes([type])

  /* Ctrl+P / 浏览器菜单打印时，同样按勾选类型出纸 */
  function onBeforePrint() {
    applyPrintSelection([...config.printTypes])
  }
  function onAfterPrint() {
    clearPrintSelection()
  }

  /* CSV 导入 */
  function onImportFile(file) {
    const raw = file?.raw
    if (!raw) return
    const reader = new FileReader()
    reader.onload = () => {
      config.list = String(reader.result || '')
      ElMessage.success(`已导入名单，共 ${parsePeople(config.list).length} 人`)
    }
    reader.onerror = () => ElMessage.error('文件读取失败，请确认是 CSV / TXT 文本文件。')
    reader.readAsText(raw, 'utf-8')
  }

  function guardPeople(action) {
    if (!people.value.length) {
      ElMessage.warning('名单是空的。')
      return
    }
    action()
  }

  const exportRoster = () => guardPeople(() => exportRosterCsv(config, people.value))
  const exportSign = () => guardPeople(() => exportSignCsv(config, people.value))

  async function onReset() {
    try {
      await ElMessageBox.confirm(
        '恢复默认会议信息、示例名单和物料设置？当前内容会被覆盖。',
        '恢复默认数据',
        { confirmButtonText: '恢复默认', cancelButtonText: '取消', type: 'warning' },
      )
    } catch {
      return // 用户取消
    }
    resetToDefaults()
    ElMessage.success('已恢复默认内容')
  }

  return {
    config,
    savedAt,
    savedText,
    people,
    paper,
    pageCounts,
    printAll,
    printOne,
    onBeforePrint,
    onAfterPrint,
    onImportFile,
    exportRoster,
    exportSign,
    onReset,
    meetings,
    currentId,
    currentMeeting,
    meetingSummaries,
    switchMeeting,
    createMeeting,
    duplicateMeeting,
    deleteMeeting,
  }
}

export function useMaterialStore() {
  const store = inject(MATERIAL_STORE_KEY)
  if (!store) throw new Error('material store 未注入')
  return store
}
