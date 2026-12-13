export function rnd(...seeds: number[]) {
  let h = 2166136261
  for (const s of seeds) h = Math.imul(h ^ (s | 0), 16777619)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export const pick = <T>(a: T[], n: number) => a[Math.floor(n * a.length)]
export const clamp = (n: number, l = 0, h = 100) => Math.min(h, Math.max(l, n))
export const first =
  'Malik Jaylen Jalen Isaiah Caleb Micah Darius Aiden Tre Mason Jordan Emmett Leo Andre Carson Kai Dallas Travis Jace DeAndre Bryce Ethan Jackson Austin Marcus Adrian Eli Damon Noah Julius Dylan Dante Donovan Devin Charles Omar Zion Cole Terrell Anthony Jamal Amari Amon James Cam Ryan Christian Julian Hunter Tanner Quinn Chase David Brady Jameson Xavier Chris Dominic Nate Myles Jacoby Kendall Trey Theo Miles Daniel Robert Blake CJ Cooper Logan Jake Lamar Troy Tyrese Luke Kenny Kaden Jeremiah Hudson Jaxson'.split(
    ' ',
  )
export const last =
  'Jones Howard Harris Webb Oakley Jones Reed Thomas Mercer Stewart Taylor Lewis Smith Johnson Walker Barnes Clark Lee McCoy Daniels Jefferson Williams Jackson Wright Alexander Carter Graham Hines Flores Butler King Powers Daniels Henderson Hill Castillo Harper Williams Moore Jenkins Fields Banks Lawson White Ellis Ortiz Jones Mendoza Edwards Brown Young Grant Bryant Okafor Foster Allen Ward Price Martin Thompson Owens Scott Sanders Simpson Moss Clark Hunt Faumuina Harris Davis Ewers Holland Green Hall Jefferson Lopez Butler Washington Cook Morgan Robinson Ross Baker Wright Rogers Murphy Nguyen James Coleman Keller Tate Woods Simmons Hicks Wilson Harris Lawson Garrett Clark Sullivan Allen Holmes Perry Ruiz Cohen Mason Franklin Austin Gray Bell Powell Grant Nelson Hill Brooks Cooper Moore Davis Stone Rivers Fisher Hughes Porter'.split(
    ' ',
  )
export const person = (id: number) => pick(first, rnd(id, 1)) + ' ' + pick(last, rnd(id, 2))
