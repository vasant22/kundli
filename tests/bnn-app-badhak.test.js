// @vitest-environment jsdom
// tests/bnn-app-badhak.test.js — 23-12-2026
// बाधक भाव और उसका ग्रह: पेटी, B के चिह्न, SPECIAL का खाना, सेटिंग्स और backup।
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'

const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../bnn-kundli-windows/app')
const hasApp = fs.existsSync(path.join(APP_DIR, 'app.js'))
const ORDER = ['jupiter', 'sun', 'moon', 'mars', 'mercury', 'venus', 'saturn', 'rahu', 'ketu']

// एक तैयार RESULT — print के लिए जितना चाहिए उतना (कुंडली 10 जैसा)
function makeResult(opts = {}) {
  // opts.exchanges = [[a,b], …]; opts.mid = मध्य-बिंदु का डेटा
  const pos = (rashi, deg) => rashi * 30 + deg
  const P = (key, rashi, deg, retro = false) => ({ key, rashi, degInSign: deg, longitude: pos(rashi, deg), retro, nakshatra: 5, pada: 2 })
  const planets = [
    P('sun', 1, 5.17), P('moon', 11, 24.33), P('mars', 4, 20.10), P('mercury', 10, 12.40, true),
    P('jupiter', 0, 1.0), P('venus', 10, 29.05, true), P('saturn', 2, 22.36), P('rahu', 8, 21.15, true), P('ketu', 2, 21.15, true),
  ]
  const cusps = Array.from({ length: 12 }, (_, i) => ({ n: i + 1, rashi: (11 + i) % 12, degInSign: 10 + i, longitude: pos((11 + i) % 12, 10 + i) }))
  const emptyRows = () => Object.fromEntries(ORDER.map((k) => [k, { list159: [], list1579: [] }]))
  const emptyBhava = () => Object.fromEntries(Array.from({ length: 12 }, (_, i) => [String(i + 1), { list159: [], list1579: [] }]))
  const special = () => ({
    rows: Object.fromEntries(ORDER.map((k) => [k, { owns: [], gives: [], sitsAt: 1, starLord: null, starAt: '' }])),
    lords: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 'sun'])),
    directors: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 'moon'])),
    inBhava: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, []])),
    inStarOf: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, []])),
  })
  const r311 = opts.r311 || { jupiter: [{ key: 'saturn', gap: 0.4, side: 3 }], saturn: [{ key: 'jupiter', gap: 0.4, side: 11 }] }
  const mid = opts.mid || { points: [pos(3, 21.25), pos(9, 21.25)], members: [{ key: 'jupiter', gap: 0.3 }], effective: true }
  const maha = (lord, y) => ({ lord, startISO: `${y}-01-01`, endISO: `${y + 10}-01-01`, age: { y: 5, m: 0, d: 0 }, bhukthis: [], andhirams: [] })
  return {
    calcVersion: 1, utc: { year: 1965, month: 5, day: 20, hour: 21, minute: 22, second: 0 }, offsetText: '+05:30',
    bnn: { ascendant: { key: 'asc', rashi: 11, degInSign: 24.29, longitude: pos(11, 24.29), retro: false }, cusps, planets, tithiIndex: 20, yogaIndex: 8 },
    exchanges: opts.exchanges || [],
    tables: {
      bhava: { AP: emptyBhava(), BP: emptyBhava() },
      planet: { AP: emptyRows(), BP: emptyRows() },
      special: { AP: special(), BP: special() },
      r311: { AP: r311, BP: opts.r311BP || r311 },
    },
    midpoint: { AP: mid, BP: opts.midBP || mid },
    astro: { AP: {}, BP: {} },
    labels: { AP: Object.fromEntries(ORDER.map((k) => [k, 11])), BP: Object.fromEntries(ORDER.map((k) => [k, 11])) },
    order: ORDER,
    prsss: Object.fromEntries(ORDER.map((k) => [k, []])),
    brsss: Array.from({ length: 12 }, () => []),
    dasha: {
      mahadashas: [maha('saturn', 2025), maha('mercury', 2035), maha('ketu', 2045), maha('venus', 2052), maha('sun', 2072),
        maha('moon', 2078), maha('mars', 2088), maha('rahu', 2095), maha('jupiter', 2113)],
      running: { mahaIndex: 0, bhukthiIndex: 0, andhiramIndex: 0, bhukthis: [], andhirams: [] },
    },
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rec = (n, name = 'कुंडली ' + n) => ({ id: 1000 + n, ref: n, name, group: 'जाँच', gender: 'पुरुष', mobile: '', date: '20-05-19' + (60 + n), time: '02:52:00', country: 'भारत', countryEN: 'India', state: '', stateEN: 'Maharashtra', place: 'Pune', placeEN: 'Pune', lat: 18.5, lon: 73.8, gmt: 5.5, gmtText: '+05:30', dst: 0 })

async function boot(opts = {}) {
  const { desktop = false } = opts
  const dom = new JSDOM(fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8'), { url: 'http://localhost/', runScripts: 'outside-only' })
  const w = dom.window
  w.BNN_PLACES = []; w.alert = () => {}; w.print = () => {}; w.scrollTo = () => {}
  if (desktop) w.desktop = { isDesktop: true }
  w.calls = { compute: 0 }; w.delay = { transit: 0, special: 0 }
  w.BNNEngine = opts.engine ? opts.engine(w) : {
    compute: async (r) => { w.calls.compute++; const x = makeResult(); x.who = r.ref; x.order.forEach((k) => { x.prsss[k] = ['sun', 'moon'] }); x.brsss = x.brsss.map(() => ['sun', 'moon']); return x },
    transitNow: async (r, when) => { const d = w.delay.transit; if (d) await sleep(d); return { snapshot: { planets: [], ascendant: { rashi: 0, degInSign: 0 } }, wall: when || { y: 2026, m: 11, d: 9, h: 12, mi: 0, s: 0 } } },
    specialTransit: async () => { const d = w.delay.special; if (d) await sleep(d); return [] },
  }
  w.localStorage.setItem('bnn_kundli_v1', opts.saved || JSON.stringify({ nextRef: 20, groups: ['जाँच'], records: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => rec(n, n === 8 ? '' : undefined)) }))
  for (const f of ['tz.js', 'geo.js', 'places.js', 'app.js']) { const fp = path.join(APP_DIR, f); if (fs.existsSync(fp)) w.eval(fs.readFileSync(fp, 'utf8')) }
  await sleep(40)
  if (!w.document.querySelectorAll('#fGroup option').length) w.document.dispatchEvent(new w.Event('DOMContentLoaded', { bubbles: true }))
  await sleep(60)
  w.$ = (id) => w.document.getElementById(id)
  w.all = (s) => [...w.document.querySelectorAll(s)]
  // पहली कुंडली सूची से, बाक़ी ＋ से
  w.first = async (n) => { w.$('btnFolder').click(); w.all('#openList tr[data-id]').find((t) => +t.dataset.id === 1000 + n).click(); w.$('btnShow').click(); await sleep(40) }
  w.add = async (n) => { w.$('tabAdd').click(); w.all('.tpRow').find((t) => +t.dataset.id === 1000 + n).click(); await sleep(40) }
  w.go = async (i) => { w.all('.kgo')[i].click(); await sleep(10) }
  w.names = () => w.BNNApp.tabs().map((t) => t.name)
  w.active = () => w.BNNApp.tabs().findIndex((t) => t.active)
  return w
}


// लग्न मीन → 7वीं राशि कन्या, भाव 7; edit से बनावटी स्थिति
const withResult = (edit) => ({ engine: () => ({
  compute: async () => { const x = makeResult(); for (const m of ['AP', 'BP']) edit(x, x.tables, m); return x },
  transitNow: async () => ({ snapshot: { planets: [], ascendant: { rashi: 0, degInSign: 0 } }, wall: { y: 2026, m: 11, d: 9, h: 12, mi: 0, s: 0 } }),
  specialTransit: async () => [], transitTables: async () => makeResult(),
}) })
const seat = (x, k, rashi) => { const p = x.bnn.planets.find((q) => q.key === k); p.rashi = rashi; p.longitude = rashi * 30 + 5 }
const cell = (key, percent) => ({ key, percent, label: key.slice(0, 3).toUpperCase() })
const text = (w, s) => { const e = w.$(s).cloneNode(true); e.querySelectorAll('.bdkB').forEach((b) => b.remove()); return e.textContent.trim() }
const settings = async (w, id, n) => { w.$('btnSettings').click(); w.all('#' + id + ' .tab')[n].click(); w.$('stClose').click(); await sleep(10) }

describe.skipIf(!hasApp)('बाधक', () => {
  it('भाव में कोई न बैठा हो तो राशि का स्वामी', async () => {
    const w = await boot(); await w.first(1)
    expect(w.$('pBadhak').hidden).toBe(false)
    expect(text(w, 'rBdkV')).toBe('MER · B07')
    expect(text(w, 'rBdkN')).toBe('मुख्य: —')
  })
  it('भाव और राशि दोनों में बैठा ग्रह भार लेता है; केवल भाव में बैठा नहीं', async () => {
    const both = await boot(withResult((x, t, m) => { seat(x, 'moon', 5); t.special[m].inBhava[7] = [{ key: 'moon' }] })); await both.first(1)
    expect(text(both, 'rBdkV')).toBe('MOO · B07')
    const only = await boot(withResult((x, t, m) => { t.special[m].inBhava[7] = [{ key: 'moon' }] })); await only.first(1)
    expect(text(only, 'rBdkV')).toBe('MER · B07')
  })
  it('साथ बैठा केतु भी गिना जाता है: पेटी, तालिका का पहला खाना और "मुख्य"', async () => {
    const w = await boot(withResult((x, t, m) => {
      seat(x, 'moon', 5); seat(x, 'ketu', 5); t.special[m].inBhava[7] = [{ key: 'moon' }, { key: 'ketu' }]
      t.planet[m].sun.list1579 = [cell('ketu', 80)]; t.planet[m].mars.list1579 = [cell('sun', 60), cell('moon', 40)]
    })); await w.first(1)
    expect(text(w, 'rBdkV')).toBe('MOO, KET · B07')
    expect(text(w, 'rBdkN')).toBe('मुख्य: SUN')
    w.all('#rPlanetTabs .tab').find((t) => t.dataset.t === '1579').click()
    const row = (n) => w.all('#rPlanet table.coltbl tr').find((r) => r.cells[0].textContent.startsWith(n))
    expect(row('SUN').querySelectorAll('.bdkB.f').length).toBe(1)
    expect(row('MAR').querySelectorAll('.bdkB').length).toBe(0)          // पहले खाने के सिवा कहीं नहीं
    w.all('#rPlanetTabs .tab').find((t) => t.dataset.t === 'special').click()
    expect(w.$('rPlanet').textContent).toContain('मुख्य 80%')
    expect(w.$('rPlanet').textContent).toContain('उप 40%')
  })
  it('बाधक राशि से कोई भाव शुरू न हो तो “भाव नहीं”', async () => {
    const w = await boot(withResult((x) => { const c = x.bnn.cusps[6]; c.rashi = 6; c.longitude = 181 })); await w.first(1)
    expect(text(w, 'rBdkV')).toBe('MER · भाव नहीं')
  })
  it('बंद करने पर सब चिह्न हटते हैं, दोबारा खोलने पर भी बंद; backup में दोनों चुनाव', async () => {
    const w = await boot(); await w.first(1)
    expect(w.all('.bdkG').length).toBeGreaterThan(0)
    await settings(w, 'stBdk', 1); await settings(w, 'stGlow', 1)
    expect(w.$('pBadhak').hidden).toBe(true)
    expect(w.all('.bdkG, .bdkT').length).toBe(0)
    expect(w.document.body.classList.contains('noglow')).toBe(true)
    const saved = Object.keys(w.localStorage).map((k) => w.localStorage.getItem(k)).join()
    expect(saved).toMatch(/"showBadhak":false/); expect(saved).toMatch(/"drishtiGlow":false/)
  })
  it('गोचर चार्ट की तालिकाओं में B नहीं', async () => {
    const w = await boot(withResult((x, t, m) => { t.planet[m].sun.list1579 = [cell('mercury', 80)] })); await w.first(1)
    expect(w.all('#rPlanet .bdkB').length).toBe(1)
    w.$('btnTransitMode').click(); await sleep(30)
    expect(w.all('#rPlanet .bdkB').length).toBe(0)
  })
})
