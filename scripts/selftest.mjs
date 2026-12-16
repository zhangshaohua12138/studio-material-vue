/* 核心逻辑自测：node scripts/selftest.mjs
   覆盖：证书批量生成页数=人数、模板占位符替换、多份名单合并去重计数。 */
import assert from 'node:assert/strict'
import { buildCertificates, renderCertBody, normalizeCertificate } from '../src/utils/certificate.js'
import { mergePeople, peopleToListText, personKey } from '../src/utils/mergeRoster.js'
import { parsePeople } from '../src/utils/people.js'

let passed = 0
function check(name, fn) {
  fn()
  passed += 1
  console.log(`  ✓ ${name}`)
}

console.log('证书生成')
const meeting = { title: '全区安全生产工作会议', org: '区应急管理局' }
const people = parsePeople('张建国,区委办公室,主任,A-01\n李海涛,区应急管理局,副局长,A-02\n王丽娟,区应急管理局,科长,A-03')
const cert = {
  title: '结业证书',
  issuer: '区应急管理局',
  date: '2026年12月18日',
  body: '兹证明 {姓名}（{单位} {职务}）参加了「{会议名称}」，特发此证。颁发单位：{{颁发单位}}，日期：{日期}。',
  signOff: '',
}
check('页数 = 人数（一人一页）', () => {
  const certs = buildCertificates(people, cert, meeting)
  assert.equal(certs.length, 3)
  assert.equal(certs.length, people.length)
  assert.deepEqual(certs.map((c) => c.index), [1, 2, 3])
  assert.equal(buildCertificates([], cert, meeting).length, 0)
})
check('模板替换 {姓名}/{单位}/{职务}/{会议名称}/{{颁发单位}}/{日期}', () => {
  const [first] = buildCertificates(people, cert, meeting)
  assert.equal(
    first.body,
    '兹证明 张建国（区委办公室 主任）参加了「全区安全生产工作会议」，特发此证。颁发单位：区应急管理局，日期：2026年12月18日。',
  )
  assert.equal(first.title, '结业证书')
  assert.equal(first.signOff, '区应急管理局') // 落款留空回退颁发单位
})
check('英文占位符与未知占位符保留', () => {
  assert.equal(
    renderCertBody('{name} / {org} / {不存在}', people[1], cert, meeting),
    '李海涛 / 区应急管理局 / {不存在}',
  )
})
check('旧数据无证书设置时回默认、颁发单位留空回退主办单位', () => {
  assert.equal(normalizeCertificate(undefined).title, '荣誉证书')
  const [c] = buildCertificates(people, { ...cert, issuer: '', signOff: '' }, meeting)
  assert.equal(c.issuer, '区应急管理局')
  assert.equal(c.signOff, '区应急管理局')
})

console.log('名单合并去重（姓名+单位）')
const existing = parsePeople('张建国,区委办公室,主任,A-01\n李海涛,区应急管理局,副局长,A-02')
const sourceA = '姓名,单位,职务\n李海涛,区应急管理局,副局长\n王丽娟,区应急管理局,科长\n张建国,区交通运输局,科长'
const sourceB = '王丽娟,区应急管理局,科长\n赵 明远,区消防救援大队,大队长\n赵明远,区消防救援大队,大队长'
check('新增/重复计数（含与现有重复、份间重复、空格差异、同名不同单位不算重复）', () => {
  const r = mergePeople(existing, [sourceA, sourceB])
  // 解析 6 人：李海涛重复、王丽娟新增、张建国(交通局)同名不同单位新增、
  // 王丽娟(第2份)重复、赵 明远新增、赵明远空格差异重复
  assert.equal(r.parsed, 6)
  assert.equal(r.added, 3)
  assert.equal(r.duplicates, 3)
  assert.equal(r.merged.length, existing.length + 3)
  assert.deepEqual(r.perSource, [
    { source: 1, parsed: 3, added: 2, duplicates: 1 },
    { source: 2, parsed: 3, added: 1, duplicates: 2 },
  ])
  assert.deepEqual(r.addedPeople.map((p) => p.name), ['王丽娟', '张建国', '赵 明远'])
})
check('空输入与全重复时新增为 0', () => {
  assert.equal(mergePeople(existing, ['', '  ']).added, 0)
  const r = mergePeople(existing, ['张建国,区委办公室'])
  assert.equal(r.added, 0)
  assert.equal(r.duplicates, 1)
})
check('peopleToListText 可被 parsePeople 往返解析', () => {
  const r = mergePeople(existing, [sourceA])
  const round = parsePeople(peopleToListText(r.merged))
  assert.equal(round.length, r.merged.length)
  assert.deepEqual(round.map(personKey), r.merged.map(personKey))
})

console.log(`\n全部通过：${passed} 组断言`)
