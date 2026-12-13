import { SchoolEditor } from './SchoolEditor'
import { date } from './dates'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { get } from 'idb-keyval'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Dices,
  FileUp,
  Film,
  FolderOpen,
  Globe,
  GraduationCap,
  Handshake,
  HardDrive,
  Pencil,
  Plus,
  Search,
  Shuffle,
  SlidersHorizontal,
  Star,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { create, person, type Game, type CoachStyle } from './engine'
import { schools, states, backgrounds } from './schools'
import { Mark } from './ui'
import { Coach, Portrait, starter } from './Coach'
import { dyes, skinTones } from './character'
import { valid } from './save'
import './landing.css'

type Translate = (en: string, jp: string) => string
type Modal = 'names' | 'avatar' | 'team' | 'help' | 'load' | 'advanced' | 'background'
const programs = () =>
  schools.map((s, i) => ({ ...s, i })).sort((a, b) => a.name.localeCompare(b.name, 'en'))
const specialties = [Trophy, Users, Film, Handshake, GraduationCap]
const jpRoles = ['元選手', '高校コーチ', '映像アナリスト', '交渉担当', '大学院生アシスタント']
const perks = [
  ['+2 interest on personal outreach', '選手への連絡や訪問で関心度＋2'],
  ['+5 interest when contacting a coach', '高校コーチへの連絡で関心度＋5'],
  ['+6 scouting on film and evaluations', '映像分析とスカウトで調査度＋6'],
  ['+4 interest when making an offer', 'オファー提示で関心度＋4'],
  ['Double career XP for recruiting actions', 'リクルート活動で経験値が2倍'],
] as const
const random = (max: number) => Math.floor(Math.random() * max)

