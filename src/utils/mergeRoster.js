import { parsePeople } from './people.js'

/* 名单合并去重：纯数据逻辑（可独立测试）。
   多份名单（粘贴文本或文件内容）逐份解析后并入现有名单，
   按「姓名 + 单位」去重：同名不同单位视为两个人；
   姓名/单位比较时忽略首尾与中间空格、全半角差异。
   现有名单内部的既有重复不擅自删除，只拦新并入的重复。 */

function normKeyPart(s) {
  return String(s || '')
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .toLowerCase()
}

export function personKey(person) {
  return `${normKeyPart(person?.name)}|${normKeyPart(person?.org)}`
}

/**
 * 合并多份名单到现有名单。
 * @param {{name:string,org?:string,duty?:string,seat?:string}[]} existing 现有名单
 * @param {(string|object[])[]} sources 每份名单：粘贴文本，或已解析的人员数组
 * @returns {{merged:object[], addedPeople:object[], duplicatePeople:object[],
 *            added:number, duplicates:number, parsed:number, perSource:object[]}}
 */
export function mergePeople(existing, sources) {
  const base = Array.isArray(existing) ? existing : []
  const seen = new Set(base.map(personKey))
  const addedPeople = []
  const duplicatePeople = []
  const perSource = []
  let parsed = 0

  ;(Array.isArray(sources) ? sources : []).forEach((source, si) => {
    const people = typeof source === 'string' ? parsePeople(source) : Array.isArray(source) ? source : []
    let added = 0
    let duplicates = 0
    for (const raw of people) {
      const person = {
        name: String(raw?.name || '').trim(),
        org: String(raw?.org || '').trim(),
        duty: String(raw?.duty || '').trim(),
        seat: String(raw?.seat || '').trim(),
      }
      if (!person.name) continue
      parsed += 1
      const key = personKey(person)
      if (seen.has(key)) {
        duplicates += 1
        duplicatePeople.push({ ...person, source: si + 1 })
      } else {
        seen.add(key)
        added += 1
        addedPeople.push({ ...person, source: si + 1 })
      }
    }
    perSource.push({ source: si + 1, parsed: added + duplicates, added, duplicates })
  })

  return {
    merged: [...base, ...addedPeople.map(({ source, ...p }) => p)],
    addedPeople,
    duplicatePeople,
    added: addedPeople.length,
    duplicates: duplicatePeople.length,
    parsed,
    perSource,
  }
}

function csvCell(v) {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

/** 人员数组 → 名单文本行（姓名,单位,职务,座位号），尾部空列省略。 */
export function peopleToListText(people) {
  return (Array.isArray(people) ? people : [])
    .map((p) => {
      const cells = [p.name || '', p.org || '', p.duty || '', p.seat || '']
      while (cells.length > 1 && cells[cells.length - 1] === '') cells.pop()
      return cells.map(csvCell).join(',')
    })
    .join('\n')
}
