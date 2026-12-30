// BNN Shakti — पहली बार का छोटा पाठ: "software चलाना सीखें" (संस्करण 1.0.16)
// -----------------------------------------------------------------------------
// • पहली बार (शर्तों के बाद) छह छोटे पन्नों का पाठ; नया संस्करण लगने पर केवल एक छोटा कार्ड।
// • link से कुंडली खुली हो तो पाठ सामने नहीं आता, केवल छोटा कार्ड।
// • दोबारा: form के शीर्षक के पास "📖 software चलाना सीखें" बटन।
// • याद केवल इसी computer/browser में (localStorage: bnn_swagat_v1)।
(function () {
  'use strict'
  var KEY = 'bnn_swagat_v1'
  var VER = (window.BNNSemver && window.BNNSemver.appVersion) || ''
  // [तस्वीर, मार्गदर्शिका का भाग, शीर्षक, पाठ]
  var P = {
    hi: [
      ['01-form-daen', 1, '1. जन्म विवरण भरिए', 'तारीख़, समय और शहर भरिए। 15 फरवरी 1993 के लिए केवल <b>15021993</b> लिखिए, शाम 5:07 के लिए <b>1707</b>। लिंग भी चुनिए। फिर नीचे <b>कुंडली देखें →</b> दबाइए।'],
      ['00-parinaam', 0, '2. कुंडली का पर्दा', 'बाईं ओर चार्ट है, और उसके नीचे गोचर। दाईं ओर ऊपर से नीचे: भाव की तालिका, ग्रह की तालिका और दशा।'],
      ['03-mouse-shukra', 3, '3. ग्रह पर mouse ले जाइए', 'तीर उन भावों तक जाते हैं, जिनका फल वह ग्रह देता है। साथ की छोटी टिप उसके तारा-स्वामी के बारे में बताती है।'],
      ['04-159', 4, '4. तालिका के रंग', '<b style="color:#1d4ed8">नीला</b> पंक्ति का पहला, यानी मुख्य ग्रह है। <b style="color:#15803d">हरा</b> 20 या अधिक, और <b style="color:#c2410c">नारंगी</b> 20 से कम।'],
      ['08-png', 8, '5. सहेजिए, छापिए, भेजिए', '<b>💾 सहेजें</b> से कुंडली सूची में रहती है। <b>प्रिंट</b>, <b>PDF</b> और <b>ऑल चार्ट (PNG)</b> ऊपर की पट्टी में हैं, और <b>🔗 link</b> कुंडली के ऊपर।'],
      ['', -1, 'आगे यहाँ सीखिए', '']
    ],
    en: [
      ['01-form-daen', 1, '1. Fill in the birth details', 'Enter the date, time and city. For 15 February 1993 just type <b>15021993</b>; for 5:07 pm type <b>1707</b>. Choose the gender too, then press <b>View Kundli →</b> at the bottom.'],
      ['00-parinaam', 0, '2. The kundli screen', 'The chart is on the left with the transit below it. On the right, from top to bottom: the house table, the planet table and the dasha.'],
      ['03-mouse-shukra', 3, '3. Move the mouse over a planet', 'Arrows go to the houses whose results the planet gives. The small tip tells you about its star lord.'],
      ['04-159', 4, '4. Colours in the tables', '<b style="color:#1d4ed8">Blue</b> is the first, main planet of the row. <b style="color:#15803d">Green</b> is 20 or more, <b style="color:#c2410c">orange</b> is below 20.'],
      ['08-png', 8, '5. Save, print, share', '<b>💾 Save</b> keeps the kundli in the list. <b>Print</b>, <b>PDF</b> and <b>All Charts (PNG)</b> are in the top bar, and <b>🔗 link</b> is above the kundli.'],
      ['', -1, 'Learn more here', '']
    ]
  }
  var W = {
    hi: { head: 'BNN Shakti चलाना सीखें', skip: 'बाद में', back: '← पीछे', next: 'आगे →', done: 'शुरू करें', more: 'विस्तार से पढ़ें', close: 'बंद करें',
      marg: '📖 पूरी सचित्र मार्गदर्शिका', margT: 'हर बटन, चार्ट का हर अंक और हर तालिका, 60 तस्वीरों के साथ।',
      gd: '🧭 बटन गाइड', gdT: 'screen पर एक-एक बटन चमककर बताता है कि वह क्या करता है।',
      foot: 'ये दोनों ऊपर <b>❓ सहायता</b> में हमेशा मिलेंगे। यह छोटा पाठ form के ऊपर <b>📖 software चलाना सीखें</b> से फिर खुलता है।',
      newV: 'BNN Shakti ' + VER + ' में आपका स्वागत है।', card: 'हर बटन और तालिका का अर्थ तस्वीरों के साथ देखिए।', go: '📖 चलाना सीखें' },
    en: { head: 'Learn to use BNN Shakti', skip: 'Later', back: '← Back', next: 'Next →', done: 'Start', more: 'Read in detail', close: 'Close',
      marg: '📖 Full illustrated guide (Hindi)', margT: 'Every button, every number in the chart and every table, with 60 pictures.',
      gd: '🧭 Button guide', gdT: 'Each button lights up on the screen and tells you what it does.',
      foot: 'Both are always under <b>❓ Help</b> at the top. This short lesson opens again from <b>📖 Learn the software</b> above the form.',
      newV: 'Welcome to BNN Shakti ' + VER + '.', card: 'See what every button and table means, with pictures.', go: '📖 Learn to use it' }
  }
  function lang() { try { return localStorage.getItem('bnn_lang_v1') === 'en' ? 'en' : 'hi' } catch (e) { return 'hi' } }
  function mem() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch (e) { return null } }
  function remember(x) {
    var m = mem() || {}
    for (var k in x) m[k] = x[k]
    try { localStorage.setItem(KEY, JSON.stringify(m)) } catch (e) {}
  }
  function img(n) { return 'guide-img/' + n + '.webp?v=' + VER }

  var wrap = null, at = 0, before = null
  function isOpen() { return !!(wrap && !wrap.hidden) }
  function render() {
    var L = W[lang()], S = P[lang()], s = S[at], last = at === S.length - 1
    var h = '<div class="swBox"><div class="swHead"><b id="swTitle">' + L.head + '</b><button type="button" class="helpX" id="swX" aria-label="' + L.close + '">✕</button></div><div class="swBody">'
    if (s[0]) h += '<div class="swPic"><img src="' + img(s[0]) + '" alt=""></div>'
    h += '<h3>' + s[2] + '</h3>'
    if (last) h += '<button type="button" class="swBig" id="swMarg"><b>' + L.marg + '</b><span>' + L.margT + '</span></button>' +
      '<button type="button" class="swBig" id="swGuide"><b>' + L.gd + '</b><span>' + L.gdT + '</span></button><p class="swFoot">' + L.foot + '</p>'
    else h += '<p>' + s[3] + ' <button type="button" class="swLink" id="swMore">' + L.more + '</button></p>'
    h += '</div><div class="swNav"><button type="button" class="btn" id="swBack">' + (at ? L.back : L.skip) + '</button><span class="swDots" aria-hidden="true">'
    for (var i = 0; i < S.length; i++) h += '<i' + (i === at ? ' class="on"' : '') + '></i>'
    h += '</span><button type="button" class="btn amber" id="swNext">' + (last ? L.done : L.next) + '</button></div></div>'
    wrap.innerHTML = h
    var on = function (id, f) { var e = document.getElementById(id); if (e) e.addEventListener('click', f) }
    on('swX', close); on('swBack', function () { if (at) go(at - 1); else close() })
    on('swNext', function () { if (last) close(); else go(at + 1) })
    on('swMore', function () { openMarg(s[1]) }); on('swMarg', function () { openMarg(0) })
    on('swGuide', function () { close(); if (window.BNNGuide) window.BNNGuide.start('form') })
    if (S[at + 1] && S[at + 1][0]) { var n = new Image(); n.src = img(S[at + 1][0]) }      // अगली तस्वीर तैयार रहे
    try { document.getElementById('swNext').focus() } catch (e) {}
  }
  function go(n) { at = n; render() }
  function open() {
    closeCard()
    before = document.activeElement
    if (!wrap) {
      wrap = document.createElement('div')
      wrap.id = 'swagat'; wrap.className = 'swWrap'
      wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'swTitle')
      document.body.appendChild(wrap)
      document.addEventListener('bnn:lang', function () { if (isOpen()) render() })
      document.addEventListener('keydown', function (ev) {
        if (!isOpen()) return
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); return }
        if (ev.key === 'ArrowRight' && at < P.hi.length - 1) { ev.preventDefault(); go(at + 1); return }
        if (ev.key === 'ArrowLeft' && at) { ev.preventDefault(); go(at - 1); return }
        if (ev.key === 'Tab') {
          var f = wrap.querySelectorAll('button'), a = document.activeElement
          if (!wrap.contains(a)) { ev.preventDefault(); f[0].focus() }
          else if (ev.shiftKey && a === f[0]) { ev.preventDefault(); f[f.length - 1].focus() }
          else if (!ev.shiftKey && a === f[f.length - 1]) { ev.preventDefault(); f[0].focus() }
        }
      }, true)
    }
    at = 0; wrap.hidden = false; render()
    remember({ v: VER })
  }
  function close() {
    if (!wrap) return
    wrap.hidden = true
    try { if (before && before.focus) before.focus() } catch (e) {}
  }
  function openMarg(part) {
    close(); closeCard()
    var hb = document.getElementById('btnHelp'); if (hb) hb.classList.remove('swDot')
    remember({ help: 1 })
    if (window.BNNHelp && window.BNNHelp.openGuide) window.BNNHelp.openGuide(part)
  }

  // नया संस्करण / link से खुली कुंडली: काम न रोकने वाला छोटा कार्ड
  function closeCard() { var c = document.getElementById('swCard'); if (c) c.remove() }
  function card(isNew) {
    var L = W[lang()], c = document.createElement('div')
    c.id = 'swCard'; c.className = 'swCard'; c.setAttribute('role', 'status')
    c.innerHTML = '<button type="button" class="helpX" id="swCardX" aria-label="' + L.close + '">✕</button><b>' + (isNew ? L.newV : L.head) + '</b><span>' + L.card + '</span><button type="button" class="btn amber small" id="swCardGo">' + L.go + '</button>'
    document.body.appendChild(c)
    document.getElementById('swCardX').addEventListener('click', closeCard)
    document.getElementById('swCardGo').addEventListener('click', open)
  }

  // ❓ सहायता पर बिंदी, जब तक वह एक बार न खुले
  function dot() {
    var b = document.getElementById('btnHelp'), m = mem()
    if (!b || (m && m.help)) return
    b.classList.add('swDot')
    b.addEventListener('click', function () { b.classList.remove('swDot'); remember({ help: 1 }) }, { once: true })
  }
  function first() {
    var m = mem(), link = /^#k=/.test(location.hash || '')
    if (m && m.v === VER) return
    if (!(m && m.v) && !link) { open(); return }
    card(!!(m && m.v))
    if (m && m.v) remember({ v: VER })         // link वाले को अगली बार पूरा पाठ मिले, इसलिए उसे दर्ज नहीं करते
  }
  function init() {
    var b = document.getElementById('btnSeekho')
    if (b) b.addEventListener('click', open)
    if (/^#demo/.test(location.hash || '')) return
    dot()
    var T = window.BNNTerms
    if (T && !T.accepted()) document.addEventListener('bnn:terms-accepted', function () { setTimeout(first, 300) }, { once: true })
    else setTimeout(first, 700)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
  window.BNNSwagat = { open: open, close: close, isOpen: isOpen }
})()
