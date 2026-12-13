import { schools, defaultSchools } from './schools'

export type Label = Pick<(typeof schools)[number], 'id' | 'name' | 'abbr' | 'conf'>
export const currentNames = (source: Label[] = schools): Label[] =>
  source.map(({ id, name, abbr, conf }) => ({ id, name, abbr, conf }))

const index = new Map(defaultSchools.map((s, i) => [s.id, i]))
export const key = 'rc.schoolNames.v1'

export function initials(name: string) {
  const words = name.toUpperCase().match(/[\p{L}\p{N}]+/gu) ?? []
  return Array.from(words.length > 1 ? words.map((w) => Array.from(w)[0]).join('') : (words[0] ?? ''))
    .slice(0, 3)
    .join('')
}

export function cleanNames(rows: Label[], ja = false): Label[] {
  const seen = new Set<string>()
  const leagues = new Map<string, string>()
  const aliases = new Map<string, string>()
  return rows.map(({ id, name, abbr, conf }, i) => {
    const s = defaultSchools[i]
    if (!s || s.id !== id) throw Error(ja ? '学校IDが一致しません' : 'School ID mismatch')
    name = name.trim()
    abbr = abbr.trim().toUpperCase() || initials(name)
    conf = conf.trim()
    const problem = (en: string, jp: string) => Error(id + ' · ' + (ja ? jp : en))
    const text = (v: string, max: number) =>
      v.length > 0 && v.length <= max && !/^[=+@-]|[\p{Cc}\uFFFD]/u.test(v)
    if (!text(name, 40))
      throw problem('Use a name of 1–40 characters', '学校名は1〜40文字で入力してください')
    if (!text(abbr, 5) || Array.from(abbr).length > 4)
      throw problem('Use 1–4 characters for initials', '略称は1〜4文字で入力してください')
    if (!text(conf, 30))
      throw problem(
        'Use a conference of 1–30 characters',
        'カンファレンス名は1〜30文字で入力してください',
      )
    if (seen.has(name.toUpperCase())) throw problem('Duplicate school name', '学校名が重複しています')
    seen.add(name.toUpperCase())
    if (leagues.has(s.league) && leagues.get(s.league) !== conf)
      throw problem('Use one name per conference', '同じカンファレンス内の名称を統一してください')
    const alias = conf.toUpperCase()
    if (aliases.has(alias) && aliases.get(alias) !== s.league)
      throw problem('Duplicate conference name', '別のカンファレンスと名称が重複しています')
    aliases.set(alias, s.league)
    leagues.set(s.league, conf)
    return { id, name, abbr, conf }
  })
}

export function installNames(rows: Label[]) {
  for (const { id, name, abbr, conf } of rows) {
    const i = index.get(id)
    if (i !== undefined) Object.assign(schools[i], { name, abbr, conf })
  }
}

export function namesCSV(rows: Label[]) {
  const cell = (s: string) => (/[",\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s)
  const records = rows.map(({ id, name, abbr, conf }) => {
    const { city, state, rating } = defaultSchools[index.get(id)!]
    return [id, name, abbr, city, state, String(rating), conf].map(cell).join(',')
  })
  return '\ufeffid,name,abbr,city,state,rating,conference\r\n' + records.join('\r\n') + '\r\n'
}

// Names are single-line. Accept quoted commas, escaped quotes and Excel TSV.
function fields(line: string, separator: string) {
  const cells: string[] = []
  let value = '',
    quoted = false,
    closed = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quoted) {
      if (c !== '"') value += c
      else if (line[i + 1] === '"') {
        value += '"'
        i++
      } else {
        quoted = false
        closed = true
      }
    } else if (c === separator) {
      cells.push(value.trim())
      value = ''
      closed = false
    } else if (c === '"' && !value && !closed) quoted = true
    else if (c === '"' || closed) return null
    else value += c
  }
  return quoted ? null : [...cells, value.trim()]
}

export function readNames(input: string, base: Label[] = schools, ja = false) {
  const lines = input
    .replace(/^\uFEFF/, '')
    .split(/\r\n|\r|\n/)
    .filter((line) => line.trim())
  const error = (en: string, jp: string) => Error(ja ? jp : en)
  if (lines.length < 2 || lines.length > schools.length + 1)
    throw error('Include a header and 1–138 schools', '見出し行と1〜138校のデータが必要です')
  const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ','
  const header = fields(lines[0], sep)?.map((x) => x.toLowerCase()) ?? []
  if (!header.includes('id') || !header.includes('name') || new Set(header).size !== header.length)
    throw error(
      'Use unique headers including id and name',
      'id と name を含む重複のない見出しが必要です',
    )
  const rows = currentNames(base)
  const seen = new Set<string>()
  const leagues = new Map<string, string>()
  for (let n = 1; n < lines.length; n++) {
    const record = fields(lines[n], sep)
    if (!record || record.length !== header.length)
      throw error('Invalid CSV row ' + (n + 1), 'CSVの形式エラー ' + (n + 1) + '行目')
    const get = (column: string) => record[header.indexOf(column)] ?? ''
    const id = get('id').toUpperCase()
    const i = index.get(id)
    if (i === undefined || seen.has(id))
      throw error(
        'Unknown or repeated ID · row ' + (n + 1),
        '不明または重複したID · ' + (n + 1) + '行目',
      )
    seen.add(id)
    const row = rows[i]
    const name = get('name')
    row.abbr = get('abbr') || (row.name === name ? row.abbr : initials(name))
    row.name = name
    const league = defaultSchools[i].league
    const conf = get('conference')
    if (conf) {
      if (leagues.has(league) && leagues.get(league) !== conf)
        throw error('Conflicting conference names · ' + id, 'カンファレンス名が不一致 · ' + id)
      leagues.set(league, conf)
    }
  }
  rows.forEach((r, i) => {
    r.conf = leagues.get(defaultSchools[i].league) ?? r.conf
  })
  return cleanNames(rows, ja)
}

export function loadNames() {
  try {
    const stored = localStorage.getItem(key)
    if (stored) installNames(readNames(stored, defaultSchools))
  } catch {
    // Damaged preferences must not prevent loading a career.
  }
}
