import { cellValue, columnTitle, visibleSignColumns } from './signColumns.js'

/* 名单解析与 CSV 工具 —— 从原版 studio-material 的 tool-material.js 忠实移植。
   解析规则：逗号 / 分号 / 制表符 / 中文逗号 / 顿号都认，字段可用双引号包裹（含分隔符），
   带表头自动跳过，带序号列（无表头）自动去掉。 */

/** 把一行文本按分隔符切开，处理双引号包裹与 "" 转义。 */
export function splitLine(line) {
  const out = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line.charAt(i)
    if (quoted) {
      if (c === '"') {
        if (line.charAt(i + 1) === '"') {
          cur += '"'
          i++
        } else {
          quoted = false
        }
      } else {
        cur += c
      }
    } else if (c === '"') {
      quoted = true
    } else if (c === ',' || c === ';' || c === '\t' || c === '，' || c === '、' || c === '；') {
      out.push(cur)
      cur = ''
    } else {
      cur += c
    }
  }
  out.push(cur)
  return out.map((x) => x.trim())
}

/**
 * 解析名单文本为人员数组。
 * 每行：姓名,单位,职务,座位号（后三列可留空）。
 * @returns {{name:string, org:string, duty:string, seat:string}[]}
 */
export function parsePeople(text) {
  const rows = String(text || '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(splitLine)
    .filter((r) => r.join('').trim() !== '')
  if (!rows.length) return []
  // 表头：任一格是「姓名/名字/序号」这类词就跳过整行
  let headerHadIndex = false
  if (rows[0].some((c) => /^(序号|编号|姓名|名字|name|单位|职务|座位号?)$/i.test(c))) {
    headerHadIndex = /^(序号|编号)$/.test(rows[0][0] || '')
    rows.shift()
  }
  if (!rows.length) return []
  // 有些表格没表头但带序号列：首行第一个纯数字、第二列有字，就去掉序号列
  // （表头明确带序号列时同样去掉，哪怕只有一行数据——原版此处有个小 bug，一并修掉）
  const dropNo =
    (headerHadIndex || rows.length > 1) &&
    /^\d+$/.test(rows[0][0] || '') &&
    (rows[0][1] || '') !== ''
  const out = []
  for (const raw of rows) {
    const r = dropNo ? raw.slice(1) : raw
    const name = r[0] || ''
    if (!name || /^(序号|编号)$/i.test(name)) continue
    out.push({ name, org: r[1] || '', duty: r[2] || '', seat: r[3] || '' })
  }
  return out
}

/** 数字补零，如参会证编号 001。 */
export function pad(n, w = 3) {
  let s = String(n)
  while (s.length < w) s = '0' + s
  return s
}

/**
 * 中文按字宽估算字号：名字越长字号越小，保证不溢出（与原版一致）。
 * @param {number} baseMm 期望字号（mm）
 * @param {number} availMm 可用宽度（mm）
 * @param {string} str 文本
 * @param {number} [hardMax] 字号上限（mm）
 */
export function fitSize(baseMm, availMm, str, hardMax) {
  const n = String(str || '').replace(/\s/g, '').length || 1
  const byWidth = availMm / (n * 1.06)
  let size = Math.min(baseMm, byWidth)
  if (hardMax) size = Math.min(size, hardMax)
  return Math.max(3.2, Math.round(size * 10) / 10)
}

/* ---------------- CSV 导出 ---------------- */

function csvCell(v) {
  const s = String(v == null ? '' : v)
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

function downloadCsv(filename, rows) {
  const text = rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
  // UTF-8 BOM：Excel 直接认中文，不乱码
  const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    URL.revokeObjectURL(a.href)
    a.remove()
  }, 1000)
}

function safeName(s) {
  return String(s || '会议').replace(/[\\/:*?"<>|]/g, '')
}

/** 导出参会名单 CSV（含序号）。 */
export function exportRosterCsv(cfg, people) {
  const rows = [['序号', '姓名', '单位', '职务', '座位号']]
  people.forEach((p, i) => rows.push([i + 1, p.name, p.org, p.duty, p.seat]))
  downloadCsv(`参会名单_${safeName(cfg.title)}.csv`, rows)
}

/** 导出签到表 CSV（含表头信息与签名空列）。 */
export function exportSignCsv(cfg, people) {
  const rows = [
    [`${cfg.title} 签到表`],
    ['会议时间', cfg.date],
    ['会议地点', cfg.place],
    ['主办单位', cfg.org],
    [],
    visibleSignColumns(cfg.signColumns).map(columnTitle),
  ]
  const cols = visibleSignColumns(cfg.signColumns)
  people.forEach((p, i) => rows.push(cols.map((c) => cellValue(c, p, i + 1))))
  downloadCsv(`签到表_${safeName(cfg.title)}.csv`, rows)
}
