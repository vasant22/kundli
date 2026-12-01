// वक्री सदस्य सदा हरा — केवल PLANET तालिका (BNN पाठ 24, सूत्र 6; Vas22 2026-11-12). Claude, 30-11-2026.
import { beforeAll, describe, expect, it } from 'vitest'
import { initEphemeris } from '../src/astro.js'
import { wallTimeToUtc } from '../src/timeutil.js'
import { computeBhavaChalit } from '../src/bnn/kp.js'
import { planetCombinations, seatPositions } from '../src/bnn/combos.js'
import { entryColour } from '../src/bnn/special.js'

describe('entryColour', () => {
  it('पुराना व्यवहार वैसा ही (चौथा तर्क न हो)', () => {
    expect(entryColour(5, true, 'venus')).toBe('blue')
    expect(entryColour(5, false, 'saturn')).toBe('green')
    expect(entryColour(25, false, 'venus')).toBe('green')
    expect(entryColour(15, false, 'jupiter')).toBe('orange')
    expect(entryColour(15, false, null)).toBe('orange')
  })
  it('वक्री मंगल/बुध/गुरु/शुक्र 20% से कम पर भी हरा', () => {
    for (const k of ['mars', 'mercury', 'jupiter', 'venus']) expect(entryColour(0, false, k, true)).toBe('green')
  })
  it('राहु-केतु, सूर्य, चंद्र और दृष्टि-बिंदु पर नियम नहीं', () => {
    for (const k of ['rahu', 'ketu', 'sun', 'moon', null]) expect(entryColour(10, false, k, true)).toBe('orange')
  })
})

let swe
beforeAll(async () => { swe = await initEphemeris() })
const rowOf = (birth, place, key, mode = 'AP') => {
  const b = computeBhavaChalit(swe, wallTimeToUtc(birth, '+05:30').utc, place)
  const seats = seatPositions(b.planets, mode)
  const list = planetCombinations(b.planets, mode, { cusps: b.cusps })[key].list1579
  return list.map((e, i) => ({ key: e.type === 'planet' ? e.key : e.label, pct: Math.round(e.percent),
    colour: entryColour(e.percent, i === 0, e.type === 'planet' ? e.key : null, e.type === 'planet' && !!seats[e.key]?.retro) }))
}
describe('प्रमाण-कुंडली (पुरुष, 16-07-1996 19:00, नागपुर)', () => {
  const B = { year: 1996, month: 7, day: 16, hour: 19, minute: 0, second: 0 }, P = { latitude: 21.1458, longitude: 79.0882 }
  it('शुक्र की पंक्ति: JUP# हरा', () => {
    const j = rowOf(B, P, 'venus').find((e) => e.key === 'jupiter')
    expect(j).toBeTruthy(); expect(j.pct).toBeLessThan(20); expect(j.colour).toBe('green')
  })
  it('राहु की पंक्ति: JUP# हरा', () => {
    const j = rowOf(B, P, 'rahu').find((e) => e.key === 'jupiter')
    expect(j).toBeTruthy(); expect(j.colour).toBe('green')
  })
  it('गुरु की पंक्ति: VEN, KET (वक्री नहीं) नारंगी', () => {
    const r = rowOf(B, P, 'jupiter')
    for (const k of ['venus', 'ketu']) { const e = r.find((x) => x.key === k); if (e && e.pct < 20) expect(e.colour).toBe('orange') }
  })
})
