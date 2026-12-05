// @vitest-environment jsdom
// tests/bnn-app-link-make.test.js — kl-03 (03-12-2026)
// link बनाना (🔗 link), नाम हटाना, गोचर साथ, dst सदा, सूची का छोटा मेन्यू,
// “🔗 link से खोलें” खिड़की, hash की नीति (क) और desktop (copy / ब्राउज़र में खोलें)।
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP = path.resolve(__dirname, '../../../bnn-kundli-windows/app')
const hasApp = fs.existsSync(path.join(APP, 'app.js')) && fs.existsSync(path.join(APP, 'terms.js'))
const tick = (ms) => new Promise((r) => setTimeout(r, ms))

const GITA = {
  id: 7, ref: 3, name: 'गीता', group: 'परिवार', gender: 'स्त्री', mobile: '9999999999',
  date: '23-04-2000', time: '18:39:00', country: 'भारत', countryEN: 'India',
  state: 'महाराष्ट्र', stateEN: 'Maharashtra', place: 'पुणे', placeEN: 'Pune',
  lat: 18.5204, lon: 73.8567, gmt: 5.5, gmtText: '+05:30', dst: 0, tz: 'Asia/Kolkata'
}
const NY = {
  id: 8, ref: 4, name: 'John', group: 'मित्र', gender: 'पुरुष', mobile: '',
  date: '15-08-1985', time: '14:47:00', country: 'USA', countryEN: 'United States',
  state: 'New York', stateEN: 'New York', place: 'New York', placeEN: 'New York',
  lat: 40.7128, lon: -74.006, gmt: -5, gmtText: '-05:00', tz: 'America/New_York'
}

async function boot(opts = {}) {
  const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8')
  const dom = new JSDOM(html, { url: 'http://localhost/' + (opts.hash || ''), runScripts: 'outside-only' })
  const w = dom.window
  w.alert = () => {}; w.confirm = () => true; w.print = () => {}
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  const clip = { text: opts.clipboard || '' }
  Object.defineProperty(w.navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (t) => { clip.text = String(t) },
      readText: async () => clip.text
    }
  })
  if (opts.desktop) w.desktop = Object.assign({ isDesktop: true }, opts.desktop)
  w.fetch = async () => ({ ok: false, json: async () => null })
  const calls = []
  w.BNNEngine = opts.noEngine ? undefined : {
    compute: async (rec) => { calls.push(rec); throw new Error('STUB') },
    transitNow: async () => null, transitTables: async () => null, specialTransit: async () => []
  }
  w.__bnnStartCalls = 0
  w.__bnnEngineStart = () => { w.__bnnStartCalls++ }
  if (opts.terms) w.localStorage.setItem('bnn_terms_v1', JSON.stringify(opts.terms))
  if (opts.records) w.localStorage.setItem('bnn_kundli_v1', JSON.stringify({ records: opts.records, groups: ['परिवार', 'मित्र'], nextRef: 99 }))
  for (const f of ['tz.js', 'geo.js', 'places.js', 'version.js', 'help.js', 'terms.js', 'app.js']) {
    const fp = path.join(APP, f)
    if (fs.existsSync(fp)) w.eval(fs.readFileSync(fp, 'utf8'))
  }
  await tick(30)
  if (w.document.querySelectorAll('#fGroup option').length === 0) w.document.dispatchEvent(new w.Event('DOMContentLoaded', { bubbles: true }))
  await tick(80)
  return { w, calls, clip }
}
const $ = (w, id) => w.document.getElementById(id)
const param = (link, k) => {
  const q = new URLSearchParams(String(link).split('#')[1] || '')
  return q.has(k) ? q.get(k) : null
}
const bars = (w) => {
  const b = w.document.getElementById('kLinkBar')
  return b ? b.textContent.replace(/\s+/g, ' ').trim() : ''
}

