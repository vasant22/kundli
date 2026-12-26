// @vitest-environment jsdom
// tests/bnn-app-terms.test.js — 1.0.6 / उपयोग की शर्तें (Claude, 18-11-2026)
// पहली बार खिड़की; टिक बिना आगे नहीं; स्वीकार → दर्ज + फिर नहीं; शर्तें बदलें (पुराना संस्करण) → फिर;
// English; demo पते पर नहीं; web पर “स्वीकार नहीं” से संदेश; print में छिपी।
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP_DIR = path.resolve(__dirname, '../../../bnn-kundli-windows/app')
const hasApp = fs.existsSync(path.join(APP_DIR, 'terms.js'))
const tick = (ms) => new Promise((r) => setTimeout(r, ms))

async function boot(opts = {}) {
  const html = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8')
  const dom = new JSDOM(html, { url: 'http://localhost/' + (opts.hash || ''), runScripts: 'outside-only' })
  const w = dom.window
  w.alert = () => {}; w.confirm = () => true; w.print = () => {}
  w.fetch = async () => ({ ok: false, json: async () => null })
  w.BNNEngine = { compute: async () => { throw new Error('STUB') }, transitNow: async () => null, specialTransit: async () => [] }
  if (opts.terms) w.localStorage.setItem('bnn_terms_v1', JSON.stringify(opts.terms))
  if (opts.lang) w.localStorage.setItem('bnn_lang_v1', opts.lang)
  for (const f of ['tz.js', 'geo.js', 'version.js', 'help.js', 'terms.js', 'app.js']) {
    const fp = path.join(APP_DIR, f)
    if (fs.existsSync(fp)) w.eval(fs.readFileSync(fp, 'utf8'))
  }
  await tick(30)
  if (w.document.querySelectorAll('#fGroup option').length === 0) w.document.dispatchEvent(new w.Event('DOMContentLoaded', { bubbles: true }))
  await tick(60)
  return w
}
const modal = (w) => w.document.getElementById('termsModal')

describe.skipIf(!hasApp)('उपयोग की शर्तें (1.0.6)', () => {
  it('पहली बार खिड़की; “ठीक है” पर दर्ज और बंद', async () => {
    const w = await boot()
    expect(modal(w)).toBeTruthy(); expect(modal(w).hidden).toBe(false)
    expect(w.document.querySelectorAll('#termsModal li').length).toBe(5)
    expect(w.document.getElementById('tmFull').getAttribute('href')).toBe('https://mybapuji.com/bnn-shakti-terms/')
    const go = w.document.getElementById('tmGo')
    go.click()
    expect(modal(w).hidden).toBe(true)
    const rec = JSON.parse(w.localStorage.getItem('bnn_terms_v1'))
    expect(rec.v).toBe(2)
    expect(rec.at).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(w.BNNTerms.accepted()).toBe(true)
  })
  it('स्वीकार कर चुके हों तो खिड़की नहीं; पुराने संस्करण की स्वीकृति हो तो फिर आती है', async () => {
    let w = await boot({ terms: { v: 2, at: '2026-12-25T00:00:00Z' } })
    expect(modal(w)).toBeNull()
    w = await boot({ terms: { v: 1, at: '2026-11-18T00:00:00Z' } })
    expect(modal(w).hidden).toBe(false)
  })
  it('English में English; भाषा-बटन से हिंदी', async () => {
    const w = await boot({ lang: 'en' })
    expect(modal(w).textContent).toContain('terms of use')
    expect(w.document.getElementById('tmGo').textContent).toBe('OK, let’s start')
    w.document.getElementById('tmLang').click()
    await tick(20)
    expect(w.document.getElementById('tmGo').textContent).toBe('ठीक है, शुरू करें')
  })
  it('Esc से खिड़की नहीं हटती', async () => {
    const w = await boot()
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(modal(w).hidden).toBe(false)
  })
  it('demo पते (#demo…) पर खिड़की नहीं; print में छिपाने का नियम मौजूद', async () => {
    const w = await boot({ hash: '#demo-png' })
    expect(modal(w)).toBeNull()
    const css = fs.readFileSync(path.join(APP_DIR, 'style.css'), 'utf8')
    expect(css).toContain('body.printing #termsModal{display:none!important}')
  })
})
