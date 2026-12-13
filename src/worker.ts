import { advance, type Game } from './engine'
self.onmessage = ({ data }: { data: { g: Game; n: number } }) => {
  const { g, n } = data
  for (let i = 0; i < n; i++) {
    advance(g)
    if (
      (g.mail[0]?.topic && g.mail[0].week === g.week) ||
      g.queue.length ||
      g.fired ||
      g.day ||
      [1, 17, 20, 27, 40, 44, 45, 50].includes(g.week)
    )
      break
  }
  postMessage(g)
}
