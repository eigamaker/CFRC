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
page.setDefaultTimeout(5000)
import assert from 'node:assert/strict'
const click = (s) => page.getByRole('button', { name: s }).first().click()
const snap = async (s) => {
  await page.waitForTimeout(320)
  await page.screenshot({ path: '/tmp/' + s + '.png' })
}
const close = () => page.keyboard.press('Escape')
assert.equal(await page.locator('html').getAttribute('lang'), 'en')
page.on('dialog', (dialog) => dialog.accept())
const targets = () => page.locator('.hero h1, .dashboard .person b').allTextContents()
const original = await targets()
assert.ok(original.length > 1)
await page.reload({ waitUntil: 'networkidle' })
assert.deepEqual(await targets(), original)
await page.locator('.school').click()
await click('Start career')
await page.locator('.dialog').waitFor({ state: 'hidden' })
assert.notDeepEqual(await targets(), original)
// Use a repeatable world for the week-by-week playthrough.
await page.locator('.school').click()
await page.getByLabel('World seed').fill('1')
await click('Start career')
await page.locator('.dialog').waitFor({ state: 'hidden' })
await click('View profile')
await snap('bio')
await click('Scout 2h')
await click('Watch film')
await click('Game tape 1')
await close()
await click('Make offer')
await click('Confirm')
await close()
await click('Prospects')
await snap('list')
await page.locator('input[type=checkbox]').nth(0).check()
await page.locator('input[type=checkbox]').nth(1).check()
await click('Compare')
await click(/^Back$/)
await click('Recruiting Map')
await snap('map')
for (const name of [
  'Film Room',
  'Roster',
  'Gameday',
  'Rankings',
  'My Recruits',
  'Career',
  'NIL & Finances',
  'Visits',
  'Calendar',
  'Transfer Portal',
  'National Network',
  'Big Board',
  'The Office',
])
  await page.locator('nav').getByText(name, { exact: true }).click()
await click('Advance Week')
await page.waitForSelector('.busy', { state: 'hidden' })
await page.waitForSelector('text=Week 2 · Offseason')
await page.reload({ waitUntil: 'networkidle' })
assert.match(await page.locator('.date').innerText(), /Week 2/)
await click('Advance options')
await click('Next key date')
await page.waitForSelector('text=Week 3 · Offseason')
await page
  .getByText(/· A second opinion/)
  .first()
  .click()
await click('Send a regional scout')
await close()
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
assert.equal(school.toLowerCase(), 'oregon')
await click('Replay')
await page.waitForSelector('.studio:not(.announced)')
await click('Reveal now')
assert.equal(await decision.innerText(), school)
await click('Continue')
await page.locator('.save').click()
await page.getByText('Save', { exact: true }).first().click()
await page.getByText('Load', { exact: true }).first().waitFor()
await close()
await click('Advance Week')
await page.waitForSelector('text=Week 15 · Offseason')
await page.locator('.save').click()
await page.getByText('Load', { exact: true }).first().click()
await page.waitForSelector('text=Week 14 · Offseason')
await page.locator('.school').click()
await page.locator('.dialog select').nth(2).selectOption('90')
await click('Start career')
await page.waitForSelector('text=Week 1 · Offseason')
assert.notEqual(await page.locator('.school b').innerText(), 'Oregon')
await click('Settings')
await click('Language')
await close()
await page.reload({ waitUntil: 'networkidle' })
assert.equal(await page.locator('html').getAttribute('lang'), 'ja')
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
await page.getByRole('button', { name: 'Advance Week' }).waitFor()
await browser.close()
assert.equal(errors.length, 0)
