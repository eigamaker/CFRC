import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
// English is the default even when the browser prefers Japanese.
const page = await browser.newPage({ locale: 'ja-JP', viewport: { width: 1440, height: 960 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e)
  console.error(e)
})
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text())
})
await page.goto(process.env.RC_URL || 'http://localhost:3000/', { waitUntil: 'networkidle' })
await page.screenshot({ path: '/tmp/main.png' })
page.setDefaultTimeout(12000)
import assert from 'node:assert/strict'
const click = (s) => page.getByRole('button', { name: s }).first().click()
const snap = async (s) => {
  await page.waitForTimeout(320)
  await page.screenshot({ path: '/tmp/' + s + '.png' })
}
const close = () => page.keyboard.press('Escape')
assert.equal(await page.locator('html').getAttribute('lang'), 'en')
page.on('dialog', (dialog) => dialog.accept())
const targets = () => page.locator('.hero h1, .officeBrief .briefItem b').allTextContents()
const start = async (name) => {
  await page.getByLabel('Coach name').fill(name)
  await click('Start career')
  await page.locator('.school').waitFor()
}
await click('Start career')
assert.equal(await page.getByLabel('Coach name').evaluate((input) => input.validity.valueMissing), true)
await click('School names')
const uploadNames = (csv) =>
  page.locator('.namesActions input').setInputFiles({
    name: 'names.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csv),
  })
