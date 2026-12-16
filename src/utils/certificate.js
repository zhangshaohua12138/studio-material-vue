/* 证书生成：纯数据逻辑（可独立测试）。
   与当前会议名单共用：一人一张、横版 A4。
   正文模板占位符：{姓名} {单位} {职务} {座位号} {会议名称} {颁发单位} {日期}
   也兼容 {{姓名}} 写法与英文 {name}/{org}/{duty}/{seat}/{title}/{issuer}/{date}。 */

export const CERT_TYPES = ['荣誉证书', '结业证书', '培训证书', '聘书', '感谢信']

export function defaultCertificate() {
  return {
    title: '荣誉证书',
    issuer: 'XX 区应急管理局',
    date: '2026年12月18日',
    body: '兹证明 {姓名} 同志参加了「{会议名称}」，表现优秀，特发此证，以资鼓励。',
    signOff: '',
  }
}

/** 把本地缓存/旧数据里的证书设置规整成可用对象（缺字段回默认，空字符串保留用户清空意图）。 */
export function normalizeCertificate(saved) {
  const d = defaultCertificate()
  if (!saved || typeof saved !== 'object') return d
  const out = { ...d }
  for (const k of Object.keys(d)) {
    if (typeof saved[k] === 'string') out[k] = saved[k]
  }
  if (!out.title.trim()) out.title = d.title
  if (!out.body.trim()) out.body = d.body
  return out
}

function placeholderValues(person, cert, meeting) {
  return {
    姓名: person?.name || '',
    单位: person?.org || '',
    职务: person?.duty || '',
    座位号: person?.seat || '',
    会议名称: meeting?.title || '',
    颁发单位: cert?.issuer || meeting?.org || '',
    日期: cert?.date || '',
    name: person?.name || '',
    org: person?.org || '',
    duty: person?.duty || '',
    seat: person?.seat || '',
    title: meeting?.title || '',
    issuer: cert?.issuer || meeting?.org || '',
    date: cert?.date || '',
  }
}

/** 模板替换：未知占位符原样保留，方便用户发现写错。 */
export function renderCertBody(template, person, cert, meeting) {
  const values = placeholderValues(person, cert, meeting)
  return String(template || '').replace(/\{\{?\s*([^{}]+?)\s*\}?\}\}?/g, (m, key) =>
    Object.prototype.hasOwnProperty.call(values, key.trim()) ? values[key.trim()] : m,
  )
}

/**
 * 按名单批量生成证书数据：一人一页，页数恒等于人数。
 * @returns {{index:number, person:object, title:string, body:string,
 *            issuer:string, date:string, signOff:string}[]}
 */
export function buildCertificates(people, certInput, meeting = {}) {
  const cert = normalizeCertificate(certInput)
  const issuer = cert.issuer.trim() || (meeting.org || '').trim()
  return (Array.isArray(people) ? people : []).map((person, i) => ({
    index: i + 1,
    person,
    title: cert.title.trim(),
    body: renderCertBody(cert.body, person, { ...cert, issuer }, meeting),
    issuer,
    date: cert.date.trim(),
    signOff: cert.signOff.trim() || issuer,
  }))
}