function PopUp({
  title,
  close,
  t,
  children,
}: {
  title: string
  close: () => void
  t: Translate
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="launchDialog"
      aria-labelledby="launchTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>
        <div className="launchHeading">
          <h2 id="launchTitle">{title}</h2>
          <button aria-label={t('Close', '閉じる')} onClick={close}>
            <X />
          </button>
        </div>
        <div className="launchContent">{children}</div>
      </div>
    </dialog>
  )
}
function SchoolPicker({ team, pick, t }: { team: number; pick: (i: number) => void; t: Translate }) {
  const [query, search] = useState(''),
    [conference, filter] = useState('')
  const conferences = [...new Set(schools.map((s) => s.conf))]
  const options = programs().filter(
    (s) =>
      (!conference || conference === s.conf) &&
      [s.name, s.abbr, s.state, s.city, s.id].some((text) =>
        text.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  )
  return (
    <>
      <div className="schoolSearch">
        <label>
          <Search size={17} />
          <input
            type="search"
            aria-label={t('Search schools', '学校を検索')}
            placeholder={t('Search schools', '学校を検索')}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          value={conference}
          aria-label={t('Conference', 'カンファレンス')}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">{t('All conferences', '全カンファレンス')}</option>
          {conferences.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="schoolCount">
        <span aria-live="polite">
          {options.length} {t('schools', '校')}
        </span>
        <button
          className="launchLink"
          disabled={!options.length}
          onClick={() => pick(options[random(options.length)].i)}
        >
          <Shuffle size={15} />
          {t('Random school', 'ランダム選択')}
        </button>
      </div>
      <div className="schoolOptions" key={conference + query}>
        {options.map((s) => (
          <button
            className="launchOption"
            key={s.i}
            onClick={() => pick(s.i)}
            aria-pressed={s.i === team}
          >
            <Mark i={s.i} />
            <span>
              {s.name}
              <small>
                {s.conf} · {s.city}, {s.state}
              </small>
            </span>
            {s.i === team && <Check size={16} />}
            <strong>{s.rating} OVR</strong>
          </button>
        ))}
        {!options.length && (
          <p>
            {t(
              'No matches. Try another name or conference.',
              '該当する学校がありません。条件を変えてください。',
            )}
          </p>
        )}
      </div>
    </>
  )
}
function CoachEditor({
  initial,
  team,
  apply,
  t,
}: {
  initial: CoachStyle
  team: number
  apply: (v: CoachStyle) => void
  t: Translate
}) {
  const [draft, set] = useState(initial)
  const hair = (n: number) => set({ ...draft, hair: (draft.hair + n + 11) % 11 })
  return (
    <div className="coachEditor">
      <div className="stylePreview">
        <button aria-label={t('Previous hairstyle', '前の髪型')} onClick={() => hair(-1)}>
          <ChevronLeft />
        </button>
        <Portrait style={draft} team={team} size={152} />
        <button aria-label={t('Next hairstyle', '次の髪型')} onClick={() => hair(1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="hairCaption">
        {t('Hairstyle', '髪型')} {draft.hair + 1} / 11
      </div>
      {(['skin', 'dye'] as const).map((k) => {
        const title = k === 'skin' ? t('Skin tone', '肌の色') : t('Hair color', '髪の色')
        return (
          <div className="palette" key={k}>
            <b>{title}</b>
            {(k === 'skin' ? skinTones : dyes).map(([color], i) => (
              <button
                key={i}
                style={{ background: color }}
                aria-label={title + ' ' + (i + 1)}
                aria-pressed={draft[k] === i}
                onClick={() => set({ ...draft, [k]: i })}
              />
            ))}
          </div>
        )
      })}
      <div className="styleExtras">
        {(['glasses', 'beard'] as const).map((k, i) => (
          <button key={k} aria-pressed={draft[k]} onClick={() => set({ ...draft, [k]: !draft[k] })}>
            {draft[k] && <Check size={14} />}
            {t(['Glasses', 'Beard'][i], ['眼鏡', 'ひげ'][i])}
          </button>
        ))}
      </div>
      <div className="launchActions">
        <button
          className="launchLink"
          onClick={() =>
            set({
              ...draft,
              hair: random(11),
              skin: random(8),
              dye: random(8),
              beard: !!random(2),
              glasses: !!random(2),
            })
          }
        >
          <Dices size={18} />
          {t('Randomize', 'おまかせ')}
        </button>
        <button className="launchCTA" onClick={() => apply(draft)}>
          {t('Apply', '決定')} <Check size={19} />
        </button>
      </div>
    </div>
  )
}

function LoadGame({ t, load }: { t: Translate; load: (g: Game) => void }) {
  const [slots, setSlots] = useState<(Game | undefined)[]>(),
    [error, setError] = useState('')
  useEffect(() => {
    Promise.all(['1', '2', '3'].map((k) => get<Game>(k)))
      .then(setSlots)
      .catch(() => setError(t('Cannot read local saves.', 'セーブを読み込めません。')))
  }, [])
  return (
    <>
      {slots?.map((game, i) => (
        <button
          className="launchOption"
          disabled={!valid(game)}
          key={i}
          onClick={() => game && load(game)}
        >
          {valid(game) && <Mark i={game.me} />}
          <span>
            {t('Slot ', 'スロット ')}
            {i + 1} · {valid(game) ? game.name : t('Empty', '空き')}
            {valid(game) && (
              <small>
                {schools[game.me].name} · {date(game, t('en', 'ja') === 'ja')}
              </small>
            )}
          </span>
          {valid(game) && <ArrowRight size={18} />}
        </button>
      ))}
      <label className="importGame">
        <FileUp size={18} />
        {t('Import a JSON save', 'JSONセーブを読み込む')}
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            e.target.value = ''
            try {
              const data = JSON.parse(await file.text())
              if (!valid(data)) throw Error()
              load(data)
            } catch {
              setError(
                t(
                  'Choose a valid Recruiting Coordinator save.',
                  '有効なセーブファイルを選んでください。',
                ),
              )
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
    </>
  )
}

function Guide({ t }: { t: Translate }) {
  return (
    <div className="launchGuide">
      <h3>{t('Build your board', '候補を選ぶ')}</h3>
      <p>
        {t(
          'As recruiting coordinator, you scout a fresh class of 5,000 prospects each year. Analyze reels and compare prospects with the openings on your roster.',
          '毎年5,000人の高校生が登場。映像とスカウト情報を使い、補強が必要なポジションから候補を選びましょう。',
        )}
      </p>
      <h3>{t('Make the pitch', '選手を勧誘する')}</h3>
      <p>
        {t(
          'Spend your weekly hours on calls and visits. Find out what the family values, then offer a scholarship and negotiate optional NIL.',
          '毎週の活動時間を電話や訪問に割り当てて家族の希望を聞き、奨学金を提示し、必要に応じてNIL契約を交渉しましょう。',
        )}
      </p>
      <h3>{t('Get the signature', 'サインまで追いかける')}</h3>
      <p>
        {t(
          'Keep in touch until signing day. Your coaches run the games. You manage recruiting, the transfer portal and the next class.',
          'サイン日まで連絡を続けましょう。試合はコーチに任せ、移籍市場と翌年の補強に集中できます。',
        )}
      </p>
    </div>
  )
}

export function Landing({
  saved,
  newCareer,
  ja,
  changeLang,
  play,
}: {
  saved?: Game
  newCareer: boolean
  ja: boolean
  changeLang: () => void
  play: (game: Game, save: boolean) => void
}) {
  const t: Translate = (a, b) => (ja ? b : a)
  const [setup, setSetup] = useState(!saved || newCareer)
  const [modal, open] = useState<Modal>()
  const [name, setName] = useState(''),
    [team, pick] = useState(0),
    [bg, choose] = useState(2)
  const [avatar, change] = useState(starter)
  const [home, setHome] = useState(''),
    [alma, setAlma] = useState(''),
    [seed, setSeed] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const Background = specialties[bg]
  const school = schools[team]
  const close = () => open(undefined)
  const replace = () =>
    !saved ||
    confirm(
      t(
        'Replace the autosave for ' + saved.name + '? Manual saves will be kept.',
        saved.name + 'の自動セーブを上書きしますか？手動セーブは残ります。',
      ),
    )
  const titles = {
    names: t('School names', '学校名の編集'),
    help: t('How to play', '遊び方'),
    load: t('Load game', 'ゲーム読込'),
    avatar: t('Edit appearance', '外見を変更'),
    advanced: t('Advanced settings', '詳細設定'),
    team: t('Choose your school', '所属校を選択'),
    background: t('Choose your background', '経歴を選択'),
  }
  return (
    <main className="launch">
      <header className="launchBar">
        <div className="launchWidth">
          <div className="launchBrand">
            <svg viewBox="0 0 72 40" width="63" aria-hidden="true">
              <g fill="currentColor">
                <path d="M9 12h20l-4 4H6zM3 19h20l-3 4H0zM9 26h10l-1 4H6z" />
                <g transform="rotate(-30 46 20)">
                  <path d="M19 20Q46 -7 73 20Q46 47 19 20" />
                  <path
                    d="M31 11Q35 20 31 29M61 11Q57 20 61 29M37 19H55M40 15V23M46 15V23M52 15V23"
                    fill="none"
                    stroke="#061e19"
                    strokeWidth="2.5"
                  />
                </g>
              </g>
            </svg>
            <b>RC</b>
            <span>College Football</span>
          </div>
          <div className="launchNav">
            <button onClick={() => open('names')} title={titles.names} aria-label={titles.names}>
              <Pencil />
              {titles.names}
            </button>
            <button onClick={() => open('help')} title={titles.help} aria-label={titles.help}>
              <BookOpen />
              {titles.help}
            </button>
            <button onClick={() => open('load')} title={titles.load} aria-label={titles.load}>
              <FolderOpen />
              {titles.load}
            </button>
            <label>
              <Globe />
              <select aria-label="Language / 言語" value={ja ? 'ja' : 'en'} onChange={changeLang}>
                <option value="en">English</option>
                <option value="ja">日本語</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
        </div>
      </header>
      <section className="launchHero">
        <div className="launchWidth">
          <div className="launchStars" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <Star fill="currentColor" key={i} />
            ))}
          </div>
          <h1>
            Recruiting <span>Coordinator</span>
          </h1>
          <p>
            {t(
              'Scout 5,000 prospects a year and negotiate NIL deals for one of 138 fictional programs.',
              '全米の架空の138校から所属校を選び、5,000人の高校生をスカウト。競合校との争奪戦を制し、常勝チームを築こう。',
            )}
          </p>
        </div>
      </section>
      <section className="launchDesk">
        <div className="launchWidth">
          {setup ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!name.trim()) {
                  input.current?.focus()
                  return
                }
                if (!replace()) return
                const game = create(
                  team,
                  name.trim(),
                  seed === '' ? undefined : Number(seed),
                  bg,
                  home || school.state,
                  alma === '' ? team : Number(alma),
                )
                game.avatar = avatar
                play(game, true)
              }}
            >
              <div className="launchSection">
                <h2>{t('New career', '新規キャリア')}</h2>
                <i />
                <button className="launchLink" type="button" onClick={() => open('advanced')}>
                  <SlidersHorizontal size={16} />
                  {titles.advanced}
                </button>
              </div>
              <div className="launchForm">
                <button
                  className="portraitButton"
                  aria-label={titles.avatar}
                  title={titles.avatar}
                  type="button"
                  onClick={() => open('avatar')}
                >
                  <Portrait style={avatar} team={team} size={100} />
                  <span>
                    <Pencil size={16} />
                  </span>
                </button>
                <div className="launchName">
                  <label htmlFor="coachName">{t('Coach name', 'コーチ名')}</label>
                  <div className="launchInput">
                    <input
                      id="coachName"
                      required
                      pattern=".*\S.*"
                      ref={input}
                      autoComplete="off"
                      maxLength={28}
                      placeholder={t('Enter your name', '名前を入力')}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    <button
                      aria-label={t('Random name', '名前をランダムに選ぶ')}
                      title={t('Random name', '名前をランダムに選ぶ')}
                      type="button"
                      onClick={() => setName(person(random(10000000)))}
                    >
                      <Dices size={21} />
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="backgroundPicker" id="backgroundLabel">
                    {t('Background', '経歴')}
                  </label>
                  <button
                    id="backgroundPicker"
                    title={t(backgrounds[bg], jpRoles[bg])}
                    aria-labelledby="backgroundLabel backgroundName"
                    type="button"
                    className="launchInput"
                    onClick={() => open('background')}
                  >
                    <Background size={20} />
                    <span id="backgroundName">{t(backgrounds[bg], jpRoles[bg])}</span>
                    <ChevronDown size={17} />
                  </button>
                </div>
                <div>
                  <label htmlFor="programPicker" id="programLabel">
                    {t('Starting school', '所属校')}
                  </label>
                  <button
                    id="programPicker"
                    title={school.name}
                    aria-labelledby="programLabel programName"
                    type="button"
                    className="launchInput programSelect"
                    onClick={() => open('team')}
                  >
                    <Mark i={team} />
                    <span id="programName">{school.name}</span>
                    <small>{school.rating} OVR</small>
                    <ChevronDown size={17} />
                  </button>
                </div>
                <button className="launchCTA">
                  {t('Start career', 'キャリア開始')} <ArrowRight strokeWidth={2.7} />
                </button>
              </div>
              {saved && (
                <button
                  type="button"
                  className="launchLink backToGame"
                  onClick={() => play(saved, false)}
                >
                  <ChevronLeft size={16} />
                  {t('Continue', '続きから')} · {saved.name} / {schools[saved.me].name}
                </button>
              )}
            </form>
          ) : (
            saved && (
              <>
                <div className="launchSection">
                  <h2>{t('Your career', 'キャリア')}</h2>
                  <i />
                  <button className="launchLink" onClick={() => setSetup(true)}>
                    <Plus size={18} />
                    {t('New career', '新規キャリア')}
                  </button>
                </div>
                <div className="launchResume">
                  <Coach game={saved} size={94} />
                  <div>
                    <h2>{saved.name}</h2>
                    <span>
                      <Mark i={saved.me} />
                      {schools[saved.me].name} · {date(saved, ja)}
                    </span>
                  </div>
                  <button className="launchCTA" onClick={() => play(saved, false)}>
                    {t('Continue', '続きから')}
                    <ArrowRight />
                  </button>
                </div>
              </>
            )
          )}
          <div className="launchNote">
            <HardDrive size={15} />
            {t(
              'Progress saves automatically in this browser.',
              '進行はこのブラウザに自動保存されます。',
            )}
          </div>
        </div>
      </section>
      {modal && (
        <PopUp title={titles[modal]} close={close} t={t}>
          {modal === 'names' && <SchoolEditor ja={ja} close={close} />}
          {modal === 'help' && <Guide t={t} />}
          {modal === 'load' && (
            <LoadGame
              t={t}
              load={(game) => {
                if (replace()) play(game, true)
              }}
            />
          )}
          {modal === 'team' && (
            <SchoolPicker
              team={team}
              pick={(i) => {
                pick(i)
                close()
              }}
              t={t}
            />
          )}
          {modal === 'avatar' && (
            <CoachEditor
              initial={avatar}
              team={team}
              apply={(a) => {
                change(a)
                close()
              }}
              t={t}
            />
          )}
          {modal === 'background' &&
            specialties.map((Icon, i) => (
              <button
                key={i}
                className="launchOption"
                aria-pressed={i === bg}
                onClick={() => {
                  choose(i)
                  close()
                }}
              >
                <Icon size={21} />
                <span>
                  {t(backgrounds[i], jpRoles[i])}
                  <small>{t(perks[i][0], perks[i][1])}</small>
                </span>
                {i === bg && <Check size={18} />}
              </button>
            ))}
          {modal === 'advanced' && (
            <div className="launchAdvanced">
              <label>
                {t('Home state', '出身州')}
                <select value={home} onChange={(e) => setHome(e.target.value)}>
                  <option value="">
                    {t('School state', '所属校の州')} ({school.state})
                  </option>
                  {states.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                {t('Alma mater', '母校')}
                <select value={alma} onChange={(e) => setAlma(e.target.value)}>
                  <option value="">
                    {t('Starting school', '所属校')} ({school.name})
                  </option>
                  {programs().map((s) => (
                    <option key={s.i} value={s.i}>
                      {s.name}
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
                  onChange={(e) => setSeed(e.target.value)}
                />
              </label>
              <button className="launchCTA" onClick={close}>
                {t('Done', '完了')}
                <Check size={18} />
              </button>
            </div>
          )}
        </PopUp>
      )}
    </main>
  )
}
