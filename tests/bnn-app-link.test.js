// @vitest-environment jsdom
// tests/bnn-app-link.test.js — kl-02 (05-12-2026)
// विशेष link (#k=1&…) से कुंडली: पढ़ना, जाँच, ग़लत link, गोचर, हिंदी नाम की encoding,
// engine तुरंत शुरू, शर्तें स्वीकारने पर ही खुलना, और जन्म-तारीख़/समय का ढाँचा (1.0.6 का DOB bug)।
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP = path.resolve(__dirname, '../../../bnn-kundli-windows/app')
const hasApp = fs.existsSync(path.join(APP, 'app.js')) && fs.existsSync(path.join(APP, 'terms.js'))
const tick = (ms) => new Promise((r) => setTimeout(r, ms))

const GITA = { n: 'गीता', g: 'F', d: '2000-04-23', t: '18:39', lat: 18.5204, lon: 73.8567, tz: 5.5, pl: 'Pune' }
const link = (o) => 'https://mybapuji.com/bnn-shakti/#' + new URLSearchParams(
  Object.assign({ k: '1' }, o)).toString()

async function boot(opts = {}) {
  const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8')
  const dom = new JSDOM(html, { url: 'http://localhost/' + (opts.hash || ''), runScripts: 'outside-only' })
  const w = dom.window
  w.alert = () => {}; w.confirm = () => true; w.print = () => {}
  if (opts.desktop) w.desktop = { isDesktop: true }
  w.fetch = async () => ({ ok: false, json: async () => null })
  const calls = []
  w.BNNEngine = opts.noEngine ? undefined : {
    compute: async (rec) => { calls.push(rec); throw new Error('STUB') },
    transitNow: async () => null, transitTables: async () => null, specialTransit: async () => []
  }
  w.__bnnStartCalls = 0
  w.__bnnEngineStart = () => { w.__bnnStartCalls++ }
  if (opts.terms) w.localStorage.setItem('bnn_terms_v1', JSON.stringify(opts.terms))
  if (opts.records) w.localStorage.setItem('bnn_kundli_v1', JSON.stringify({ records: opts.records, groups: ['परिवार'], nextRef: 99 }))
  for (const f of ['tz.js', 'geo.js', 'places.js', 'version.js', 'help.js', 'terms.js', 'app.js']) {
    const fp = path.join(APP, f)
    if (fs.existsSync(fp)) w.eval(fs.readFileSync(fp, 'utf8'))
  }
  await tick(30)
  if (w.document.querySelectorAll('#fGroup option').length === 0) w.document.dispatchEvent(new w.Event('DOMContentLoaded', { bubbles: true }))
  await tick(80)
  return { w, calls }
}
const $ = (w, id) => w.document.getElementById(id)
const bar = (w) => w.document.getElementById('kLinkBar')