await uploadNames('id,name\nXX99,No such school')
await page.getByRole('alert').waitFor()
await uploadNames('id,name\nOR01,Harbor State')
await page.locator('.nameDiff').waitFor()
assert.equal(await page.locator('#programName').innerText(), 'Cascade Valley')
await click('Apply names')
await page.reload({ waitUntil: 'networkidle' })
assert.equal(await page.locator('#programName').innerText(), 'Harbor State')
await click('School names')
await click('Restore defaults')
await click('Apply names')
assert.equal(await page.locator('#programName').innerText(), 'Cascade Valley')
await click('How to play')
await page.getByText('Build your board').waitFor()
await close()
await click('Edit appearance')
await click('Next hairstyle')
await click('Glasses')
await snap('edit')
await click('Apply')
const avatar = await page.locator('.portraitButton .face').innerHTML()
await start('Casey Brooks')
assert.equal(await page.locator('.sidefoot .face').innerHTML(), avatar)
const original = await targets()
assert.ok(original.length > 1)
await page.reload({ waitUntil: 'networkidle' })
assert.equal(await page.locator('.launchResume .face').innerHTML(), avatar)
await click('Continue')
assert.deepEqual(await targets(), original)
await page.locator('.school').click()
await start('New coach')
assert.notDeepEqual(await targets(), original)
// Use a repeatable world for the week-by-week playthrough.
await page.locator('.school').click()
await click('Advanced settings')
await page.getByLabel('World seed').fill('16')
await click('Done')
await start('Alex Morgan')
const fitsWindow = async () => {
  const extra = await page.evaluate(() => [
    document.documentElement.scrollWidth - innerWidth,
    document.documentElement.scrollHeight - innerHeight,
  ])
  assert.ok(
    extra.every((n) => n <= 1),
    'Page overflow ' + extra,
  )
}
await page.setViewportSize({ width: 1280, height: 680 })
await fitsWindow()
assert.ok(await page.locator('.wire').evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight))
await page.setViewportSize({ width: 390, height: 844 })
for (const [label, selector] of [
  ['Boosters', '.officeBrief .panel:last-child'],
  ['Board', '.emptyBoard'],
  ['Inbox', '.officeFeed'],
  ['Staff', '.officeBrief .panel:first-child'],
]) {
  await page.locator('.deskTabs').getByRole('button', { name: label }).click()
  assert.equal(await page.locator(selector).isVisible(), true)
  await fitsWindow()
}
await page.setViewportSize({ width: 1440, height: 960 })
assert.match(await page.locator('.hero .meta').innerText(), /#1 National/)
await click('View profile')
await click('HS stats')
assert.equal(await page.locator('.statCard').count(), 1)
assert.ok(
  await page
    .locator('.playerActions')
    .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
)
await close()
// The inbox contains leads. None are automatically put on the board.
assert.equal(await page.locator('.emptyBoard').count(), 1)
await page.locator('nav').getByText('Film Room', { exact: true }).click()
await page
  .locator('.reelRow')
  .first()
  .getByRole('button', { name: /Analyze/ })
  .click()
await page.getByText('Analysis results').waitFor()
await page.locator('nav').getByText('The Office').click()
await page.locator('nav').getByText('Film Room', { exact: true }).click()
await page.getByText('Analysis results').waitFor()
await click('Analyze batch')
assert.equal(
  await page
    .locator('.reelRow')
    .getByRole('button', { name: /Analyze/ })
    .count(),
  0,
)
await page.locator('nav').getByText('The Office').click()
assert.equal(await page.locator('.emptyBoard').count(), 1)
await page.locator('.dashboard .msg').filter({ hasText: 'checks in' }).first().click()
await click('Player file')
await snap('bio')
await click('Scout 2h')
assert.equal(await page.getByRole('button', { name: /Watch film/ }).count(), 0)
await click('Offer scholarship')
await click('Confirm')
await click('Propose NIL')
await page.getByLabel('Contract term').selectOption('4')
await snap('nil-terms')
assert.match(await page.locator('.terms .proposal').innerText(), /2030/)
await click('Confirm')
await close()
await close()
await click('Prospects')
await snap('list')
const players = page.locator('.screen .scroll')
assert.ok(await players.evaluate((el) => el.clientHeight > 200 && el.clientHeight < el.scrollHeight))
await players.evaluate((el) => (el.scrollTop = 500))
await click('Next page')
assert.equal(await players.evaluate((el) => el.scrollTop), 0)
await click('Previous page')
await fitsWindow()
await page.locator('input[type=checkbox]').nth(0).check()
await page.locator('input[type=checkbox]').nth(1).check()
await click('Compare')
await click(/^Back$/)
await click('Recruiting Map')
await snap('map')
for (const name of [
  'Film Room',
  'Roster',
  'Coaching Staff',
  'Boosters',
  'Rankings',
  'Player Stats',
  'NFL Draft',
  'My Recruits',
  'Career',
  'NIL & Finances',
  'Visits',
  'Calendar & Gameday',
  'Transfer Portal',
  'National Network',
  'Big Board',
  'The Office',
]) {
  await page.locator('nav').getByText(name, { exact: true }).click()
  if (['Film Room', 'Visits', 'Transfer Portal', 'Big Board'].includes(name))
    assert.equal(await page.locator('.needGrid button').count(), 13)
  await fitsWindow()
  if (name === 'Roster') {
    await page.locator('.unitTabs').getByRole('button', { name: /^All/ }).click()
    assert.equal(await page.locator('.roomPlayer').count(), 92)
    assert.ok(
      await page
        .locator('.room')
        .evaluateAll((cards) => cards.every((el) => el.scrollHeight <= el.clientHeight + 1)),
    )
    await page
      .locator('.unitTabs')
      .getByRole('button', { name: /Skill positions/ })
      .click()
    await page.getByLabel('Filter position').selectOption('0')
    assert.equal(await page.locator('.roomPlayer').count(), 4)
    await page.locator('.roomPlayer').first().click()
    assert.doesNotMatch(await page.locator('.report').innerText(), /\?/)
    await close()
    await page.getByRole('button', { name: 'List', exact: true }).click()
    await page.getByRole('button', { name: 'NIL', exact: true }).click()
    assert.equal(await page.locator('.dense tbody tr').count(), 4)
  }
  if (name === 'Player Stats') {
    await page.getByLabel('Category', { exact: true }).selectOption('4')
    await click('Sacks')
    assert.equal(await page.locator('.league tbody tr').count(), 80)
    const values = await page.locator('.league tbody .leadStat').allTextContents()
    assert.ok(+values[0] > 0 && values.every((x, i) => !i || +x <= +values[i - 1]))
  }
  if (name === 'NFL Draft') assert.equal(await page.locator('.league tbody tr').count(), 224)
  if (name === 'Coaching Staff') assert.equal(await page.locator('.staffBio').count(), 3)
  if (name === 'Calendar & Gameday')
    assert.match(await page.locator('.milestone').innerText(), /Mar 23, 2026/)
}
await click('Advance Week')
await page.waitForSelector('.busy', { state: 'hidden' })
await page.waitForSelector('text=Week 2 · Offseason')
await page.locator('.weekReport').waitFor()
assert.match(await page.locator('.weekReport').innerText(), /Analyze reel/)
await snap('week-summary')
await click('Continue')
await page.reload({ waitUntil: 'networkidle' })
await click('Continue')
assert.match(await page.locator('.date').innerText(), /Week 2/)
await click('Advance options')
await click('Next key date')
await page.waitForSelector('text=Week 3 · Offseason')
await page.locator('.weekReport').waitFor()
await click('Continue')
await page
  .getByText(/· A second opinion/)
  .first()
  .click()
await click('Send a regional scout')
await close()
await click('Settings')
await click('School names')
await page.getByLabel('School name OR01', { exact: true }).fill('River Heights')
await click('Apply names')
await close()
assert.equal(await page.locator('.school b').innerText(), 'River Heights')
await click('Advance options')
await click('Next key date')
await page.waitForSelector('.broadcast')
await snap('show')
assert.equal(await page.locator('.stage').count(), 1)
assert.equal(await page.locator('.announced').count(), 0)
await click('Reveal now')
await snap('winner')
const decision = page.locator('.announced .quote strong')
const school = await decision.innerText()
assert.equal(school.toLowerCase(), 'river heights')
// The simulation worker also uses the edited name in permanent news items.
await page.waitForFunction(
  async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('keyval-store')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const request = db.transaction('keyval').objectStore('keyval').get('auto')
    db.close()
    return new Promise((resolve, reject) => {
      request.onsuccess = () =>
        resolve(request.result.history.some((e) => e.title[0].endsWith('→ River Heights')))
      request.onerror = () => reject(request.error)
    })
  },
  null,
  { polling: 300 },
)
await click('Replay')
await page.waitForSelector('.studio:not(.announced)')
await click('Reveal now')
assert.equal(await decision.innerText(), school)
await click('Continue')
await page.locator('.weekReport').waitFor()
await click('Continue')
await page.locator('.save').click()
await page.getByText('Save', { exact: true }).first().click()
await page.getByText('Load', { exact: true }).first().waitFor()
await close()
await click('Advance Week')
await page.waitForSelector('text=Week 11 · Offseason')
await page.locator('.weekReport').waitFor()
await click('Continue')
await page.locator('.save').click()
await page.getByText('Load', { exact: true }).first().click()
await page.waitForSelector('text=Week 10 · Offseason')
await page.reload({ waitUntil: 'networkidle' })
await click('Load game')
await click(/Slot 1/)
await page.waitForSelector('text=Week 10 · Offseason')
await page.locator('.school').click()
await click(/Starting school/)
await snap('schools')
assert.equal(await page.locator('.schoolOptions button').count(), 138)
await page.getByLabel('Conference', { exact: true }).selectOption('Southern Crown')
await page.getByLabel('Search schools').fill('Redstone State')
await click(/Redstone State/)
await click(/Background/)
await click(/Negotiator/)
await start('Jamie Lee')
await page.waitForSelector('text=Week 1 · Offseason')
assert.equal(await page.locator('.school b').innerText(), 'Redstone State')
await click('Career')
assert.match(await page.locator('.bio').innerText(), /Negotiator/)
await click('Upgrade evaluation')
assert.match(await page.locator('.skillLine').first().innerText(), /1\/5/)
await page.locator('.reviewStrip').click()
await click('NIL value')
assert.equal(await page.locator('tbody tr').count(), 138)
await fitsWindow()
await click('The Office')
await click('Settings')
await click('Language')
await close()
await page.reload({ waitUntil: 'networkidle' })
assert.equal(await page.locator('html').getAttribute('lang'), 'ja')
await click('続きから')
await page.getByRole('button', { name: '翌週へ' }).waitFor()
await page.setViewportSize({ width: 1366, height: 768 })
await snap('jp')
await page.setViewportSize({ width: 390, height: 844 })
await snap('small')
await page.setViewportSize({ width: 1440, height: 960 })
await click('設定')
await click('Language')
await page.reload({ waitUntil: 'networkidle' })
assert.equal(await page.locator('html').getAttribute('lang'), 'en')
await click('Continue')
await page.getByRole('button', { name: 'Advance Week' }).waitFor()
const go = (name) => page.locator('nav').getByText(name, { exact: true }).click()
await go('Prospects')
const needs = page.locator('.needGrid button')
assert.equal(await needs.first().getAttribute('title'), 'Need / Commits / Live offers / Holds')
await needs.first().click()
for (let i = 0; i < 3; i++) await page.locator('tbody input[type=checkbox]').nth(i).check()
await page
  .locator('.tools .actions')
  .getByRole('button', { name: /Scout 3\/3/ })
  .click()
