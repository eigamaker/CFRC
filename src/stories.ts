import { noteAction } from './weekly'
import { evaluate } from './scouting'
import type { Game, Player, Story, Pair } from './engine'
import { clamp, memo, report, you } from './engine'
type Topic = 'reconsider' | 'film' | 'visit' | 'family' | 'nil' | 'promise' | 'mentor'
type Choice = {
  label: Pair
  cost: number
  hours: number
  interest: number
  trust: number
  scout: number
  inPerson: boolean
}
const option = (
  label: Pair,
  hours: number,
  cost: number,
  interest: number,
  trust: number,
  scout = 0,
  inPerson = false,
): Choice => ({ label, hours, cost, interest, trust, scout, inPerson })
export const situations: Record<Topic, { title: Pair; message: Pair; choices: Choice[] }> = {
  reconsider: {
    title: ['A message from Mom', '母親からの連絡'],
    message: [
      'I couldn’t let him announce until we talked this through. Can you make time for us before next week?',
      '「あのまま発表させるわけにはいきませんでした。来週までに、もう一度お話しできますか？」',
    ],
    choices: [
      option(
        ['Meet with the family and the head coach', '親子とヘッドコーチで進路を話し合う'],
        4,
        2,
        15,
        1,
      ),
      option(['Call his mother and listen to her concerns', '母親に電話して不安を聞く'], 1, 0, 5, 4),
    ],
  },
  film: {
    title: ['A second opinion', 'もう一人の評価'],
    message: [
      'His tape looks electric. The position coach says the opposition is weak. How far should we take the evaluation?',
      '映像では抜群の切れ味。ポジションコーチは対戦相手が弱いと指摘。どこまで調査しますか？',
    ],
    choices: [
      option(['Send a regional scout to practice', '地域スカウトを練習に派遣'], 2, 2, 2, 0, 35, true),
      option(['Call the player and invite more tape', '本人に連絡して追加映像を依頼'], 1, 0, 7, 0, 8),
    ],
  },
  visit: {
    title: ['One last camp spot', '最後のキャンプ枠'],
    message: [
      'A high school coach has asked for one final evaluation before camp. We can host the family or send our staff on the road.',
      '高校コーチからキャンプ前の評価依頼です。家族を招きますか？スタッフを送りますか？',
    ],
    choices: [
      option(['Bring the family to campus', '家族をキャンパスに招待'], 3, 5, 16, 2),
      option(['Book a private workout', '個別測定を設定'], 2, 1, 3, 0, 40, true),
    ],
  },
  family: {
    title: ['An uncertain parent', '保護者の迷い'],
    message: [
      'His mother wants to know what happens if an injury ends his career. Can you bring someone to the meeting?',
      '「怪我で競技が続けられなくなったら？」母親が面談への同席を希望しています。',
    ],
    choices: [
      option(['Arrange a meeting with an academic advisor', '学業支援担当者との面談'], 3, 1, 10, 4),
      option(['Call with our medical team', '医療チームと電話'], 1, 0, 6, 1),
    ],
  },
  nil: {
    title: ['A rival steps in', '競合校が参戦'],
    message: [
      'A rival is advertising a far larger NIL deal. Their numbers are unverified. The family wants your opinion.',
      '競合校が高額のNILを宣伝中。真偽は不明です。家族から意見を求められました。',
    ],
    choices: [
      option(['Compare the guaranteed terms honestly', '保証額を誠実に比較'], 2, 0, 4, 5),
      option(['Dismiss the rival’s offer as a bluff', '相手の提示は駆け引きだと主張'], 1, 0, 13, -8),
    ],
  },
  promise: {
    title: ['A starter’s role?', '先発を狙えるのか'],
    message: [
      'He wants a direct answer about playing time. The head coach refuses to make guarantees.',
      '出場機会について明確な回答を求められています。HCは確約を拒んでいます。',
    ],
    choices: [
      option(['Share the current depth chart', '現在の戦力表を共有'], 1, 0, -3, 5),
      option(
        ['Invite him to review matchups with the coach', 'コーチとのマッチアップ分析に招待'],
        4,
        2,
        11,
        2,
      ),
    ],
  },
  mentor: {
    title: ['A difficult first season', '苦しい初年度'],
    message: [
      'I’m falling behind and I haven’t found my place here. Can we talk before the portal opens?',
      '周囲との差を感じ、居場所が見つかりません。移籍期間の前に相談できますか？',
    ],
    choices: [
      option(['Arrange weekly mentorship and keep him here', 'メンターを手配して引き留め'], 5, 3, 0, 4),
      option(['Support his decision to look elsewhere', '移籍の検討を尊重'], 1, 0, 0, 2),
    ],
  },
}
export function outreach(g: Game) {
  const topics: Record<number, Topic> = {
    3: 'film',
    17: 'visit',
    26: 'family',
    32: 'nil',
    38: 'promise',
    46: 'mentor',
  }
  const topic = topics[g.week]
  if (!topic) return
  const prospect =
    topic === 'mentor'
      ? you(g).players.find((p) => p.yearSigned && p.year < 4 && p.games < 4)
      : topic === 'film'
        ? g.pool[6]
        : g.board
            .map((id) => g.pool.find((p) => p.id === id))
            .find((p) => p && p.chosen < 0 && p.due > g.week)
  if (!prospect) return
  const m = situations[topic]
  const e = report(
    g,
    'player',
    [prospect.name + ' · ' + m.title[0], prospect.name + ' · ' + m.title[1]],
    m.message,
    prospect,
  )
  e.topic = topic
}
export function respond(g: Game, p: Player, e: Story, n: number): Pair {
  if (!e.topic || e.reply !== undefined || g.year !== e.year || e.week !== g.week)
    return ['Expired', '期限切れ']
  const choice = situations[e.topic].choices[n]
  if (g.hours < choice.hours || g.expenses < choice.cost) return ['Not enough resources', '資源不足']
  noteAction(g, p, 'reply')
  e.reply = n
  g.hours -= choice.hours
  g.expenses -= choice.cost
  g.trust = clamp(g.trust + choice.trust)
  if (choice.scout) evaluate(g, p, choice.inPerson, choice.scout)
  p.interest = clamp(p.interest + choice.interest)
  if (e.topic === 'mentor' && n === 0) p.retained = true
  if (e.topic === 'family') p.met = choice === situations.family.choices[0] ? 2 : 1
  if (e.topic === 'visit') p.camp = true
  memo(g, p, ...choice.label)
  return [
    'Response sent · Interest ' + p.interest + '% · Trust ' + g.trust,
    '返信済 · 関心 ' + p.interest + '% · 信頼 ' + g.trust,
  ]
}
