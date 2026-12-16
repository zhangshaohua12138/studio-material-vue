
// structuredClone cannot clone Vue reactive proxies; state is JSON-safe
function cloneData(v){ return v==null? v : JSON.parse(JSON.stringify(v)) }
/* 多会议记录：纯数据逻辑（可独立测试）。
   每条会议 = { id, createdAt, updatedAt, data }，data 为整份配置
   （会议信息、名单文本、打印设置、签到表表头、打印勾选）。 */

export function newMeetingId(now = Date.now()) {
  return `m-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function blankMeetingData(defaults, name) {
  const data = cloneData(defaults)
  data.title = (name || '').trim() || '未命名会议'
  data.org = ''
  data.date = ''
  data.place = ''
  data.list = ''
  if (data.certificate && typeof data.certificate === 'object') {
    data.certificate = { ...data.certificate, issuer: '', date: '', signOff: '' }
  }
  return data
}

export function createMeetingRecord(data, now = Date.now()) {
  return { id: newMeetingId(now), createdAt: now, updatedAt: now, data: cloneData(data) }
}

/** 校验/修复一条会议记录；data 归一化由调用方传入的 normalizeData 负责。 */
export function normalizeMeeting(raw, normalizeData, now = Date.now()) {
  if (!raw || typeof raw !== 'object' || !raw.data || typeof raw.data !== 'object') return null
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newMeetingId(now),
    createdAt: Number(raw.createdAt) || now,
    updatedAt: Number(raw.updatedAt) || Number(raw.createdAt) || now,
    data: normalizeData(raw.data),
  }
}

/**
 * 从 localStorage 原始内容构建会议库。
 * - v2 已存在且有效：直接用（修复 currentId 指向不存在的会议）。
 * - 只有旧版单份配置（v1）：迁移为第一条会议，内容原样保留。
 * - 都没有：用默认配置建第一条会议。
 */
export function buildMeetingLibrary({ v2raw, v1raw, defaults, normalizeData, now = Date.now() }) {
  try {
    if (v2raw) {
      const parsed = JSON.parse(v2raw)
      const meetings = (Array.isArray(parsed?.meetings) ? parsed.meetings : [])
        .map((m) => normalizeMeeting(m, normalizeData, now))
        .filter(Boolean)
      if (meetings.length) {
        const currentId = meetings.some((m) => m.id === parsed.currentId)
          ? parsed.currentId
          : meetings[0].id
        return { meetings, currentId, migrated: false }
      }
    }
  } catch {
    /* v2 损坏则落到 v1/默认，避免白屏丢数据 */
  }
  if (v1raw) {
    try {
      const data = normalizeData(JSON.parse(v1raw))
      const record = createMeetingRecord(data, now)
      return { meetings: [record], currentId: record.id, migrated: true }
    } catch {
      /* 继续走默认 */
    }
  }
  const record = createMeetingRecord(cloneData(defaults), now)
  return { meetings: [record], currentId: record.id, migrated: false }
}

export function duplicateMeetingRecord(record, now = Date.now()) {
  const copy = createMeetingRecord(record.data, now)
  const title = (copy.data.title || '未命名会议').trim() || '未命名会议'
  copy.data.title = title.endsWith('（副本）') ? title : `${title}（副本）`
  return copy
}

/** 删除后应切换到的会议 id：删的不是当前则不变；是当前则选最近修改的另一条。 */
export function nextCurrentAfterDelete(meetings, deletedId, currentId) {
  if (deletedId !== currentId) return currentId
  const rest = meetings.filter((m) => m.id !== deletedId)
  if (!rest.length) return currentId
  return [...rest].sort((a, b) => b.updatedAt - a.updatedAt)[0].id
}
