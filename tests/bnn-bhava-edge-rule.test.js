// tests/bnn-bhava-edge-rule.test.js — राउंड 64 / सुधार-3 भाग 5 (31-10-2026); 1.0.9 (12-12-2026) में फिर पक्का।
// भाव-सीमा का नियम BNN का सामान्य नियम है (`COMBO_SETTINGS.bhavaEdgeRule`):
// जिस ग्रह का भाव-प्रतिशत (0.942 वाला) ऋणात्मक हो — यानी वह भाव के अंतिम ~5.8% में हो
// (24° भाव → 1°24′, 30° → 1°45′, 34° → 1°58′) — वह BHAVA तालिका में अगले भाव में;
// प्रतिशत = 100 × (1 − |d|/(0.942 × W_पुराना)), |d| = अगली संधि तक की दूरी।
// सर के software से पक्का: Natal BHAVA (Coimbatore 31-12-1977 12:00) — शनि 0.52° पहले → भाव 6;
// गोचर BHAVA (31-10-2026 07:21) — सूर्य 1°33′ पहले (भाव 33°28′) → भाव 8 (tests/bnn-transit-combos.test.js)।
// कक्षा का "1°" (पाठ 89) इसका सरल रूप है। 1.0.8 में सीमा 1° की गई थी — वह 1.0.9 में वापस।
// SPECIAL और PLANET तालिकाओं पर यह नियम नहीं लगता — नीचे उसकी भी जाँच है।
import { beforeAll, describe, expect, it } from 'vitest'
import { initEphemeris } from '../src/astro.js'
import { computeBhavaChalit } from '../src/bnn/kp.js'
import { COMBO_SETTINGS, bhavaCombinations, planetCombinations } from '../src/bnn/combos.js'
import { specialTables } from '../src/bnn/special.js'

const dm = (d) => Math.floor(d) + ((d - Math.floor(d)) * 100) / 60
const P = (key, sign, deg, retro = false) => {
  const lon = (sign - 1) * 30 + dm(deg)
  return { key, longitude: lon, rashi: sign - 1, degInSign: lon - (sign - 1) * 30, retro, speed: retro ? -1 : 1 }
}
const S = { मेष: 1, वृषभ: 2, मिथुन: 3, कर्क: 4, सिंह: 5, कन्या: 6, तुला: 7, वृश्चिक: 8, धनु: 9, मकर: 10, कुंभ: 11, मीन: 12 }
const natal = [
  P('ketu', 12, 17.02, true), P('jupiter', 3, 6.24, true), P('mars', 4, 15.41, true),
  P('saturn', 5, 6.38, true), P('moon', 5, 19.30), P('rahu', 6, 17.02, true),
  P('mercury', 8, 27.37, true), P('sun', 9, 15.55), P('venus', 9, 10.39),
]
const cuspDeg = [['मीन', 11.29], ['मेष', 14.58], ['वृषभ', 13.57], ['मिथुन', 10.20], ['कर्क', 7.07], ['सिंह', 7.09],
  ['कन्या', 11.29], ['तुला', 14.58], ['वृश्चिक', 13.57], ['धनु', 10.20], ['मकर', 7.07], ['कुंभ', 7.09]]
const cusps = cuspDeg.map(([s, d]) => ({ longitude: (S[s] - 1) * 30 + dm(d) }))
const SH = { sun: 'SUN', moon: 'MOO', mars: 'MAR', mercury: 'MER', jupiter: 'JUP', venus: 'VEN', saturn: 'SAT', rahu: 'RAH', ketu: 'KET' }
const names = (list) => list.map((e) => (e.type === 'aspect' ? e.label : SH[e.key] + (e.natalRetro && e.key !== 'rahu' && e.key !== 'ketu' ? '#' : '')))

describe('राउंड 64 — भाव-सीमा का नियम (Natal BHAVA, सर के software से)', () => {
  it('COMBO_SETTINGS.bhavaEdgeRule चालू है', () => {
    expect(COMBO_SETTINGS.bhavaEdgeRule).toBe(true)
  })

  const rows = bhavaCombinations(natal, cusps, 'AP')
  const EXPECT = {
    1: ['KET', 'MAR#', 'MER#'],
    2: ['VEN', 'SAT#', 'SUN', 'MOO', 'SAT10'],
    3: ['RAH', 'JUP#'],
    4: [],
    5: ['KET', 'MAR#', 'MER#'],
    6: ['VEN', 'SAT#', 'SUN', 'MOO'],
    7: ['RAH', 'SAT3', 'JUP#'],
    8: ['MAR4'],
    9: ['KET', 'MAR#', 'MER#'],
    10: ['VEN', 'SAT#', 'SUN', 'MOO'],
    11: ['RAH', 'JUP#'],
    12: ['MAR8'],
  }
  for (let n = 1; n <= 12; n++) {
    it('B' + String(n).padStart(2, '0') + ' — ' + (EXPECT[n].join(' · ') || 'ख़ाली'), () => {
      expect(names(rows[n].list159)).toEqual(EXPECT[n])
    })
  }

  it('शनि# भाव 6 में, VEN के बाद — प्रतिशत 98.2 (|d| 0.52° / W5 30.03°)', () => {
    const ven = rows[6].list159.find((e) => e.key === 'venus')
    const sat = rows[6].list159.find((e) => e.key === 'saturn')
    expect(ven.percent).toBeGreaterThan(sat.percent)
    expect(Math.abs(sat.percent - 98.2)).toBeLessThan(0.4)
    expect(sat.distance).toBeCloseTo(0.52, 1)
  })

  it('SPECIAL तालिका अब भी शनि को भाव 5 में दिखाती है (नियम वहाँ नहीं — सर से मिलान बाक़ी)', () => {
    const sp = specialTables(natal, cusps, 'AP')
    expect(sp.rows.saturn.sitsAt).toBe(5)
  })

  it('PLANET तालिका भी नहीं बदली: गुरु# की पंक्ति में SAT10 अब भी (29.77° पीछे)', () => {
    const pc = planetCombinations(natal, 'AP', { cusps })
    const labels = pc.jupiter.list1579.map((e) => (e.type === 'aspect' ? e.label : SH[e.key]))
    expect(labels).toContain('SAT10')
  })
})