assert.equal(await page.locator('.hoursLeft').first().innerText(), '34h')
for (let i = 0; i < 3; i++)
  assert.match(await page.locator('tbody tr').nth(i).locator('.confidence').innerText(), /\d+%/)
await go('Big Board')
assert.equal(await page.locator('tbody tr').count(), 0)
await go('Prospects')
await needs.first().click()
for (let i = 0; i < 2; i++) await page.getByLabel('Bookmark').nth(i).click()
await page.locator('tbody .person').first().click()
assert.match(await page.locator('.bio').innerText(), /\d′\d+″ \(\d+ cm\)/)
await click('Offer scholarship')
await page.getByLabel('Offer status').selectOption('hold')
await click('Confirm')
await click('Activate offer')
await page.getByRole('button', { name: /Hold offer/ }).waitFor()
await close()
await go('Big Board')
await needs.first().click()
const names = page.locator('tbody .person')
assert.equal(await names.count(), 2)
const first = await names.first().innerText()
await page
  .getByLabel(/Move down/)
  .first()
  .click()
assert.equal(await names.last().innerText(), first)
await needs.nth(1).click()
assert.equal(await page.locator('.screen').getAttribute('data-page'), 'board')
assert.equal(await names.count(), 0)
await browser.close()
assert.equal(errors.length, 0)
