import { useState, useRef } from 'react'
import { Download, Upload, Search, RotateCcw, Check } from 'lucide-react'
import { defaultSchools, schools } from './schools'
import {
  cleanNames,
  currentNames,
  initials,
  installNames,
  key,
  namesCSV,
  readNames,
  type Label,
} from './names'
import './schoolEditor.css'

export function SchoolEditor({ ja, close }: { ja: boolean; close: () => void }) {
  const t = (en: string, jp: string) => (ja ? jp : en)
  const [draft, setDraft] = useState(() => currentNames())
  const [q, search] = useState('')
  const [only, changesOnly] = useState(false)
  const [error, warn] = useState('')
  const [status, notify] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const differs = (r: Label, i: number) =>
    r.name !== schools[i].name || r.abbr !== schools[i].abbr || r.conf !== schools[i].conf
  const count = draft.filter(differs).length
  const matches = draft
    .map((r, i) => ({ r, i, s: defaultSchools[i] }))
    .filter(
      ({ r, i, s }) =>
        (!only || differs(r, i)) &&
        [r.name, r.id, r.abbr, r.conf, s.name, s.city, s.state, schools[i].name].some((v) =>
          v.toLowerCase().includes(q.trim().toLowerCase()),
        ),
    )
  function edit(i: number, patch: Partial<Label>) {
    warn('')
    notify('')
    setDraft(draft.map((r, j) => (i === j ? { ...r, ...patch } : r)))
  }
  function stage(rows: Label[], note: string) {
    setDraft(rows)
    warn('')
    notify(note)
    search('')
    changesOnly(rows.some(differs))
    list.current?.scrollTo(0, 0)
  }
  function download() {
    try {
      const csv = namesCSV(cleanNames(draft, ja))
      const a = document.createElement('a')
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      a.href = url
      a.download = 'RC-schools.csv'
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 5000)
      warn('')
    } catch (e) {
      warn((e as Error).message)
    }
  }
  async function load(f: File) {
    try {
      if (f.size > 256 * 1024) throw Error(t('Maximum CSV size is 256 KB', 'CSVの上限は256 KBです'))
      const rows = readNames(await f.text(), draft, ja)
      stage(
        rows,
        t('CSV loaded. Review before applying.', 'CSVを読み込みました。変更内容を確認してください。'),
      )
    } catch (e) {
      warn((e as Error).message)
    }
  }
  function apply() {
    let rows
    try {
      rows = cleanNames(draft, ja)
    } catch (e) {
      warn((e as Error).message)
      return
    }
    try {
      localStorage.setItem(key, namesCSV(rows))
    } catch {
      warn(t('Enable browser storage to save names.', 'ブラウザの保存を有効にしてください。'))
      return
    }
    installNames(rows)
    close()
  }
  return (
    <section className="namesEditor">
      <div className="namesActions">
        <button onClick={download}>
          <Download size={16} />
          {t('Download CSV', 'CSVをダウンロード')}
        </button>
        <button onClick={() => file.current?.click()}>
          <Upload size={16} />
          {t('Import CSV', 'CSVを読み込む')}
        </button>
        <input
          hidden
          type="file"
          ref={file}
          accept=".csv,.tsv,text/csv"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void load(f)
          }}
        />
        <button
          className="namesReset"
          onClick={() =>
            stage(
              currentNames(defaultSchools),
              t('Previewing fictional names.', '架空名への変更を確認してください。'),
            )
          }
        >
          <RotateCcw size={15} />
          {t('Restore defaults', '初期名に戻す')}
        </button>
      </div>
      <p>
        {t(
          'Edit names below or use a spreadsheet. Keep the id column. Import just id and name to generate initials automatically.',
          'ここで直接編集するか、表計算ソフトで修正できます。id 列は変更しないでください。id と name の2列だけでも取り込め、略称は自動生成されます。',
        )}
      </p>
      <div className="namesFilter">
        <label>
          <Search size={16} />
          <input
            type="search"
            value={q}
            placeholder={t('Find school, city, state or ID', '学校名・都市・州・IDを検索')}
            onChange={(e) => {
              search(e.target.value)
              list.current?.scrollTo(0, 0)
            }}
          />
        </label>
        <button aria-pressed={only} onClick={() => changesOnly(!only)}>
          {t('Changes', '変更のみ')} · {count}
        </button>
      </div>
      <div ref={list} className="namesList">
        <div className="nameRow nameHead">
          <span>{t('Location / ID', '所在地・ID')}</span>
          <span>{t('School name', '学校名')}</span>
          <span>{t('Initials', '略称')}</span>
          <span>{t('Conference', 'カンファレンス')}</span>
        </div>
        {matches.map(({ r, i, s }) => (
          <div key={r.id} className={'nameRow' + (differs(r, i) ? ' nameDiff' : '')}>
            <div>
              <b>
                {s.city}, {s.state}
              </b>
              <small>
                {r.id} · {s.rating} OVR
              </small>
            </div>
            <div>
              <input
                aria-label={t('School name', '学校名') + ' ' + r.id}
                value={r.name}
                maxLength={40}
                onChange={(e) => {
                  const name = e.target.value
                  edit(i, {
                    name,
                    abbr:
                      name === schools[i].name
                        ? schools[i].abbr
                        : name === s.name
                          ? s.abbr
                          : initials(name),
                  })
                }}
              />
              {r.name !== schools[i].name && (
                <small>
                  {t('From ', '変更前 ')}
                  {schools[i].name}
                </small>
              )}
            </div>
            <input
              aria-label={t('Initials', '略称') + ' ' + r.id}
              maxLength={4}
              value={r.abbr}
              onChange={(e) => edit(i, { abbr: e.target.value.toUpperCase() })}
            />
            <div data-title={t('Conference', 'カンファレンス')}>
              <input
                aria-label={t('Conference', 'カンファレンス') + ' ' + r.id}
                maxLength={30}
                value={r.conf}
                title={t('Renames this entire conference', '所属全校の名称を一括変更')}
                onChange={(e) => {
                  const conf = e.target.value
                  warn('')
                  notify('')
                  setDraft(
                    draft.map((x, j) => (defaultSchools[j].league === s.league ? { ...x, conf } : x)),
                  )
                }}
              />
              {r.conf !== schools[i].conf && (
                <small>
                  {t('From ', '変更前 ')}
                  {schools[i].conf}
                </small>
              )}
            </div>
          </div>
        ))}
        {!matches.length && <p>{t('No matching schools', '該当する学校がありません')}</p>}
      </div>
      <div className="namesBottom">
        <div>
          {error ? (
            <strong role="alert">{error}</strong>
          ) : (
            <span role="status">
              {status ||
                t(
                  'Names apply to all careers in this browser. Files stay on your device.',
                  'このブラウザの全キャリアに適用。ファイルは外部に送信されません。',
                )}
            </span>
          )}
        </div>
        <button className="namesApply" onClick={apply} disabled={!count}>
          <Check size={16} />
          {t('Apply names', '変更を適用')} · {count}
        </button>
      </div>
    </section>
  )
}