describe.skipIf(!hasApp)('kl-02 — link से कुंडली', () => {
  it('पढ़ना: पूरा link, सब मान सही; हिंदी नाम और किसी भी क्रम के मान', async () => {
    const { w } = await boot({ terms: { v: 1, at: 'x' } })
    const P = w.BNNKundliLink
    expect(P.version).toBe('1')
    const r = P.parse(link(GITA))
    expect(r.ok).toBe(true)
    expect(r.link).toMatchObject({
      name: 'गीता', gender: 'स्त्री', date: '2000-04-23', time: '18:39:00',
      lat: 18.5204, lon: 73.8567, tz: 5.5, dst: 0, place: 'Pune', gd: '', gt: ''
    })
    // बिना # के भी (desktop में चिपकाने के लिए), और मानों का क्रम अलग
    const r2 = P.parse('k=1&lat=-33.8688&lon=151.2093&tz=10&dst=1&g=M&d=1980-01-22&t=20:30&n=Jason')
    expect(r2.ok).toBe(true)
    expect(r2.link).toMatchObject({ name: 'Jason', gender: 'पुरुष', time: '20:30:00', lat: -33.8688, lon: 151.2093, tz: 10, dst: 1 })
    // record — app के अपने ढाँचे में
    const rec = P.recFromParams(r.link)
    expect(rec).toMatchObject({ date: '23-04-2000', time: '18:39:00', lat: 18.5204, lon: 73.8567, gmt: 5.5, dst: 0, gender: 'स्त्री', name: 'गीता', place: 'Pune' })
    expect(rec.gmtText).toBe('+05:30')
    w.close()
  })

  it('गोचर (gd/gt) और DST पढ़ना', async () => {
    const { w } = await boot({ terms: { v: 1, at: 'x' } })
    const r = w.BNNKundliLink.parse(link(Object.assign({}, GITA, { gd: '2026-11-25', gt: '12:00' })))
    expect(r.ok).toBe(true)
    expect(r.link.gd).toBe('2026-11-25'); expect(r.link.gt).toBe('12:00')
    const ny = w.BNNKundliLink.parse(link({ n: 'David', g: 'M', d: '1985-08-15', t: '14:47', lat: 40.7128, lon: -74.006, tz: -5, dst: 1 }))
    expect(ny.ok).toBe(true)
    expect(ny.link).toMatchObject({ tz: -5, dst: 1, lon: -74.006 })
    w.close()
  })

  it('ग़लत/अधूरा link: साफ़ हिंदी संदेश और सही कारण', async () => {
    const { w } = await boot({ terms: { v: 1, at: 'x' } })
    const P = w.BNNKundliLink
    const code = (o) => { const r = P.parse(typeof o === 'string' ? o : link(o)); return r.ok ? 'ok' : r.err.code }
    expect(code('https://mybapuji.com/bnn-shakti/')).toBe('no-k')
    expect(code('')).toBe('no-k')
    expect(code(Object.assign({}, GITA, { k: '2' }))).toBe('ver')
    expect(code(Object.assign({}, GITA, { g: '' }))).toBe('g')
    expect(code(Object.assign({}, GITA, { d: '' }))).toBe('d')
    expect(code(Object.assign({}, GITA, { d: '2000-02-31' }))).toBe('d-bad')
    expect(code(Object.assign({}, GITA, { d: '23-04-2000' }))).toBe('d-bad')
    expect(code(Object.assign({}, GITA, { t: '' }))).toBe('t')
    expect(code(Object.assign({}, GITA, { t: '25:00' }))).toBe('t-bad')
    expect(code(Object.assign({}, GITA, { lat: '91' }))).toBe('lat-bad')
    expect(code(Object.assign({}, GITA, { lon: '-181' }))).toBe('lon-bad')
    expect(code(Object.assign({}, GITA, { tz: '15' }))).toBe('tz-bad')
    expect(code(Object.assign({}, GITA, { dst: '9' }))).toBe('dst-bad')
    expect(code(Object.assign({}, GITA, { gd: '2026-13-01' }))).toBe('gd-bad')
    expect(P.errText({ code: 'd' })).toMatch(/तारीख़/)
    expect(P.errText({ code: 'lat-bad' })).toMatch(/अक्षांश/)
    w.close()
  })

  it('link खुलते ही: engine तुरंत शुरू, बिना कुछ भरे कुंडली बनी (record हूबहू)', async () => {
    const { w, calls } = await boot({ hash: '#' + new URLSearchParams(Object.assign({ k: '1' }, GITA)).toString(), terms: { v: 1, at: 'x' } })
    expect(w.__bnnStartCalls).toBe(1)        // load का इंतज़ार नहीं
    expect(calls.length).toBe(1)
    expect(calls[0]).toMatchObject({
      name: 'गीता', gender: 'स्त्री', date: '23-04-2000', time: '18:39:00',
      lat: 18.5204, lon: 73.8567, gmt: 5.5, dst: 0, place: 'Pune'
    })
    expect(bar(w)).toBeTruthy()              // पट्टी मौजूद (engine-fail की हालत में भी)
    // kl-03 का फ़ैसला (क): पता रहता है, ताकि refresh पर वही कुंडली फिर खुले
    expect(w.location.hash).toBe('#' + new URLSearchParams(Object.assign({ k: '1' }, GITA)).toString())
    w.close()
  })

  it('पहली बार शर्तें: पहले खिड़की, स्वीकार करते ही कुंडली खुले (link न खोए)', async () => {
    const { w, calls } = await boot({ hash: '#' + new URLSearchParams(Object.assign({ k: '1' }, GITA)).toString() })
    expect($(w, 'termsModal').hidden).toBe(false)
    expect(calls.length).toBe(0)             // शर्तों से पहले कुछ नहीं
    expect(bar(w)).toBeTruthy()
    const chk = $(w, 'tmChk'); chk.checked = true; chk.dispatchEvent(new w.Event('change'))
    $(w, 'tmGo').click()
    await tick(60)
    expect(calls.length).toBe(1)
    expect(calls[0].name).toBe('गीता')
    w.close()
  })

  it('ग़लत link पर ऐप सामान्य चले, crash नहीं, और कुछ गिना न जाए', async () => {
    const { w, calls } = await boot({ hash: '#k=1&d=xx&g=F&t=10:00&lat=1&lon=1&tz=5.5', terms: { v: 1, at: 'x' } })
    expect(calls.length).toBe(0)
    expect(bar(w)).toBeTruthy()
    expect(bar(w).textContent).toMatch(/link/)
    expect(w.document.querySelector('.shell').hidden).toBe(false)   // form सामने
    expect(w.location.hash).toBe('')          // ग़लत link भी बार-बार न खुले
    expect($(w, 'fName').value).toBe('')
    w.close()
  })

  it('जन्म-तारीख़/समय का ढाँचा: सूची से खोलने पर भरे अंकों पर नहीं चढ़ता (1.0.6 bug)', async () => {
    const rec = {
      id: 11, ref: 1, name: 'basant', group: 'परिवार', gender: 'पुरुष', mobile: '', date: '22-01-1980', time: '20:30:00',
      country: 'भारत', countryEN: 'India', state: 'मध्य प्रदेश', stateEN: 'Madhya Pradesh', place: 'बेतूल', placeEN: 'Betul',
      lat: 21.9006, lon: 77.9023, gmt: 5.5, gmtText: '+05:30', dst: 0
    }
    const { w } = await boot({ terms: { v: 1, at: 'x' }, records: [rec] })
    const skel = w.document.querySelector('.mskel')
    $(w, 'list').querySelector('.li').dispatchEvent(new w.MouseEvent('click', { bubbles: true }))
    await tick(40)
    expect($(w, 'fDate').value).toBe('22-01-1980')
    expect($(w, 'fTime').value).toBe('20:30:00')
    expect(skel.__html).toBe('')             // पूरा भरा → आगे कुछ बाक़ी नहीं
    expect($(w, 'fDate').getAttribute('data-badseg')).toBe('-1')
    // नई कुंडली: खाली खाने पर ढाँचा फिर दिखे
    $(w, 'btnNew').click()
    await tick(40)
    expect($(w, 'fDate').value).toBe('')
    expect(skel.__html).toBe('<i>DD-MM-YYYY</i>')
    w.close()
  })

  it('desktop जैसा वातावरण: hash न हो तो कुछ नहीं; साझा API मौजूद', async () => {
    const { w, calls } = await boot({ terms: { v: 1, at: 'x' } })
    expect(calls.length).toBe(0)
    expect(bar(w)).toBeNull()
    expect(typeof w.BNNKundliLink.parse).toBe('function')
    expect(typeof w.BNNKundliLink.recFromParams).toBe('function')
    expect(w.BNNKundliLink.state()).toBeNull()
    w.close()
  })

  it('desktop app में link वाला कोड चुप रहता है (कुछ अपने-आप नहीं खुलता)', async () => {
    const { w, calls } = await boot({ desktop: true, hash: '#' + new URLSearchParams(Object.assign({ k: '1' }, GITA)).toString(), terms: { v: 1, at: 'x' } })
    expect(w.__bnnStartCalls).toBe(0)
    expect(calls.length).toBe(0)
    expect(bar(w)).toBeNull()
    expect(w.document.querySelector('.shell').hidden).toBe(false)   // सामान्य form
    // पर साझा API फिर भी मौजूद रहे (kl-03 desktop में ख़ुद बुलाएगा)
    expect(w.BNNKundliLink.parse(w.location.hash).ok).toBe(true)
    w.close()
  })
})
