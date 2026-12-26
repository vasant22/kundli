// BNN Shakti — उपयोग की शर्तें: पहली बार खुलने पर स्वीकृति (संस्करण 1.0.6, Claude, 18-11-2026)
// -----------------------------------------------------------------------------
// • पहली बार (और शर्तों का संस्करण बदलने पर एक बार) खिड़की आती है; “ठीक है, शुरू करें” दबाने पर आगे।
// • स्वीकृति इसी computer/browser में दर्ज (localStorage: शर्तों का संस्करण + तारीख़) — कहीं भेजी नहीं जाती।
// • पूरी शर्तें: https://mybapuji.com/bnn-shakti-terms/ (desktop में बाहरी browser में खुलती हैं)।
// • शर्तें बदलें तो यहाँ TERMS_VERSION बढ़ाइए और page पर भी वही संस्करण लिखिए।
(function () {
  'use strict'

  var TERMS_VERSION = 2
  var KEY = 'bnn_terms_v1'
  var URL_ = 'https://mybapuji.com/bnn-shakti-terms/'

  var TXT = {
    "hi": {
      "title": "🙏 शुरू करने से पहले कुछ बातें",
      "agree": "आगे बढ़ने का अर्थ है कि आप इन <a href=\"https://mybapuji.com/bnn-shakti-terms/\" id=\"tmFull\">उपयोग की शर्तों</a> से सहमत हैं।",
      "go": "ठीक है, शुरू करें",
      "lang": "English",
      "intro": "BNN Shakti में आपका स्वागत है। इन पाँच बातों का ध्यान रखिए:",
      "pts": [
        "BNN Shakti <b>निःशुल्क</b> है और इसमें login की ज़रूरत नहीं है।",
        "कुंडली, दशा, गोचर और फल <b>अध्ययन और मार्गदर्शन</b> के लिए हैं। बड़े फ़ैसलों में अपने विवेक और जानकारों की सलाह भी लीजिए, और ज़रूरी परिणाम एक बार स्वयं जाँच लीजिए।",
        "ज्योतिषीय उपाय इलाज की जगह नहीं लेते, इसलिए चल रही दवा या इलाज न रोकें।",
        "आपकी कुंडलियाँ <b>आपके ही computer</b> में रहती हैं, हमारे पास नहीं आतीं। समय-समय पर बैकअप लेते रहिए।",
        "इसे दूसरों को ज़रूर बताइए। बस इतना निवेदन है कि इसे बेचें नहीं और नाम बदलकर न बाँटें।"
      ],
      "done": "धन्यवाद, शुभ आरंभ।"
    },
    "en": {
      "title": "🙏 A few things before you start",
      "agree": "By continuing you agree to the <a href=\"https://mybapuji.com/bnn-shakti-terms/\" id=\"tmFull\">terms of use</a>.",
      "go": "OK, let’s start",
      "lang": "हिंदी",
      "intro": "Welcome to BNN Shakti. Please keep these five things in mind:",
      "pts": [
        "BNN Shakti is <b>free</b> and needs no login.",
        "Charts, dashas, transits and readings are for <b>study and guidance</b>. For big decisions, please also use your own judgement and qualified advice, and check important results yourself.",
        "Astrological remedies do not replace treatment, so please do not stop any medicine or treatment.",
        "Your kundlis stay <b>on your own computer</b>; they do not come to us. Please take a backup from time to time.",
        "Do share it with others. We only request that you do not sell it or pass it on under another name."
      ],
      "done": "Thank you, and welcome."
    }
  }

  function lang() {
    try { if (window.BNNApp && window.BNNApp.lang) return window.BNNApp.lang() } catch (e) {}
    try { return localStorage.getItem('bnn_lang_v1') === 'en' ? 'en' : 'hi' } catch (e) { return 'hi' }
  }
  function T() { return TXT[lang()] || TXT.hi }
  function stored() {
    try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); return (j && typeof j === 'object') ? j : null } catch (e) { return null }
  }
  function accepted() { var s = stored(); return !!(s && Number(s.v) >= TERMS_VERSION) }

  var wrap = null

  function openFull(ev) {
    if (ev) ev.preventDefault()
    if (window.desktop && window.desktop.openExternal) window.desktop.openExternal(URL_)
    else window.open(URL_, '_blank', 'noopener')
  }

  function render() {
    if (!wrap) return
    var t = T(), h = ''
    h += '<div class="tmBox" style="max-width:600px" role="document"><div class="tmHead"><b id="tmTitle">' + t.title + '</b><span class="sp"></span>' +
      '<button type="button" class="btn small" id="tmLang">' + t.lang + '</button></div>'
    h += '<div class="tmBody"><p>' + t.intro + '</p><ol>'
    for (var i = 0; i < t.pts.length; i++) h += '<li>' + t.pts[i] + '</li>'
    h += '</ol></div>'
    h += '<div class="tmFoot"><p class="tmFull" style="margin:0">' + t.agree + '</p>' +
      '<div class="tmBtns"><button type="button" class="btn amber" id="tmGo">' + t.go + '</button></div></div></div>'
    wrap.innerHTML = h
    document.getElementById('tmGo').addEventListener('click', accept)
    document.getElementById('tmFull').addEventListener('click', openFull)
    document.getElementById('tmLang').addEventListener('click', function () {
      var b = document.getElementById('btnLang')
      if (b) b.click()                    // ऐप की भाषा बदलो → 'bnn:lang' से यह खिड़की भी बदलती है
      else { try { localStorage.setItem('bnn_lang_v1', lang() === 'en' ? 'hi' : 'en') } catch (e) {} render() }
    })
  }

  function show() {
    if (!wrap) {
      wrap = document.createElement('div')
      wrap.id = 'termsModal'
      wrap.className = 'tmWrap'
      wrap.setAttribute('role', 'dialog')
      wrap.setAttribute('aria-modal', 'true')
      wrap.setAttribute('aria-labelledby', 'tmTitle')
      document.body.appendChild(wrap)
      document.addEventListener('bnn:lang', function () { if (wrap && !wrap.hidden) render() })
      // खिड़की खुली हो तो पीछे के ऐप में कुंजियाँ न जाएँ (Tab खिड़की के भीतर)
      document.addEventListener('keydown', function (ev) {
        if (!wrap || wrap.hidden) return
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); return }
        if (ev.key === 'Tab') {
          var f = wrap.querySelectorAll('button:not([disabled]), input, a[href]')
          if (!f.length) return
          var first = f[0], last = f[f.length - 1]
          if (!wrap.contains(document.activeElement)) { ev.preventDefault(); first.focus(); return }
          if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus() }
          else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus() }
        }
      }, true)
    }
    render()
    wrap.hidden = false
    document.body.classList.add('termsOpen')
    try { document.getElementById('tmGo').focus() } catch (e) {}
  }

  function accept() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: TERMS_VERSION, at: new Date().toISOString() })) } catch (e) {}
    try { document.dispatchEvent(new Event('bnn:terms-accepted')); } catch (e) {}   // kl-02: link वाली कुंडली अब खुले
    if (wrap) wrap.hidden = true
    document.body.classList.remove('termsOpen')
    try { var t = document.getElementById('toast'); if (t) { t.textContent = T().done; t.hidden = false; setTimeout(function () { t.hidden = true }, 2500) } } catch (e) {}
  }

  function init() {
    if (/^#demo/.test(location.hash || '')) return       // AutoClaw/जाँच के demo पते — खिड़की नहीं
    if (!accepted()) show()
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()

  window.BNNTerms = {
    version: TERMS_VERSION,
    url: URL_,
    accepted: accepted,
    record: stored,
    show: show,
    isOpen: function () { return !!(wrap && !wrap.hidden) }
  }
})()
