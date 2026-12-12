// Original synthesized broadcast stings and a low-volume instrumental loop.
let ctx: AudioContext | undefined
let music: number | undefined
export type Channel = 'music' | 'crowd' | 'sound'
export const volume = (channel: Channel) => Number(localStorage[channel] || 0)
const start = () => {
  if (!ctx && typeof AudioContext !== 'undefined') ctx = new AudioContext()
  if (ctx?.state === 'suspended') void ctx.resume()
  return ctx
}
function notes(
  channel: Channel,
  freqs: number[],
  delay: number,
  beat: number,
  duration: number,
  level: number,
) {
  const gain = volume(channel) / 100
  if (!gain) return
  const c = start()
  if (!c) return
  freqs.forEach((f, i) => {
    if (!f) return
    const s = c.createOscillator(),
      v = c.createGain(),
      at = c.currentTime + delay + i * beat
    s.type = 'triangle'
    s.frequency.value = f
    v.gain.setValueAtTime(0.0001, at)
    v.gain.linearRampToValueAtTime(level * gain, at + 0.03)
    v.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    s.connect(v).connect(c.destination)
    s.start(at)
    s.stop(at + duration + 0.01)
  })
}
export function ping(win = false) {
  notes('sound', win ? [392, 494, 587, 784] : [523, 659], 0, 0.09, 0.45, 0.11)
}
export function reveal(win: boolean) {
  notes('sound', win ? [262, 392, 523, 659, 784, 1046] : [330, 247, 196], 0, 0.145, 1, 0.13)
  const vol = volume('crowd')
  if (!vol) return
  const c = start()
  if (!c) return
  const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
    arr = b.getChannelData(0)
  for (let i = 0; i < arr.length; i++) arr[i] = (Math.random() - 0.5) * 0.9
  const source = c.createBufferSource(),
    filter = c.createBiquadFilter(),
    gain = c.createGain()
  source.buffer = b
  filter.type = 'bandpass'
  filter.frequency.value = win ? 830 : 440
  filter.Q.value = 0.6
  gain.gain.setValueAtTime(0, c.currentTime)
  gain.gain.linearRampToValueAtTime(vol * 0.004, c.currentTime + 0.3)
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 3)
  source.connect(filter).connect(gain).connect(c.destination)
  source.start()
}
export function soundtrack() {
  if (music) window.clearInterval(music)
  if (!volume('music')) return
  const phrase = () => {
    notes(
      'music',
      [73.42, 0, 73.42, 110, 98, 0, 98, 0, 58.27, 0, 87.31, 0, 65.41, 0, 98, 130.81],
      0,
      0.48,
      1.25,
      0.08,
    )
    notes(
      'music',
      [293.66, 349.23, 440, 0, 392, 0, 293.66, 0, 349.23, 0, 0, 440, 392, 0, 261.63, 0],
      0.24,
      0.48,
      1.5,
      0.036,
    )
  }
  phrase()
  music = window.setInterval(phrase, 7680)
}

export function tension(cue: 'pick' | 'protest' | 'return' | 'last') {
  if (cue === 'pick') notes('sound', [392, 494, 587], 0, 0.09, 0.55, 0.12)
  else if (cue === 'last') notes('sound', [92, 110, 0, 92, 110, 0, 123, 147], 0, 0.28, 0.2, 0.18)
  else notes('sound', [196, 139, 98, 65], 0, 0.06, 0.45, 0.22)
}
