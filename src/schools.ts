// Simulation pack. Ratings and annual football budgets are tuning parameters, not financial reports.
const pack: Record<string, string> = {
  'Big Ten':
    'Oregon:OR:97|Ohio State:OH:98|Michigan:MI:94|Penn State:PA:92|USC:CA:89|Washington:WA:86|Indiana:IN:92|Iowa:IA:81|Illinois:IL:79|Maryland:MD:72|Michigan State:MI:77|Minnesota:MN:78|Nebraska:NE:83|Northwestern:IL:68|Purdue:IN:68|Rutgers:NJ:74|UCLA:CA:78|Wisconsin:WI:82',
  SEC: 'Texas:TX:98|Alabama:AL:96|Georgia:GA:98|LSU:LA:94|Tennessee:TN:89|Texas A&M:TX:94|Arkansas:AR:77|Auburn:AL:84|Florida:FL:86|Kentucky:KY:75|Mississippi State:MS:72|Missouri:MO:83|Oklahoma:OK:89|Ole Miss:MS:91|South Carolina:SC:82|Vanderbilt:TN:78',
  ACC: 'Boston College:MA:66|California:CA:74|Clemson:SC:90|Duke:NC:78|Florida State:FL:86|Georgia Tech:GA:82|Louisville:KY:83|Miami:FL:94|NC State:NC:80|North Carolina:NC:79|Pittsburgh:PA:80|SMU:TX:84|Stanford:CA:74|Syracuse:NY:73|Virginia:VA:78|Virginia Tech:VA:79|Wake Forest:NC:70',
  'Big 12':
    'Arizona:AZ:76|Arizona State:AZ:83|Baylor:TX:80|BYU:UT:87|Cincinnati:OH:74|Colorado:CO:79|Houston:TX:77|Iowa State:IA:82|Kansas:KS:76|Kansas State:KS:82|Oklahoma State:OK:78|TCU:TX:82|Texas Tech:TX:92|UCF:FL:73|Utah:UT:85|West Virginia:WV:76',
  Independent: 'Notre Dame:IN:95|UConn:CT:60',
  'Pac-12':
    'Oregon State:OR:67|Washington State:WA:68|Boise State:ID:76|Colorado State:CO:60|Fresno State:CA:65|San Diego State:CA:66|Utah State:UT:58|Texas State:TX:63',
  American:
    'Army:NY:65|Charlotte:NC:48|East Carolina:NC:60|Florida Atlantic:FL:54|Memphis:TN:72|Navy:MD:66|North Texas:TX:65|Rice:TX:54|South Florida:FL:68|Temple:PA:54|Tulane:LA:74|Tulsa:OK:51|UAB:AL:52|UTSA:TX:64',
  'Sun Belt':
    'Appalachian State:NC:65|Arkansas State:AR:55|Coastal Carolina:SC:59|Georgia Southern:GA:60|Georgia State:GA:52|James Madison:VA:73|Louisiana:LA:60|Louisiana Tech:LA:55|Marshall:WV:62|Old Dominion:VA:57|South Alabama:AL:56|Southern Miss:MS:54|Troy:AL:62|ULM:LA:44',
  MAC: 'Akron:OH:42|Ball State:IN:45|Bowling Green:OH:53|Buffalo:NY:55|Central Michigan:MI:52|Eastern Michigan:MI:51|Kent State:OH:40|Miami (OH):OH:60|Ohio:OH:62|Toledo:OH:61|UMass:MA:43|Western Michigan:MI:56|Sacramento State:CA:48',
  'Mountain West':
    'Air Force:CO:61|Hawaii:HI:54|Nevada:NV:50|New Mexico:NM:56|San Jose State:CA:55|UNLV:NV:68|Wyoming:WY:52|UTEP:TX:50|Northern Illinois:IL:58|North Dakota State:ND:65',
  CUSA: 'Delaware:DE:52|FIU:FL:50|Jacksonville State:AL:56|Kennesaw State:GA:52|Liberty:VA:64|Middle Tennessee:TN:48|Missouri State:MO:52|New Mexico State:NM:47|Sam Houston:TX:50|Western Kentucky:KY:62',
}
export const schools = Object.entries(pack).flatMap(([conf, s]) =>
  s.split('|').map((line) => {
    const [name, state, r] = line.split(':')
    return {
      name,
      state,
      conf,
      rating: +r,
      abbr:
        name.split(' ').length > 1
          ? name
              .split(' ')
              .map((w) => w[0])
              .join('')
          : name.slice(0, 3).toUpperCase(),
    }
  }),
)
export const states =
  'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(
    ' ',
  )
export const positions = 'QB RB WR TE OT IOL EDGE DT LB CB S K P'.split(' ')
export const need = [4, 7, 12, 5, 8, 9, 8, 8, 10, 9, 8, 2, 2]
export const archetypes = [
  'Field General',
  'Elusive Back',
  'Deep Threat',
  'Vertical Threat',
  'Pass Protector',
  'Power Blocker',
  'Speed Rusher',
  'Run Stopper',
  'Field General',
  'Man Coverage',
  'Zone Coverage',
  'Accurate',
  'Power',
]
export const motives = ['Playing time', 'Education', 'Pro career', 'Family', 'NIL', 'Championships']
export const schemes = ['Air Raid', 'Spread', 'Pro Style', 'Power Run']
export const roles = ['Recruiting Coordinator', 'Director of Player Personnel', 'General Manager']
export const backgrounds = [
  'Former Player',
  'High School Coach',
  'Film Analyst',
  'Negotiator',
  'Graduate Assistant',
]
export const rules = {
  year: 2026,
  limit: 105,
  signing: 44,
  portal: 49,
  days: 10,
  contact: (week: number) =>
    week >= 22 && week <= 25 ? 'Dead' : week < 8 ? 'Quiet' : week < 17 ? 'Evaluation' : 'Contact',
}