describe.skipIf(!hasApp)('kl-03 — link बनाना और link से खोलना', () => {
  it('बनाना: सामान्य कुंडली का link — सब मान, नाम/निजता, g=स्त्री→F', async () => {
    const { w } = await boot({ terms: { v: 1, at: 'x' } })
    const P = w.BNNKundliLink
    expect(P.base).toBe('https://mybapuji.com/bnn-shakti/')
    const L = P.make(GITA)
    expect(L.startsWith('https://mybapuji.com/bnn-shakti/#k=1&')).toBe(true)
    expect(param(L, 'n')).toBe('गीता')
    expect(param(L, 'g')).toBe('F')
    expect(param(L, 'd')).toBe('2000-04-23')     // DD-MM-YYYY → YYYY-MM-DD
    expect(param(L, 't')).toBe('18:39:00')
    expect(param(L, 'lat')).toBe('18.5204')
    expect(param(L, 'lon')).toBe('73.8567')
    expect(param(L, 'tz')).toBe('5.5')
    expect(param(L, 'pl')).toBe('Pune')
    // निजता: मोबाइल, ग्रुप, नोट कभी नहीं
    expect(L).not.toMatch(/9999999999|mobile|group|note/)
    // नाम हटाने पर n नहीं — खुलने पर “उदाहरण कुंडली”
    const L2 = P.make(GITA, { dropName: true })
    expect(param(L2, 'n')).toBe(null)
    const r2 = P.parse(L2)
    expect(r2.ok).toBe(true)
    expect(P.recFromParams(r2.link).name).toBe('उदाहरण कुंडली')   // खुलने पर यही नाम
    w.close()
  })

  it('dst सदा link में: सहेजा मान → वही (0 भी); न हो तो tz+तारीख़ से (NY 1985 → 1)', async () => {
    const { w } = await boot({ terms: { v: 1, at: 'x' } })
    const P = w.BNNKundliLink
    expect(param(P.make(GITA), 'dst')).toBe('0')          // 0 भी लिखा जाता है
    const ln = P.make(NY)                                  // record में dst नहीं — tz से निकले
    expect(param(ln, 'dst')).toBe('1')
    expect(param(ln, 'tz')).toBe('-5')
    // record का सहेजा dst ही चले (tz से दोबारा नहीं)
    expect(param(P.make(Object.assign({}, NY, { dst: 0 })), 'dst')).toBe('0')
    expect(P.dstOf(Object.assign({}, NY, { dst: 0.5 }))).toBe(0.5)
    // गोचर साथ
    const lt = P.make(GITA, { gd: '2026-12-03', gt: '07:45' })
    expect(param(lt, 'gd')).toBe('2026-12-03')
    expect(param(lt, 'gt')).toBe('07:45')
    w.close()
  })

  it('बनाए link से वही record (round-trip) — dst=1 और हिंदी नाम सहित', async () => {
    const { w } = await boot({ terms: { v: 1, at: 'x' } })
    const P = w.BNNKundliLink
    const a = P.recFromParams(P.parse(P.make(GITA)).link)
    expect(a).toMatchObject({ name: 'गीता', date: '23-04-2000', time: '18:39:00', lat: 18.5204, lon: 73.8567, gmt: 5.5, dst: 0, place: 'Pune' })
    const b = P.recFromParams(P.parse(P.make(NY)).link)
    expect(b).toMatchObject({ name: 'John', date: '15-08-1985', time: '14:47:00', gmt: -5, dst: 1 })
    // पढ़ने वाला अनुमान नहीं लगाता: link में dst न हो → 0
    const noDst = P.parse('k=1&g=M&d=1985-08-15&t=14:47&lat=40.7128&lon=-74.006&tz=-5')
    expect(noDst.ok).toBe(true)
    expect(noDst.link.dst).toBe(0)
    w.close()
  })

  it('नतीजे की पट्टी में “🔗 link”: खिड़की, नाम हटाना, गोचर बंद, copy → clipboard', async () => {
    const { w, clip } = await boot({ terms: { v: 1, at: 'x' }, records: [GITA] })
    const btn = $_(w, 'btnRMakeLink')
    expect(btn).toBeTruthy()
    expect(btn.getAttribute('data-l')).toBe('🔗 link||🔗 link')
    // फ़ॉर्म में गीता खोलकर बटन दबाओ
    $_(w, 'list').querySelector('.li').dispatchEvent(new w.MouseEvent('click', { bubbles: true }))
    await tick(40)
    btn.click()
    await tick(30)
    const modal = $_(w, 'makeLinkModal')
    expect(modal).toBeTruthy()
    expect(modal.hidden).toBe(false)
    const ta = $_(w, 'makeLinkText')
    const P = w.BNNKundliLink
    expect(ta.value).toBe(P.make(GITA))
    expect(ta.readOnly).toBe(true)
    // गोचर मोड बंद → चेकबॉक्स बेकार (दिखता है, पर disabled)
    expect($_(w, 'mkGochar').disabled).toBe(true)
    // नाम हटाएँ
    const cb = $_(w, 'mkDropName')
    cb.checked = true; cb.dispatchEvent(new w.Event('change'))
    expect(param(ta.value, 'n')).toBe(null)
    expect(ta.value).toMatch(/#k=1&g=F/)
    // copy
    const copyBtn = [...modal.querySelectorAll('.mfoot button')].find((b) => /copy/i.test(b.textContent))
    expect(copyBtn).toBeTruthy()
    copyBtn.click()
    await tick(40)
    expect(clip.text).toBe(ta.value)
    expect(modal.querySelector('.mbody').textContent).toMatch(/✓ copy हुआ/)
    w.close()
  })

  it('सूची की पंक्ति का छोटा मेन्यू: “🔗 link बनाएँ” वही कुंडली देता है', async () => {
    const { w } = await boot({ terms: { v: 1, at: 'x' }, records: [GITA, NY] })
    const rows = w.document.querySelectorAll('#list .li')
    expect(rows.length).toBe(2)
    const li = [...rows].find((r) => /John/.test(r.textContent))
    li.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, clientX: 120, clientY: 200 }))
    await tick(20)
    const menu = $_(w, 'recMenu')
    expect(menu).toBeTruthy()
    expect(menu.textContent).toContain('link बनाएँ')
    menu.querySelector('button').click()
    await tick(20)
    expect($_(w, 'recMenu')).toBeNull()
    expect(param($_(w, 'makeLinkText').value, 'n')).toBe('John')
    expect(param($_(w, 'makeLinkText').value, 'dst')).toBe('1')
    w.close()
  })

  it('सूची पर लंबा दबाव: मेन्यू खुले और उसी दबाव का click कुंडली न खोले', async () => {
    const { w } = await boot({ terms: { v: 1, at: 'x' }, records: [GITA] })
    const li = w.document.querySelector('#list .li')
    li.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true, clientX: 60, clientY: 120 }))
    await tick(620)
    expect($_(w, 'recMenu')).toBeTruthy()
    // लंबा दबाव के बाद browser का click — कुंडली फ़ॉर्म में नहीं खुलनी चाहिए
    li.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: 60, clientY: 120 }))
    await tick(30)
    expect($_(w, 'fName').value).toBe('')
    w.close()
  })

  it('“🔗 link से खोलें”: ठीक link →engine को वही record, ग़लत link → साफ़ संदेश', async () => {
    const { w, calls } = await boot({ terms: { v: 1, at: 'x' } })
    const open = $_(w, 'btnKLinkOpen')
    expect(open).toBeTruthy()
    open.click()
    await tick(30)
    expect($_(w, 'openLinkModal2').hidden).toBe(false)
    const ta = $_(w, 'openLinkText')
    ta.value = 'https://mybapuji.com/bnn-shakti/#k=1&d=31-02-2000&g=F&t=10:00&lat=18&lon=73&tz=5.5'
    const btn = [...$_(w, 'openLinkModal2').querySelectorAll('.mfoot button')].find((b) => /खोलें/.test(b.textContent))
    btn.click()
    await tick(30)
    expect($_(w, 'openLinkModal2').hidden).toBe(false)      // खिड़की खुली, कुछ नहीं खुला
    expect($_(w, 'openLinkModal2').textContent).toMatch(/तारीख़|ग़लत|ठीक/)
    expect(calls.length).toBe(0)
    // ठीक link
    ta.value = w.BNNKundliLink.make(GITA)
    btn.click()
    await tick(60)
    expect(calls.length).toBe(1)
    expect(calls[0]).toMatchObject({ name: 'गीता', date: '23-04-2000', time: '18:39:00', gmt: 5.5, dst: 0 })
    expect($_(w, 'openLinkModal2').hidden).toBe(true)
    expect(bars(w)).toMatch(/कुंडली नहीं बन सकी/)     // engine stub — पट्टी नाकामी बताती है
    w.close()
  })

  it('clipboard में link हो तो “link से खोलें” का खाना पहले से भरा; वरना ख़ाली', async () => {
    const ln = 'https://mybapuji.com/bnn-shakti/#k=1&g=F&d=2000-04-23&t=18:39&lat=18.5204&lon=73.8567&tz=5.5'
    const a = await boot({ terms: { v: 1, at: 'x' }, clipboard: ln })
    $_(a.w, 'btnKLinkOpen').click()
    await tick(60)
    expect($_(a.w, 'openLinkText').value).toBe(ln)
    a.w.close()
    const b = await boot({ terms: { v: 1, at: 'x' }, clipboard: 'कोई और बात' })
    $_(b.w, 'btnKLinkOpen').click()
    await tick(60)
    expect($_(b.w, 'openLinkText').value).toBe('')
    b.w.close()
  })

  it('hash की नीति (क): link खुलने पर पता रहे (refresh पर फिर खुले); ग़लत link पर हटे', async () => {
    const h = '#k=1&n=%E0%A4%97%E0%A5%80%E0%A4%A4%E0%A4%BE&g=F&d=2000-04-23&t=18%3A39&lat=18.5204&lon=73.8567&tz=5.5&dst=0&pl=Pune'
    const { w } = await boot({ hash: h, terms: { v: 1, at: 'x' } })
    expect(w.location.hash).toBe(h)                 // पता रहा — refresh पर यही कुंडली फिर खुलेगी
    // उसी पते से दोबारा खुलने पर सूची में अपने-आप कुछ नहीं जुड़ता
    const before = JSON.parse(w.localStorage.getItem('bnn_kundli_v1') || '{}')
    expect((before.records || []).length).toBe(0)
    expect($_(w, 'list').querySelectorAll('.li').length).toBe(0)
    w.close()
    const bad = await boot({ hash: '#k=1&d=xx&g=F&t=10:00&lat=1&lon=1&tz=5.5', terms: { v: 1, at: 'x' } })
    expect(bad.w.location.hash).toBe('')          // ग़लत link बार-बार न खुले
    bad.w.close()
  })

  it('desktop: copy IPC और “ब्राउज़र में खोलें” — link वही website वाला', async () => {
    const copied = []; const opened = []
    const { w } = await boot({
      terms: { v: 1, at: 'x' }, records: [NY],
      desktop: {
        copyText: (t) => { copied.push(t); return true },
        readClipboard: async () => '',
        openExternal: (u) => { opened.push(u); return true }
      }
    })
    expect($_(w, 'btnRMakeLink')).toBeTruthy()      // desktop app में भी बटन
    expect($_(w, 'btnKLinkOpen')).toBeTruthy()
    w.BNNKundliLink.makeModal(NY)
    await tick(30)
    const modal = $_(w, 'makeLinkModal')
    const ta = $_(w, 'makeLinkText')
    const copyBtn = [...modal.querySelectorAll('.mfoot button')].find((b) => /copy/i.test(b.textContent))
    copyBtn.click()
    await tick(40)
    expect(copied.length).toBe(1)
    expect(copied[0]).toBe(ta.value)
    const openBtn = [...modal.querySelectorAll('.mfoot button')].find((b) => /ब्राउज़र/.test(b.textContent))
    expect(openBtn).toBeTruthy()
    openBtn.click()
    await tick(20)
    expect(opened[0]).toBe(ta.value)
    expect(opened[0].startsWith('https://mybapuji.com/bnn-shakti/#k=1&')).toBe(true)
    // भेजें (navigator.share) desktop पर नहीं
    expect([...modal.querySelectorAll('.mfoot button')].some((b) => /भेजें/.test(b.textContent))).toBe(false)
    w.close()
  })
})

function $_ (w, id) { return w.document.getElementById(id) }
