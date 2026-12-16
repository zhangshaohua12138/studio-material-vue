/* 签到表表头（列）配置：可改名、显隐、排序、调宽、可加空白自定义列。
   内置列 field: index/name/org/duty/seat/sign；自定义列 field='custom'，单元格留空手写。
   width 为权重 1-5，渲染时按可见列权重归一化成百分比。 */

export const BUILTIN_COLUMNS = [
  { id: 'index', field: 'index', title: '序号', width: 1 },
  { id: 'name', field: 'name', title: '姓名', width: 2 },
  { id: 'org', field: 'org', title: '单位', width: 4 },
  { id: 'duty', field: 'duty', title: '职务', width: 2 },
  { id: 'seat', field: 'seat', title: '座位', width: 1 },
  { id: 'sign', field: 'sign', title: '签名', width: 3 },
]

export function defaultSignColumns() {
  return BUILTIN_COLUMNS.map((c) => ({ ...c, visible: true }))
}

const builtinById = new Map(BUILTIN_COLUMNS.map((c) => [c.id, c]))

function clampWidth(w, fallback = 2) {
  const n = Number(w)
  if (!Number.isFinite(n)) return fallback
  return Math.min(5, Math.max(1, Math.round(n)))
}

/**
 * 把本地缓存里的表头配置规整成可用数组（老缓存没有该字段时回默认）：
 * - 内置列只保留一份、缺失的补回末尾；自定义列保留；
 * - 空标题回退默认名（自定义列回退「自定义列」）；宽度钳到 1-5；
 * - 至少一列可见（全隐藏时强制显示姓名列）。
 */
export function normalizeSignColumns(saved) {
  if (!Array.isArray(saved) || !saved.length) return defaultSignColumns()
  const out = []
  const seenBuiltin = new Set()
  const seenIds = new Set()
  for (const raw of saved) {
    if (!raw || typeof raw !== 'object') continue
    const builtin = builtinById.get(raw.id)
    if (builtin) {
      if (seenBuiltin.has(builtin.id)) continue
      seenBuiltin.add(builtin.id)
      seenIds.add(builtin.id)
      out.push({
        id: builtin.id,
        field: builtin.field,
        title: String(raw.title || '').trim() || builtin.title,
        visible: raw.visible !== false,
        width: clampWidth(raw.width, builtin.width),
      })
    } else if (raw.field === 'custom' || String(raw.id || '').startsWith('custom')) {
      let id = String(raw.id || '')
      if (!id || seenIds.has(id)) id = newCustomId()
      seenIds.add(id)
      out.push({
        id,
        field: 'custom',
        title: String(raw.title || '').trim() || '自定义列',
        visible: raw.visible !== false,
        width: clampWidth(raw.width, 2),
      })
    }
  }
  for (const b of BUILTIN_COLUMNS) {
    if (!seenBuiltin.has(b.id)) out.push({ ...b, visible: true })
  }
  if (!out.some((c) => c.visible)) {
    const name = out.find((c) => c.id === 'name') || out[0]
    if (name) name.visible = true
  }
  return out
}

let customSeq = 0
export function newCustomId() {
  customSeq += 1
  return `custom-${Date.now().toString(36)}-${customSeq}`
}

export function makeCustomColumn(title = '备注') {
  return { id: newCustomId(), field: 'custom', title, visible: true, width: 2 }
}

/** 显示用标题：空标题回退默认名。 */
export function columnTitle(col) {
  const t = String(col?.title || '').trim()
  if (t) return t
  return builtinById.get(col?.id)?.title || '自定义列'
}

/** 可见列（至少一列，兜底姓名列）。 */
export function visibleSignColumns(columns) {
  const cols = normalizeSignColumns(columns)
  const vis = cols.filter((c) => c.visible)
  return vis.length ? vis : cols.slice(0, 1)
}

/** 可见列宽度百分比（归一化到 100）。 */
export function columnWidths(columns) {
  const vis = visibleSignColumns(columns)
  const total = vis.reduce((s, c) => s + clampWidth(c.width), 0) || 1
  return vis.map((c) => (clampWidth(c.width) / total) * 100)
}

/** 某列在某人一行的单元格内容；序号列用行号，签名/自定义列留空。 */
export function cellValue(col, person, rowNumber) {
  switch (col?.field) {
    case 'index':
      return rowNumber
    case 'name':
      return person?.name || ''
    case 'org':
      return person?.org || ''
    case 'duty':
      return person?.duty || ''
    case 'seat':
      return person?.seat || ''
    default:
      return '' // sign / custom：手写留空
  }
}

/** 上移/下移一列（返回新数组，越界原样返回）。 */
export function moveColumn(columns, index, delta) {
  const out = [...columns]
  const target = index + delta
  if (index < 0 || index >= out.length || target < 0 || target >= out.length) return out
  ;[out[index], out[target]] = [out[target], out[index]]
  return out
}