// ---------------------------------------------------------------------------
// 12-12-2026 (1.0.9) — सीमा = भाव का अंतिम ~5.8% (0.942 वाला प्रतिशत ऋणात्मक)। नक़ली चार्ट के
// भाव सब ठीक 30° के, इसलिए सीमा = 30 × 0.058 = 1.74°।
const evenCusps = Array.from({ length: 12 }, (_, i) => ({ longitude: i * 30 }))
const Q = (key, lon) => ({ key, longitude: lon, rashi: Math.floor(lon / 30) % 12, degInSign: lon % 30, retro: false })

describe('भाव-सीमा = भाव का अंतिम ~5.8% (1.0.9) — नक़ली 30° भाव', () => {
  it('1.0.8 वाला 1° का खाना अब नहीं', () => {
    expect(COMBO_SETTINGS.bhavaEdgeDeg).toBeUndefined()
  })

  it('(क) संधि से 0.75° पहले → अगले भाव में, उस पंक्ति में सबसे आगे', () => {
    const planets = [Q('mercury', 29.25), Q('sun', 31), Q('moon', 45)]
    const rows = bhavaCombinations(planets, evenCusps, 'AP')
    expect(names(rows[2].list159)).toEqual(['MER', 'SUN', 'MOO'])
    const mer = rows[2].list159[0]
    expect(mer.distance).toBeCloseTo(0.75, 9)
    expect(mer.percent).toBeCloseTo(100 * (1 - 0.75 / (0.942 * 30)), 6)
  })

  it('(ख) संधि से 1.5° पहले (सीमा 1.74° के भीतर) → अगले भाव में', () => {
    const planets = [Q('mercury', 28.5), Q('sun', 40)]
    const rows = bhavaCombinations(planets, evenCusps, 'AP')
    expect(names(rows[2].list159)).toEqual(['MER', 'SUN'])
    expect(names(rows[1].list159)).not.toContain('MER')
    expect(rows[2].list159[0].distance).toBeCloseTo(1.5, 9)
    expect(rows[2].list159[0].percent).toBeCloseTo(100 * (1 - 1.5 / (0.942 * 30)), 6)
  })

  it('(ग) संधि से 2.0° पहले (सीमा से बाहर) → अपने भाव में, प्रतिशत धनात्मक (~0.92)', () => {
    const planets = [Q('mercury', 28), Q('sun', 10)]
    const rows = bhavaCombinations(planets, evenCusps, 'AP')
    expect(names(rows[1].list159)).toEqual(['SUN', 'MER'])
    expect(names(rows[2].list159)).not.toContain('MER')
    const mer = rows[1].list159[1]
    expect(mer.distance).toBeCloseTo(28, 9)
    expect(mer.percent).toBeCloseTo(100 * (1 - 28 / (0.942 * 30)), 6)
    expect(mer.percent).toBeGreaterThan(0)
  })
})

// ---------------------------------------------------------------------------
// पाठ 89 की जाँच-कुंडली (course की, बदलनी नहीं): 17-11-1985 21:04 IST, इंदौर
// 22.7196 N / 75.8577 E, पुरुष। 1-5-9 तालिका AP।
describe('पाठ 89 की जाँच-कुंडली — 17-11-1985 21:04 IST, इंदौर', () => {
  let k
  beforeAll(async () => {
    const swe = await initEphemeris()
    k = computeBhavaChalit(swe, { year: 1985, month: 11, day: 17, hour: 15, minute: 34, second: 0 },
      { latitude: 22.7196, longitude: 75.8577 })
  })

  it('B01 = VEN, SUN, SAT · B02 = MAR, SAT10, RAH · B03 = MOO · B04 = JUP, MER, KET', () => {
    const rows = bhavaCombinations(k.planets, k.cusps, 'AP')
    expect(names(rows[1].list159)).toEqual(['VEN', 'SUN', 'SAT'])
    expect(names(rows[2].list159)).toEqual(['MAR', 'SAT10', 'RAH'])
    expect(names(rows[3].list159)).toEqual(['MOO'])
    expect(names(rows[4].list159)).toEqual(['JUP', 'MER', 'KET'])
  })

  it('शुक्र 5वीं संधि से 0.76° पहले → भाव 5 में, 98%', () => {
    const rows = bhavaCombinations(k.planets, k.cusps, 'AP')
    const ven = rows[1].list159.find((e) => e.key === 'venus')
    expect(ven.distance).toBeLessThan(1)
    expect(Math.round(ven.percent)).toBe(98)
  })
})
