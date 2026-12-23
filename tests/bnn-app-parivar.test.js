// @vitest-environment jsdom
// tests/bnn-app-parivar.test.js — 23-12-2026
// परिवार समूह: एक नाम से सब सदस्यों की कुंडलियाँ साथ; नाम link/प्रिंट में कभी नहीं।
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


const FAM = 'नमूना परिवार'
const recs = (fams) => JSON.stringify({ nextRef: 20, groups: ['जाँच'], records: fams.map((f, i) => ({ ...rec(i + 1), ...(f ? { family: f } : {}) })) })
const stored = (w) => JSON.parse(w.localStorage.getItem('bnn_kundli_v1')).records
const famBtn = (w, n) => w.all('#openFam .famRow').find((b) => b.textContent.includes(n))

describe.skipIf(!hasApp)('परिवार समूह', () => {
  it('कोई परिवार न हो तो तरीका दिखता है', async () => {
    const w = await boot(); w.$('btnFolder').click()
    expect(w.$('openFam').textContent).toContain('परिवार का नाम')
    expect(w.all('.famRow').length).toBe(0)
  })
  it('form: नया परिवार बनाकर सहेजना, फिर खोलने पर वही; ख़ाली हो तो खाना नहीं', async () => {
    const w = await boot(); w.$('btnFolder').click(); w.all('#openList tr[data-id]')[0].click()
    const id = 1000 + Number(w.$('fRef').value)
    w.$('btnAddFamily').click(); w.$('familyName').value = '  नमूना   परिवार '; w.$('familySave').click()
    expect(w.$('fFamily').value).toBe(FAM)
    w.$('btnSave').click(); await sleep(20)
    expect(stored(w).find((r) => r.id === id).family).toBe(FAM)
    expect(w.$('owModal')).toBe(null)                                     // परिवार बदलना पहचान बदलना नहीं
    w.$('fFamily').value = ''; w.$('btnSave').click(); await sleep(20)
    expect('family' in stored(w).find((r) => r.id === id)).toBe(false)
  })
  it('परिवार का नाम दबाने पर सब सदस्य खुलते हैं, पहला सामने; दोबारा दबाने पर दोहरी tab नहीं', async () => {
    const w = await boot({ saved: recs([FAM, 'नमूना  परिवार ', FAM, '', '', '', '', '']) })
    w.$('btnFolder').click(); expect(w.all('#openFam .famRow').length).toBe(1)
    expect(famBtn(w, FAM).textContent).toContain('3 सदस्य')
    famBtn(w, FAM).click(); await sleep(120)
    expect(w.names()).toEqual(['कुंडली 1', 'कुंडली 2', 'कुंडली 3']); expect(w.active()).toBe(0)
    w.$('tabAdd').click(); w.all('.tpBox .famRow')[0].click(); await sleep(60)
    expect(w.names().length).toBe(3); expect(w.calls.compute).toBe(3)
  })
  it('एक सदस्य की गणना न हो तो बाकी खुलते हैं और नाम बताया जाता है', async () => {
    const w = await boot({ saved: recs([FAM, FAM, FAM]) })
    const c = w.BNNEngine.compute; w.console.error = () => {}
    w.BNNEngine.compute = async (r) => { if (r.ref === 2) throw new Error('x'); return c(r) }
    w.$('btnFolder').click(); famBtn(w, FAM).click(); await sleep(150)
    expect(w.names()).toEqual(['कुंडली 1', 'कुंडली 3'])
    expect(w.document.body.textContent).toContain('ये नहीं खुलीं: कुंडली 2')
  })
  it('6 से ज़्यादा हों तो चुनने की पेटी; जितनी जगह उतने ही', async () => {
    const w = await boot({ saved: recs(Array(8).fill(FAM)) })
    await w.first(8)
    w.$('btnFolder').click(); famBtn(w, FAM).click(); await sleep(30)
    const box = () => w.all('#famPick input'); expect(box().length).toBe(8)
    expect(box().filter((b) => b.disabled && b.checked).length).toBe(1)
    box().filter((b) => !b.disabled).slice(0, 5).forEach((b) => { b.checked = true; b.dispatchEvent(new w.Event('change')) })
    expect(box().filter((b) => !b.checked && !b.disabled).length).toBe(0)
    w.document.querySelector('#famPick .famYes').click(); await sleep(150)
    expect(w.names().length).toBe(6); expect(w.active()).toBe(1)
  })
  it('👪 परिवार save करें: दो tabs पर दिखता है और form सहेजने पर नाम नहीं मिटता', async () => {
    const w = await boot(); await w.first(1); expect(w.$('tabFam')).toBe(null)
    await w.add(2); w.$('tabFam').click()
    w.$('famSaveName').value = FAM; w.document.querySelector('#famSave .famYes').click(); await sleep(20)
    expect(stored(w).filter((r) => r.family === FAM).map((r) => r.ref)).toEqual([1, 2])
    expect(w.$('famSave')).toBe(null)
    w.$('btnSave').click(); await sleep(20)
    expect(stored(w).filter((r) => r.family === FAM).length).toBe(2)
    expect(w.calls.compute).toBe(2)
  })
  it('दूसरे परिवार वाला सदस्य अपने-आप नहीं बदलता', async () => {
    const w = await boot({ saved: recs(['दूसरा परिवार', '']) }); await w.first(1); await w.add(2)
    w.$('tabFam').click(); expect(w.all('#famSave input[type=checkbox]').map((b) => b.checked)).toEqual([false, true])
    w.$('famSaveName').value = FAM; w.document.querySelector('#famSave .famYes').click()
    expect(stored(w).map((r) => r.family)).toEqual(['दूसरा परिवार', FAM])
  })
  it('परिवार के नाम से खोज; सूची में पूरा परिवार खोलने का बटन', async () => {
    const w = await boot({ saved: recs([FAM, FAM, '']) }); w.$('btnFolder').click()
    const q = w.$('openQ'); q.value = 'नमूना'; q.dispatchEvent(new w.Event('input'))
    expect(w.all('#openList tr[data-id]').length).toBe(2)
    w.all('[data-all]').find((b) => b.dataset.all === '1002').click(); await sleep(100)
    expect(w.names().length).toBe(2); expect(w.active()).toBe(1)
  })
  it('परिवार का नाम प्रिंट और link में नहीं जाता; नाम में HTML हो तो भी सुरक्षित', async () => {
    const bad = '<img src=x onerror=1>'
    const w = await boot({ saved: recs([bad, bad]) }); w.$('btnFolder').click()
    expect(w.all('#openFam img, #openList img').length).toBe(0)
    famBtn(w, bad).click(); await sleep(100); w.$('btnPrint').click(); await sleep(20)
    expect(w.$('printSheet').textContent.length).toBeGreaterThan(100)
    expect(w.$('printSheet').innerHTML).not.toContain('onerror')
    const src = fs.readFileSync(path.join(APP_DIR, 'app.js'), 'utf8')
    for (const fn of ['recFromLink', 'identityChanged']) expect(src.slice(src.indexOf('function ' + fn), src.indexOf('function ' + fn) + 900)).not.toContain('family')
  })
})
