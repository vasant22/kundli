/* BNN Shakti — केवल WEBSITE (mybapuji.com/bnn-shakti/) के लिए छोटा mobile सुधार
   राउंड kl / टास्क 01 (3-12-2026)
   • चार्ट पर टैप → पूरी स्क्रीन पर बड़ा चार्ट (खींचकर देखें, ✕ से बंद)
   • जो तालिका आड़ी scroll होती है, उसके शीर्षक में “↔ खिसकाएँ” का छोटा संकेत
   यह file desktop app में कहीं शामिल नहीं होती (build/make-web.mjs ही इसे online copy में जोड़ता है)। */
(function () {
  'use strict'
  function mobile() { try { return window.matchMedia('(max-width: 820px)').matches } catch (e) { return false } }
  function isEn() { try { return !!(window.BNNApp && window.BNNApp.lang && window.BNNApp.lang() === 'en') } catch (e) { return false } }
  function T(hi, en) { return isEn() ? en : hi }

  /* ---------- 1. तालिका में “↔ खिसकाएँ” का संकेत ---------- */
  function hintFor(tbl) {
    var card = tbl.closest ? tbl.closest('.card') : null
    if (!card) return
    var ct = card.querySelector('.ct')
    if (!ct) return
    var over = tbl.scrollWidth > tbl.clientWidth + 4
    var ex = ct.querySelector('.xHint')
    if (over && !ex) {
      var s = document.createElement('span')
      s.className = 'xHint'
      s.textContent = T('↔ खिसकाएँ', '↔ Swipe')
      ct.appendChild(s)
    } else if (!over && ex) ex.remove()
  }
  function updateHints() {
    if (!mobile()) return
    var els = document.querySelectorAll('#rBhava, #rPlanet, #rDasha')
    for (var i = 0; i < els.length; i++) hintFor(els[i])
    // “कुंडली खोलें” की सूची (modal के अंदर; .card नहीं है, इसलिए अलग)
    var ol = document.getElementById('openList')
    if (ol) {
      var t = ol.querySelector('table')
      var over = t && t.scrollWidth > ol.clientWidth + 4
      var ex2 = ol.querySelector('.xHint')
      if (over && !ex2) { var s2 = document.createElement('span'); s2.className = 'xHint'; s2.textContent = T('↔ खिसकाएँ', '↔ Swipe'); ol.insertBefore(s2, ol.firstChild) }
      else if (!over && ex2) ex2.remove()
    }
  }
  var tmr = 0
  function later() { clearTimeout(tmr); tmr = setTimeout(updateHints, 60) }

  /* ---------- 2. चार्ट पर टैप → बड़ा चार्ट ---------- */
  var zoom = null
  function closeZoom() {
    if (!zoom) return
    zoom.remove(); zoom = null
    document.body.style.overflow = ''
  }
  function openZoom(svg) {
    closeZoom()
    var w = Math.max(680, Math.round(window.innerWidth * 2.4))
    var box = document.createElement('div')
    box.className = 'bnnZoom'
    box.setAttribute('role', 'dialog')
    box.setAttribute('aria-modal', 'true')
    box.innerHTML = '<div class="zbar"><span>' + T('चार्ट — बड़ा', 'Chart — enlarged') +
      '</span><button type="button" class="zx" aria-label="' + T('बंद करें', 'Close') + '">✕</button></div>' +
      '<div class="zbody"></div><div class="zhint">' + T('खींचकर देखें · दो उँगली से ज़ूम · ✕ से बंद', 'Drag to look · pinch to zoom · ✕ to close') + '</div>'
    var body = box.querySelector('.zbody')
    var inner = document.createElement('div')
    inner.className = 'zinner'
    inner.style.width = w + 'px'
    var c = svg.cloneNode(true)
    c.removeAttribute('width'); c.removeAttribute('height')
    c.style.maxWidth = 'none'
    inner.appendChild(c)
    body.appendChild(inner)
    box.querySelector('.zx').addEventListener('click', closeZoom)
    box.addEventListener('click', function (e) { if (e.target === box) closeZoom() })
    document.body.appendChild(box)
    document.body.style.overflow = 'hidden'
    zoom = box
    try { body.scrollLeft = Math.max(0, (w - window.innerWidth) / 2) } catch (e) {}
  }
  /* ---------- 2ख. आड़ी पट्टी में चुना हुआ बटन आप-से-आप दिखे (360px पर पहला बटन कटा था) ---------- */
  function revealTab(tab) {
    if (!tab || !mobile()) return
    try { tab.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }) }
    catch (e) { try { tab.scrollIntoView(false) } catch (e2) {} }
  }
  function revealActiveTabs() {
    if (!mobile()) return
    var list = document.querySelectorAll('.chartctrl .tab.on, #rBhavaTabs .tab.on, #rPlanetTabs .tab.on, #rDashaTabs .tab.on')
    for (var i = 0; i < list.length; i++) {
      var box = list[i].parentNode
      if (!box || box.scrollWidth <= box.clientWidth + 4) continue
      revealTab(list[i])
    }
  }
  document.addEventListener('click', function (e) {
    if (!mobile()) return
    var svg = e.target && e.target.closest ? e.target.closest('#rChart svg') : null
    if (svg) { e.preventDefault(); openZoom(svg); return }
    var tab = e.target && e.target.closest ? e.target.closest('.tabs .tab') : null
    if (tab) { later(); revealTab(tab) }
  }, true)
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeZoom() }, true)

  /* ---------- 3. ख़ाली सूची हो तो “कुंडली खोजें” छोटा ---------- */
  function sideState() {
    if (!mobile()) return
    var side = document.querySelector('.side')
    var list = document.getElementById('list')
    if (!side || !list) return
    var has = list.querySelector('.li')
    if (has) side.classList.remove('side-empty')
    else side.classList.add('side-empty')
  }
  function sideLater() { setTimeout(sideState, 30) }

  /* ---------- 4. भाषा/नाप बदलने पर संकेत ताज़ा ---------- */
  document.addEventListener('bnn:lang', function () { later(); sideLater() })
  window.addEventListener('resize', function () { later(); sideLater() }, { passive: true })
  document.addEventListener('DOMContentLoaded', function () { later(); sideLater(); setTimeout(updateHints, 900) })
  if (document.readyState !== 'loading') { later(); sideLater(); setTimeout(updateHints, 900) }
  var lst = document.getElementById('list')
  if (lst && window.MutationObserver) new MutationObserver(sideLater).observe(lst, { childList: true })
  /* “कुंडली खोलें” खुलते/छनते ही संकेत ताज़ा */
  var ol0 = document.getElementById('openList')
  if (ol0 && window.MutationObserver) new MutationObserver(later).observe(ol0, { childList: true })
  var om0 = document.getElementById('openModal')
  if (om0 && window.MutationObserver) new MutationObserver(later).observe(om0, { attributes: true, attributeFilter: ['hidden'] })
  var oq0 = document.getElementById('openQ')
  if (oq0) oq0.addEventListener('input', later)

  /* नतीजा खुलते ही (कुंडली देखें) — तालिकाएँ नई बनती हैं, और चुना हुआ बटन दिख जाए */
  var v = document.getElementById('viewResult')
  if (v && window.MutationObserver) {
    new MutationObserver(function () { later(); setTimeout(revealActiveTabs, 80) }).observe(v, { attributes: true, attributeFilter: ['hidden'] })
    var rr = document.getElementById('rBhava'), rp = document.getElementById('rPlanet')
    if (rr) new MutationObserver(later).observe(rr, { childList: true })
    if (rp) new MutationObserver(later).observe(rp, { childList: true })
  }
})()
