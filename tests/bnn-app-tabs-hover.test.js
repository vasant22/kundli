// @vitest-environment jsdom
// tests/bnn-app-tabs-hover.test.js — 23-12-2026
// जन्मपत्री-tabs (6 तक, हर एक अपनी स्थिति में; देर से आया उत्तर दूसरी कुंडली में न जाए),
// PRSSS/BRSSS में नक्षत्र-टिप नहीं, और ग्रह पर mouse → हर फल-भाव तक तीर।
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

async function boot({ desktop = false } = {}) {
  const dom = new JSDOM(fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8'), { url: 'http://localhost/', runScripts: 'outside-only' })
  const w = dom.window
  w.BNN_PLACES = []; w.alert = () => {}; w.print = () => {}; w.scrollTo = () => {}
  if (desktop) w.desktop = { isDesktop: true }
  w.calls = { compute: 0 }; w.delay = { transit: 0, special: 0 }
  w.BNNEngine = {
    compute: async (r) => { w.calls.compute++; const x = makeResult(); x.who = r.ref; x.order.forEach((k) => { x.prsss[k] = ['sun', 'moon'] }); x.brsss = x.brsss.map(() => ['sun', 'moon']); return x },
    transitNow: async (r, when) => { const d = w.delay.transit; if (d) await sleep(d); return { snapshot: { planets: [], ascendant: { rashi: 0, degInSign: 0 } }, wall: when || { y: 2026, m: 11, d: 9, h: 12, mi: 0, s: 0 } } },
    specialTransit: async () => { const d = w.delay.special; if (d) await sleep(d); return [] },
  }
  w.localStorage.setItem('bnn_kundli_v1', JSON.stringify({ nextRef: 20, groups: ['जाँच'], records: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => rec(n, n === 8 ? '' : undefined)) }))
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

describe.skipIf(!hasApp)('जन्मपत्री-tabs', () => {
  it('कोई कुंडली न खुली हो तो पट्टी नहीं; खुलते ही tab; लौटने पर दोबारा गणना नहीं', async () => {
    const w = await boot()
    expect(w.$('tabStrip').hidden).toBe(true)
    await w.first(1); await w.add(2); await w.add(8)
    expect(w.names()).toEqual(['कुंडली 1', 'कुंडली 2', 'संदर्भ 8'])
    expect(w.active()).toBe(2)
    await w.go(0)
    expect(w.BNN_LAST.who).toBe(1)
    expect(w.calls.compute).toBe(3)
  })

  it('हर tab अपनी स्थिति रखता है (BP, तालिका, गोचर-समय)', async () => {
    const w = await boot()
    await w.first(1); await w.add(2)
    w.$('tabBp').click(); w.all('#rBhavaTabs .tab').find((t) => t.dataset.t === 'brsss').click()
    w.$('gocharTime').value = '05-05-2010 10:20:00'; w.$('gocharTime').dispatchEvent(new w.Event('change')); await sleep(20)
    await w.go(0)
    expect(w.$('tabAp').classList.contains('on')).toBe(true)
    expect(w.$('gocharTime').value).toBe('09-11-2026 12:00:00')
    await w.go(1)
    expect(w.$('tabBp').classList.contains('on')).toBe(true)
    expect(w.all('#rBhavaTabs .tab.on')[0].dataset.t).toBe('brsss')
    expect(w.$('gocharTime').value).toBe('05-05-2010 10:20:00')
  })

  it('देर से आया गोचर-उत्तर दूसरी कुंडली में नहीं जाता, अपनी में मिलता है', async () => {
    const w = await boot()
    await w.first(1); await w.add(2)
    w.delay.transit = 80
    w.$('gocharTime').value = '05-05-2010 10:20:00'; w.$('gocharTime').dispatchEvent(new w.Event('change'))
    await w.go(0); await sleep(150)
    expect(w.$('rGocharWhen').textContent).toBe('09-11-2026 12:00:00')
    expect(w.BNN_LAST.transitWall.y).toBe(2026)
    await w.go(1)
    expect(w.$('rGocharWhen').textContent).toBe('05-05-2010 10:20:00')
    expect(w.$('gocharTime').value).toBe('05-05-2010 10:20:00')
  })

  it('देर से आया स्पेशल ट्रांज़िट भी केवल अपनी कुंडली में', async () => {
    const w = await boot()
    await w.first(1); await w.add(2)
    w.delay.special = 80
    w.$('btnStFind').click()
    expect(w.$('rStResults').textContent).toContain('⏳')
    await w.go(0)
    expect(w.$('rStResults').textContent).not.toContain('⏳')
    await w.go(1)
    expect(w.$('rStResults').textContent).toContain('⏳')
    await sleep(120)
    expect(w.$('rStResults').textContent).not.toContain('⏳')
  })

  it('6 की सीमा: सातवीं नहीं खुलती, कोई अपने-आप बंद नहीं होती', async () => {
    const w = await boot()
    await w.first(1); for (const n of [2, 3, 4, 5, 6]) await w.add(n)
    w.$('tabAdd').click()
    expect(w.$('tabPick')).toBe(null)
    await w.first(7)
    expect(w.names().length).toBe(6)
    expect(w.names()).not.toContain('कुंडली 7')
    await w.first(3)                                    // पहले से खुली — उसी पर
    expect(w.active()).toBe(2)
    expect(w.names().length).toBe(6)
  })

  it('✕: बगल वाली आती है, आख़िरी पर form; सहेजी कुंडली नहीं मिटती', async () => {
    const w = await boot()
    await w.first(1); await w.add(2)
    w.all('.kx')[1].click()
    expect(w.names()).toEqual(['कुंडली 1']); expect(w.BNN_LAST.who).toBe(1)
    w.all('.kx')[0].click()
    expect(w.$('viewResult').hidden).toBe(true); expect(w.$('tabStrip').hidden).toBe(true); expect(w.BNN_LAST).toBe(null)
    expect(JSON.parse(w.localStorage.getItem('bnn_kundli_v1')).records.length).toBe(8)
  })

  it('कुंडली मिटाने पर उसका tab भी बंद', async () => {
    const w = await boot()
    await w.first(1); await w.add(2)
    w.$('btnFolder').click(); w.document.querySelector('[data-del="1002"]').click(); await sleep(10)
    w.all('#cnfModal button').pop().click(); await sleep(20)
    expect(w.names()).toEqual(['कुंडली 1'])
  })

  it('← वापस पर form में वही कुंडली; आधी लिखी नई कुंडली नहीं मिटती', async () => {
    const w = await boot()
    await w.first(1); await w.add(2)
    w.$('btnBack').click()
    expect(w.$('fName').value).toBe('कुंडली 2')
    expect(w.$('tabStrip').hidden).toBe(false)
    w.$('btnNew').click(); w.$('fName').value = 'आधा'
    await w.go(0); w.$('btnBack').click()
    expect(w.$('fName').value).toBe('आधा')
  })

  it('गाइड की नमूना कुंडली tab नहीं बनती', async () => {
    const w = await boot()
    await w.BNNApp.openDemo()
    expect(w.names()).toEqual([]); expect(w.$('tabStrip').hidden).toBe(true)
  })

  it('Ctrl/Cmd+अंक केवल software में', async () => {
    for (const desktop of [true, false]) {
      const w = await boot({ desktop })
      await w.first(1); await w.add(2)
      w.document.dispatchEvent(new w.KeyboardEvent('keydown', { code: 'Digit1', key: '1', ctrlKey: true, bubbles: true }))
      expect(w.active()).toBe(desktop ? 0 : 1)
    }
  })
})

describe.skipIf(!hasApp)('नक्षत्र-टिप', () => {
  it('BRSSS और PRSSS में नहीं; 3-11 में है', async () => {
    const w = await boot()
    await w.first(1)
    const tab = (box, t) => w.all(`#${box} .tab`).find((x) => x.dataset.t === t).click()
    tab('rBhavaTabs', 'brsss'); tab('rPlanetTabs', 'prsss')
    expect(w.$('rBhava').textContent).toContain('SUN')
    expect(w.$('rPlanet').textContent).toContain('SUN')
    expect(w.all('#rBhava [data-pl], #rPlanet [data-pl]').length).toBe(0)
    tab('rPlanetTabs', w.all('#rPlanetTabs .tab').find((x) => x.textContent.trim() === '3-11').dataset.t)
    expect(w.all('#rPlanet [data-pl]').length).toBeGreaterThan(0)
  })
})
