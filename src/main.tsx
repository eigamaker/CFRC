import { EventView } from './broadcast'
import { respond, situations } from './stories'
import { ping, soundtrack, volume, type Channel } from './sound'
import { createRoot } from 'react-dom/client'
import { useState, useEffect, useRef } from 'react'
import { get, set, keys } from 'idb-keyval'
import {
  LayoutDashboard,
  Inbox,
  CalendarDays,
  ClipboardList,
  UsersRound,
  Film,
  Map,
  CalendarCheck,
  Shirt,
  Wallet,
  ArrowLeftRight,
  Trophy,
  Newspaper,
  Globe2,
  BookOpen,
  BriefcaseBusiness,
  Settings,
  ChevronsRight,
  ChevronDown,
  HelpCircle,
  Bell,
  ArrowRight,
  Plus,
  Save,
  Clock,
  Menu,
  LoaderCircle,
  type LucideIcon,
} from 'lucide-react'
import { schools as S, states, rules, roles, backgrounds } from './schools'
import {
  type Game,
  type Story,
  type Player,
  type Pair,
  create,
  locate,
  money,
  margin,
  you,
} from './engine'
import { C, type Page, type View, Face, Shell, Mark, date, Field, MapView, useGame, colors } from './ui'
import { Album, Career, Calendar, Messages, Office, World, Games, Roster } from './program'
import { Board, Films, Profile, Deal, ActButton } from './recruit'
import '@fontsource-variable/inter/index.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './style.css'
import './broadcast.css'
const nav: [Page, LucideIcon, string, string][] = [
  ['office', LayoutDashboard, 'The Office', 'オフィス'],
  ['inbox', Inbox, 'Inbox', '受信箱'],
  ['calendar', CalendarDays, 'Calendar', 'カレンダー'],
  ['board', ClipboardList, 'Big Board', 'ボード'],
  ['search', UsersRound, 'Prospects', '候補一覧'],
  ['film', Film, 'Film Room', '映像室'],
  ['map', Map, 'Recruiting Map', '全米マップ'],
  ['visits', CalendarCheck, 'Visits', '公式訪問'],
  ['roster', Shirt, 'Roster', 'ロースター'],
  ['money', Wallet, 'NIL & Finances', 'NIL・予算'],
  ['portal', ArrowLeftRight, 'Transfer Portal', '移籍市場'],
  ['games', Trophy, 'Gameday', '試合'],
  ['network', Newspaper, 'National Network', '全米ニュース'],
  ['world', Globe2, 'Rankings', 'ランキング'],
  ['album', BookOpen, 'My Recruits', '獲得選手'],
  ['career', BriefcaseBusiness, 'Career', 'キャリア'],
]
const labels: Record<number, Pair> = {
  0: ['Overview', '概要'],
  3: ['Recruiting', 'リクルート'],
  8: ['Program', 'チーム'],
  12: ['Around the game', '記録・キャリア'],
}
function NewGame({ start }: { start: (g: Game) => void }) {
  const { t } = useGame(),
    [team, pick] = useState(0),
    [player, name] = useState('Alex Morgan'),
    [bg, choose] = useState(2),
    [home, state] = useState('OR'),
    [alma, school] = useState(0),
    [seed, change] = useState('')
  const schools = S.map((s, i) => (
    <option value={i} key={i}>
      {s.name} · {s.conf}
    </option>
  ))
  return (
    <Shell title={t('New career', '新規キャリア')} wide>
      <div className="intro scene sc0">
        <h1>Recruiting Coordinator</h1>
        <b>Every star has a story.</b>
      </div>
      <div className="pad">
        <div className="two">
          <div>
            <label>
              {t('Name', '名前')}
              <input value={player} maxLength={28} onChange={(e) => name(e.target.value)} />
            </label>
            <label>
              {t('Home state', '出身州')}
              <select value={home} onChange={(e) => state(e.target.value)}>
                {states.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              {t('Alma mater', '母校')}
              <select value={alma} onChange={(e) => school(+e.target.value)}>
                {schools}
              </select>
            </label>
          </div>
          <div>
            <label>
              {t('Starting school', '勤務先')}
              <select value={team} onChange={(e) => pick(+e.target.value)}>
                {schools}
              </select>
            </label>
            <label>
              {t('Background', '経歴')}
              <select value={bg} onChange={(e) => choose(+e.target.value)}>
                {backgrounds.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('World seed', 'シード')}
              <input
                type="number"
                placeholder={t('Random each career', '毎回ランダム')}
                value={seed}
                onChange={(e) => change(e.target.value)}
              />
            </label>
          </div>
        </div>
        <div className="line">
          <Mark i={team} big />
          <b>
            {S[team].name} · {S[team].state} / {S[team].rating} OVR
          </b>
          <button
            className="btn primary"
            disabled={!player.trim()}
            onClick={() => {
              if (
                confirm(
                  t(
                    'Replace the autosave? Save a manual copy first to keep this career.',
                    '自動保存を置き換えますか？現在のキャリアを残す場合は先に手動で保存してください。',
                  ),
                )
              )
                start(
                  create(team, player.trim(), seed === '' ? undefined : Number(seed), bg, home, alma),
                )
            }}
          >
            {t('Start career', '開始')}
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </Shell>
  )
}
function valid(data: any): data is Game {
  return (
    data?.version === 1 &&
    data.teams?.length === S.length &&
    !!data.teams[data.me]?.players &&
    data.pool?.length >= 5000 &&
    Array.isArray(data.board) &&
    Array.isArray(data.mail) &&
    data.week >= 1 &&
    data.week <= 52
  )
}
function Saves({ start }: { start: (g: Game) => void }) {
  const { t, g, save } = useGame(),
    [slots, list] = useState<string[]>([])
  useEffect(() => {
    keys().then((k) => list(k.map(String)))
  }, [])
  async function load(x: any) {
    if (!valid(x)) {
      alert(t('Invalid save', '無効なセーブ'))
      return
    }
    if (confirm(t('Replace autosave with this career?', 'このキャリアで自動保存を置き換えますか？')))
      start(x)
  }
  return (
    <Shell title={t('Save & load', 'セーブ・ロード')}>
      <div className="pad">
        {['1', '2', '3'].map((n) => (
          <div className="line" key={n}>
            {t('Slot', 'スロット')} {n}
            <span className="row">
              <button
                className="btn"
                onClick={async () => {
                  if (slots.includes(n) && !confirm(t('Overwrite slot?', '上書きしますか？'))) return
                  await set(n, g)
                  list([...slots, n])
                  save(['Saved', '保存しました'])
                }}
              >
                {t('Save', '保存')}
              </button>
              <button
                className="btn"
                disabled={!slots.includes(n)}
                onClick={async () => load(await get(n))}
              >
                {t('Load', '読込')}
              </button>
            </span>
          </div>
        ))}
        <p>
          <button
            className="btn"
            onClick={() => {
              const a = document.createElement('a')
              a.download = 'RC-' + g.year + '-W' + g.week + '.json'
              a.href = URL.createObjectURL(new Blob([JSON.stringify(g)], { type: 'application/json' }))
              a.click()
              setTimeout(() => URL.revokeObjectURL(a.href), 2000)
            }}
          >
            {t('Export JSON', 'JSON出力')}
          </button>
        </p>
        <label>
          {t('Import JSON', 'JSON読込')}
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              try {
                const f = e.target.files?.[0]
                if (f) load(JSON.parse(await f.text()))
              } catch {
                alert(t('Invalid file', '無効なファイル'))
              }
            }}
          />
        </label>
      </div>
    </Shell>
  )
}
function Reply({ e }: { e: Story }) {
  const { g, t, save } = useGame()
  const p = e.pid && locate(g, e.pid)
  if (!p || !e.topic) return null
  const scenario = situations[e.topic]
  if (e.reply !== undefined) return <p>✓ {t(...scenario.choices[e.reply].label)}</p>
  if (e.year !== g.year || e.week !== g.week) return <p>{t('Conversation expired', '返信期限切れ')}</p>
  return (
    <div className="replies">
      <Face id={p.id} n={p.face} size={60} />
      <h3>
        {t('Reply this week', '今週中に返信')} · {g.hours}h / ${g.expenses}K
      </h3>
      {scenario.choices.map((c, i) => (
        <button
          key={i}
          className="choice"
          disabled={c.hours > g.hours || c.cost > g.expenses}
          onClick={() => save(respond(g, p, e, i))}
        >
          {t(...c.label)}{' '}
          <small>
            {c.hours}h · ${c.cost}K
          </small>
        </button>
      ))}
    </div>
  )
}
function App({ initial }: { initial: Game | undefined | null }) {
  const [g, replace] = useState(() => (valid(initial) ? initial : create())),
    [ja, language] = useState(() => localStorage.language === 'ja')
  const t = (a: string, b: string) => (ja ? b : a)
  const [page, pageTo] = useState<Page>('office'),
    [filter, select] = useState(''),
    [views, modal] = useState<{ v: View; p?: Player }[]>([]),
    [e, storySet] = useState<Story>(),
    [toast, show] = useState(''),
    [, refresh] = useState(0),
    [menu, toggle] = useState(false),
    [more, options] = useState(false),
    [busy, work] = useState(false),
    [saved, status] = useState('ok')
  const timer = useRef(0)
  const worker = useRef<Worker | null>(null)
  const view = views.at(-1),
    p = view?.p,
    v = view?.v
  function persist(data: Game) {
    status('saving')
    set('auto', data)
      .then(() => status('ok'))
      .catch(() => status('error'))
  }
  // Save a new world before the first action, so a reload keeps the same class.
  useEffect(() => {
    if (initial === undefined) persist(g)
  }, [])
  function save(s?: Pair) {
    refresh((x) => x + 1)
    if (s) {
      show(t(...s))
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => show(''), 2600)
      ping()
    }
    persist(g)
  }
  function open(v: View, p?: Player) {
    modal((a) => [...a, { v, p }])
    toggle(false)
    options(false)
  }
  function close() {
    if (view) modal((a) => a.slice(0, -1))
    else if (g.queue.length) {
      g.queue.shift()
      save()
    } else {
      toggle(false)
      options(false)
    }
  }
  function go(to: Page, f = '') {
    modal([])
    pageTo(to)
    select(f)
    toggle(false)
    options(false)
    window.scrollTo(0, 0)
  }
  function start(data: Game) {
    replace(data)
    persist(data)
    go('office')
  }
  function profile(id: number) {
    const x = locate(g, id)
    if (x) open('profile', x)
  }
  function story(item: Story) {
    item.read = true
    storySet(item)
    save()
    open(item.scene !== undefined ? 'event' : 'story')
  }
  function advance(n = 1) {
    if (g.fired) {
      go('career')
      return
    }
    if (busy) return
    options(false)
    work(true)
    worker.current ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.current.onmessage = ({ data }: { data: Game }) => {
      work(false)
      replace(data)
      persist(data)
      ping(!!data.queue.length)
      if (data.fired) go('career')
    }
    worker.current.onerror = () => {
      work(false)
      show(t('Simulation interrupted. Reload your save.', '進行失敗。セーブを読み込んでください。'))
    }
    worker.current.postMessage({ g, n })
  }
  useEffect(() => {
    function key(k: KeyboardEvent) {
      if (busy) return
      if (k.key === 'Escape') close()
      else if (
        !views.length &&
        !g.queue.length &&
        !(k.target instanceof HTMLInputElement || k.target instanceof HTMLSelectElement)
      ) {
        if (k.key === '/') {
          k.preventDefault()
          go('search')
        }
        if (k.key === 'Enter' && k.ctrlKey) advance()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  useEffect(() => {
    document.documentElement.lang = ja ? 'ja' : 'en'
    document.body.style.overflow = view || g.queue.length ? 'hidden' : ''
  }, [view, g.queue.length, ja])
  const s = S[g.me],
    team = you(g),
    unread = g.mail.filter((e) => !e.read).length,
    current = nav.find((a) => a[0] === page)!
  const content = () => {
    switch (page) {
      case 'office':
        return <Office />
      case 'calendar':
        return <Calendar />
      case 'inbox':
        return <Messages />
      case 'network':
        return <Messages news />
      case 'map':
        return <MapView />
      case 'film':
        return <Films />
      case 'roster':
      case 'money':
        return <Roster moneyPage={page === 'money'} />
      case 'games':
        return <Games />
      case 'career':
        return <Career />
      case 'album':
        return <Album />
      case 'world':
        return <World />
      default:
        return <Board key={page + filter} page={page} filter={filter} />
    }
  }
  const changeLang = () => {
    localStorage.language = ja ? 'en' : 'ja'
    language(!ja)
  }
  const period = rules.contact(g.week)
  return (
    <C.Provider value={{ t, g, ja, go, open, profile, story, save, close }}>
      <div
        className={'app ' + (menu ? 'menu' : '')}
        style={{ '--team': colors(g.me)[0] } as React.CSSProperties}
      >
        {menu && <div className="scrim" onClick={() => toggle(false)} />}
        <aside>
          <button className="logo" onClick={() => go('office')}>
            <strong>RC</strong>
            <span>
              Recruiting
              <br />
              Coordinator
            </span>
          </button>
          <nav>
            {nav.map(([k, I, en, jp], i) => (
              <div key={k}>
                {labels[i] && <div className="group">{t(...labels[i])}</div>}
                <button className={'navitem ' + (page === k ? 'active' : '')} onClick={() => go(k)}>
                  <I size={18} />
                  {t(en, jp)}
                  {k === 'inbox' && unread > 0 ? <em>{unread}</em> : null}
                </button>
              </div>
            ))}
          </nav>
          <div className="sidefoot">
            <button onClick={() => go('career')}>
              <Face n={g.bg + 8} adult size={36} />
              <span>
                <b>{g.name}</b>
                <small>{roles[g.level]}</small>
              </span>
            </button>
            <button className="icon" title={t('Settings', '設定')} onClick={() => open('settings')}>
              <Settings size={18} />
            </button>
          </div>
        </aside>
        <main>
          <div className="top">
            <button className="hamb icon" onClick={() => toggle(true)}>
              <Menu />
            </button>
            <button
              className="school"
              onClick={() => open('new')}
              title={t('Start a new career', '新規キャリア')}
            >
              <Mark i={g.me} big />
              <span>
                <b>{s.name}</b>
                <small>
                  {s.conf} · {team.wins}–{team.loss}
                </small>
              </span>
              <ChevronDown size={15} />
            </button>
            <div className="topRight">
              <button
                className="icon save"
                title={t('Save & load', 'セーブ・ロード')}
                onClick={() => open('save')}
              >
                <Save size={19} />
                {saved !== 'ok' && <i>{saved === 'error' ? '!' : '…'}</i>}
              </button>
              <button className="icon" title={t('Help', 'ヘルプ')} onClick={() => open('help')}>
                <HelpCircle size={20} />
              </button>
              <button className="icon bell" title={t('Inbox', '受信箱')} onClick={() => go('inbox')}>
                <Bell size={20} />
                {!!unread && <i />}
              </button>
              <button className="date" onClick={() => go('calendar')}>
                <CalendarDays size={18} />
                <span>
                  {date(g, ja)}
                  <small>
                    {g.day
                      ? t('Portal day ', '移籍 ') + g.day + '/10'
                      : t('Week ', '第') +
                        g.week +
                        t('', '週') +
                        ' · ' +
                        (g.week < 27
                          ? t('Offseason', 'オフ')
                          : g.week < 40
                            ? t('Regular season', 'レギュラー')
                            : t('Postseason', 'ポストシーズン'))}
                  </small>
                </span>
              </button>
              <div className="advance">
                <button onClick={() => advance()}>
                  {g.fired
                    ? t('Find work', '転職')
                    : g.day
                      ? t('Next day', '翌日へ')
                      : t('Advance Week', '翌週へ')}
                  <ChevronsRight size={18} />
                </button>
                <button aria-label="Advance options" onClick={() => options(!more)}>
                  <ChevronDown size={15} />
                </button>
                {more && (
                  <div className="pop">
                    <button onClick={() => advance(4)}>{t('Up to 4 weeks', '最大4週')}</button>
                    <button onClick={() => advance(62)}>{t('Next key date', '次のイベント')}</button>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="workspace">
            <div className="heading">
              <h1>{t(current[2], current[3])}</h1>
              {page === 'office' ? (
                <div className="phase">
                  <span />{' '}
                  {t(
                    period,
                    { Contact: '接触', Quiet: '静穏', Dead: '接触禁止', Evaluation: '評価' }[period],
                  )}
                  {t(' Period', '期間')}
                </div>
              ) : (
                <div className="row mini">
                  <Clock size={15} /> {g.hours}h · {money(margin(g))}
                </div>
              )}
            </div>
            <div key={page}>{content()}</div>
          </div>
        </main>
        {v === 'new' ? (
          <NewGame start={start} />
        ) : v === 'save' ? (
          <Saves start={start} />
        ) : v === 'settings' ? (
          <Shell title={t('Settings', '設定')}>
            <div className="pad">
              <button className="choice" onClick={changeLang}>
                Language / 言語 <b>{ja ? '日本語' : 'English'} ⇄</b>
              </button>
              {(['sound', 'crowd', 'music'] as Channel[]).map((key, i) => (
                <label className="line" key={key}>
                  {t(['Effects', 'Crowd', 'Music'][i], ['効果音', '歓声', '音楽'][i])}
                  <input
                    style={{ width: '45%' }}
                    type="range"
                    aria-label={key}
                    min="0"
                    max="100"
                    step="5"
                    value={volume(key)}
                    onChange={(e) => {
                      localStorage[key] = e.target.value
                      if (key === 'music') soundtrack()
                      else if (key === 'sound') ping()
                      refresh((x) => x + 1)
                    }}
                  />
                  {volume(key)}%
                </label>
              ))}
              <button
                className="choice"
                onClick={() => {
                  localStorage.quick = localStorage.quick ? '' : 'on'
                  refresh((x) => x + 1)
                }}
              >
                {t('Instant results', '演出を短縮')}
                {localStorage.quick ? 'ON' : 'OFF'}
              </button>
              <button className="choice" onClick={() => open('save')}>
                {t('Save & load', 'セーブ・ロード')} <Save />
              </button>
              <button className="choice" onClick={() => open('new')}>
                {t('New career', '新規キャリア')} <Plus />
              </button>
            </div>
          </Shell>
        ) : v === 'help' ? (
          <Shell title={t('Field guide', 'プレイガイド')}>
            <div className="scene sc0" />
            <div className="pad guide">
              <h3>01 / {t('Build a shortlist', '候補を選ぶ')}</h3>
              <p>
                {t(
                  'The school menu starts a new career. Search Prospects (/) and bookmark players. Drag your top targets up the Big Board. Open player files to scout.',
                  '上部の大学名から新規キャリアを開始。候補一覧で選手をボードへ追加し、ドラッグで優先順位を変更。選手詳細から調査できます。',
                )}
              </p>
              <h3>02 / {t('Make your pitch', '交渉する')}</h3>
              <p>
                {t(
                  'Call to uncover motives. Offer NIL before the listed decision week. Interest is not a guarantee. Keep promises and save room for transfers.',
                  '電話で動機を探り、決断週の前にNILを提示。関心が高くても確定ではありません。約束を守り、移籍枠を残しましょう。',
                )}
              </p>
              <h3>03 / {t('Follow their careers', '成長を見届ける')}</h3>
              <p>
                {t(
                  'Advance with Ctrl + Enter. Coaches manage games. Review commitments in week 44, retain players in weeks 45–48 and use the portal in week 49. Progress saves automatically.',
                  'Ctrl + Enterで進行。試合はコーチにお任せ。44週は入学確定、45〜48週は引き留め、49週は移籍。進行は自動保存。',
                )}
              </p>
              <button className="btn primary" onClick={changeLang}>
                English / 日本語
              </button>
            </div>
          </Shell>
        ) : v === 'story' && e ? (
          <Shell title={t(...e.title)}>
            <div className="pad">
              <small>
                {e.year} · W{e.week}
              </small>
              <p>{t(...e.body)}</p>
              <Reply e={e} />
              {e.pid && locate(g, e.pid) && (
                <button className="btn primary" onClick={() => profile(e.pid!)}>
                  {t('Player file', '選手詳細')} <ArrowRight size={15} />
                </button>
              )}
            </div>
          </Shell>
        ) : v === 'event' && e ? (
          <EventView e={e} />
        ) : p && v === 'profile' ? (
          <Profile p={p} />
        ) : p && v === 'clip' ? (
          <Shell title={p.name + ' · Film Room'} wide>
            <div className="pad">
              <Field p={p} />
              <p />
              <ActButton p={p} a="film" />
            </div>
          </Shell>
        ) : p && v ? (
          <Deal p={p} view={v} />
        ) : g.queue.length ? (
          <EventView key={g.history.length + '-' + g.queue.length} e={g.queue[0]} />
        ) : null}
        {toast && <div className="toast">{toast}</div>}
        {busy && (
          <div className="dimmer busy">
            <LoaderCircle />
            {t('Simulating…', '進行中…')}
          </div>
        )}
      </div>
    </C.Provider>
  )
}
document.addEventListener('pointerdown', soundtrack, { once: true })
get<Game>('auto')
  .catch(() => null)
  .then((g) => createRoot(document.getElementById('root')!).render(<App initial={g} />))
