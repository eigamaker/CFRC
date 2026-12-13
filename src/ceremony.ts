import type { Pair, Story } from './engine'
export const lines: Pair[][] = [
  [
    ['I’ve dreamed about this since I was six.', '6歳からずっと夢見てきました。'],
    ['For the next four years, I’ll be playing for…', 'これからの4年を捧げるのは…'],
  ],
  [
    ['I think you all know where this is going.', 'もうみんな予想していると思います。'],
    ['Here goes. My pick is…', 'それでは発表します。僕が行くのは…'],
  ],
  [
    ['Mom and I stayed up late talking last night.', '昨夜、母と遅くまで話しました。'],
    [
      'We didn’t agree on everything. But this is my choice.',
      '意見の違いもあったけど、自分で決めました。',
    ],
  ],
  [
    ['Dad, I grew up listening to your stories.', '父さんの現役時代の話を聞いて育ちました。'],
    ['Today I get to start writing my own.', '今日、僕自身の物語を始めます。'],
  ],
  [
    ['Everyone who got me here is sitting in this gym.', '僕を支えてくれた人がみんなここにいます。'],
    ['I know where I want to see them in the stands.', 'みんなに応援に来てほしい場所が決まりました。'],
  ],
  [
    ['I’ve seen the predictions too.', '記者の予想は僕も読みました。'],
    ['Let’s see if they called it…', 'さて、予想は当たっているでしょうか……'],
  ],
  [
    ['Coach? Got a second?', 'コーチ、今、時間ありますか？'],
    ['I wanted you to hear it from me first.', '誰よりも先に直接伝えたくて。'],
  ],
  [
    ['We’ve been teammates since we were kids.', '子供の頃からずっとチームメイトです。'],
    [
      'He’s been texting me all morning. Here’s my answer.',
      '朝から何度も連絡をくれた親友に、ここで返事をします。',
    ],
  ],
  [
    ['Mom drove me to practice after working nights.', '母は夜勤明けに練習へ送ってくれました。'],
    ['This moment is for her.', '今日のこの瞬間を母に捧げます。'],
  ],
  [
    ['Leaving was the hardest part.', 'チームを離れるのは辛かった。'],
    ['But the next chapter starts today.', '今日、新しい一歩を踏み出します。'],
  ],
  [
    [
      'I’ve heard “too small” and “not yet” my whole life.',
      'ずっと「小さい」「まだ早い」と言われました。',
    ],
    ['All I wanted was a chance.', '僕が欲しかったのはチャンスだけ。'],
  ],
  [
    ['I’m grateful for the faith you showed in me.', '僕を信じてくれて、感謝しています。'],
    ['After talking with my family, I have an update.', '家族と相談し、決意を固めました。'],
  ],
  [
    ['With the next pick…', '次の指名は…'],
    ['From high school film to the biggest stage.', 'あの日の高校の映像から、ついに大舞台へ。'],
  ],
  [
    ['The final whistle blows.', '終了の笛が鳴った。'],
    ['One season. A moment they’ll never forget.', '忘れられないシーズンになった。'],
  ],
]

// The arm and the cap share one local clock. Reversing the lift brings both
// back to their starting point before switching to another seat.
export const liftStart = 7.65
export const onHead = 10.8
const protestAt = onHead + 1.05
export const alternateLines: Pair[][] = [
  [
    [
      'I love every coach sitting at this table.',
      'ここまで声をかけてくれたコーチ全員に感謝しています。',
    ],
    ['But this is a business decision.', 'でも、これはビジネスとしての決断です。'],
  ],
  [
    ['My whole group chat thinks they know.', '友達はみんな行き先を知ってるつもりだけど……'],
    ['You might want to refresh your feed.', 'そろそろタイムラインを更新してみて。'],
  ],
  [
    ['I brought three hats. I only packed one bag.', '帽子はいくつも持ってきたけど、荷物はひとつ。'],
    ['Coach, save me a seat on that bus.', 'コーチ、バスに僕の席を空けておいて。'],
  ],
  [
    ['Everybody told me to take the easy road.', '周りには楽な道を選べって言われた。'],
    ['I want to earn my snaps.', '僕は自分で出場機会を勝ち取りたい。'],
  ],
]
const cues = {
  switch: { peak: onHead, turn: protestAt, reset: 14.3 },
  hesitate: { peak: 9.42, turn: 10, reset: 11.55 },
}
export const objections: Pair[] = [
  ['And sit on their bench for four years?!', 'そこで4年間ベンチに座る気なの！？'],
  ['What about the degree we talked about?!', '勉強のことはどうするの！？'],
  ['Is that how you’ll make the pros?!', 'そこで本当にプロになれるの！？'],
  ['That far from home?! Absolutely not!', '家からあんなに遠い学校、認めないわよ！'],
  ['You haven’t even checked the NIL terms!', 'NILの契約条件、ちゃんと確認したの！？'],
  ['I thought you wanted to win a title!', '優勝したいって言ってたじゃない！'],
]
export function broadcastFrame(e: Story, seconds: number) {
  const twist = e.twist
  let t = seconds,
    target = e.win,
    resultAt = onHead
  let phase: 'opening' | 'pick' | 'protest' | 'return' | 'last' | 'final' = 'opening'
  let entrance = 0,
    toss = 0
  if (twist?.kind === 'interrupted') {
    target = twist.first
    resultAt = protestAt + 2.9
    entrance = Math.max(0, seconds - protestAt)
    if (seconds >= protestAt) phase = 'protest'
    else if (seconds >= onHead) phase = 'pick'
  } else if (twist) {
    const { peak, turn, reset } = cues[twist.kind]
    const sprint = 1.95
    resultAt = reset + (onHead - liftStart) / sprint
    if (seconds < reset) {
      target = twist.first
      // Ease out to a dead stop. Then accelerate the reversal and the real pick.
      const pause = 0.26
      const reverse = Math.max(0, seconds - turn - pause) / (reset - turn - pause)
      const approach = Math.max(0, Math.min(1, (peak - seconds) / 0.9))
      const slowed = seconds < peak - 0.9 ? seconds : peak - 0.9 * approach ** 2 * (2 - approach)
      t = slowed - (peak - liftStart) * reverse ** 2
      if (e.toss) toss = reverse
      if (seconds >= turn) phase = 'return'
      else if (seconds >= peak) phase = 'pick'
    } else {
      t = Math.min(onHead, liftStart + (seconds - reset) * sprint) + Math.max(0, seconds - resultAt)
      phase = 'last'
    }
  }
  if (seconds >= resultAt) phase = 'final'
  return { t, target, phase, entrance, toss, end: resultAt + 1.6 }
}
