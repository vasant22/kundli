'use strict';
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var LS_KEY = 'bnn_kundli_v1';
  var state = { nextRef: 1, groups: ['परिवार', 'मित्र'], records: [] };
  var currentId = null, filterField = 'ref', grpSel = null;
  var LANG_KEY = 'bnn_lang_v1';
  var LANG = 'hi';
  function L(hi, en) { return LANG === 'en' ? en : hi; }
  // तारीख़/समय के खानों की सदा दिखने वाली सहायता-पंक्ति (राउंड 65 / टास्क 09-ख)
  function maskHelp(mode) {
    if (mode === 'date') return L('दिन-महीना-वर्ष · जैसे 18-06-1995', 'Day-Month-Year · e.g. 18-06-1995');
    if (mode === 'time') return L('24 घंटे का समय, घंटा:मिनट (सेकंड वैकल्पिक) · जैसे 14:47 या 14:47:32', '24-hour time, HH:MM (seconds optional) · e.g. 14:47 or 14:47:32');
    return L('दिन-महीना-वर्ष घंटा:मिनट:सेकंड · जैसे 18-06-1995 14:47:32', 'DD-MM-YYYY HH:MM:SS · e.g. 18-06-1995 14:47:32');
  }
  function T(s) { var p = String(s).split('||'); return LANG === 'en' ? (p[1] || p[0]) : p[0]; }


  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._h); toast._h = setTimeout(function () { t.hidden = true; }, 3400);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // ---------- "नया संस्करण उपलब्ध है" की पतली पट्टी (राउंड 65 / टास्क 03) ----------
  // केवल desktop में: window.desktop.checkUpdate() से version.json आता है। web version में
  // window.desktop ही नहीं होता, इसलिए यह पट्टी कभी नहीं दिखती (वहाँ हमेशा नया ही चलता है)।
  // कोई गड़बड़ (internet नहीं, file नहीं, JSON गलत) → चुपचाप कुछ नहीं।
  var UPD_SKIP_KEY = 'bnn_upd_skip_v1';
  // 1.0.5 (Claude, 17-11-2026): अपने-आप update। main.js बताता है कि यह कौन-सी file है —
  //   'auto' (Windows Setup) · 'portable' (Windows Portable) · 'mac' · 'none' (पुराना/जाँच वाला)
  var UPD_MODE = 'none', UPD_U = null, UPD_AUTO = 'idle', UPD_HIDE_DL = false;
  var DL_PAGE = 'https://mybapuji.com/free-bhrigu-nandi-nadi-jyotish-software-download/';
  function updBar() {
    var bar = document.getElementById('updBar');
    if (!bar) { bar = document.createElement('div'); bar.id = 'updBar'; bar.className = 'updbar'; document.body.insertBefore(bar, document.body.firstChild); }
    return bar;
  }
  function updClose() { var bar = document.getElementById('updBar'); if (bar && bar.parentNode) bar.parentNode.removeChild(bar); }
  // text (HTML) + बटन [{id, label, fn}] + ✕ (onX)
  function updShow(html, btns, onX) {
    var bar = updBar(), h = '<span class="updTxt">' + html + '</span><span class="sp"></span>';
    (btns || []).forEach(function (b) { h += '<button type="button" class="updGo" id="' + b.id + '">' + esc(b.label) + '</button>'; });
    if (onX) h += '<button type="button" class="updX" id="updX" title="' + L('बंद करें', 'Close') + '" aria-label="' + L('बंद करें', 'Close') + '">✕</button>';
    bar.innerHTML = h;
    (btns || []).forEach(function (b) { var e = $(b.id); if (e) e.addEventListener('click', b.fn); });
    if (onX) $('updX').addEventListener('click', function () { onX(); updClose(); });
  }
  function openDlPage(u) {
    var url = (u && u.url) || DL_PAGE;
    if (window.desktop && window.desktop.openExternal) window.desktop.openExternal(url);
    else window.open(url, '_blank', 'noopener');
  }
  function verTxt(v) { return '<b>' + esc(v || '') + '</b>'; }
  function showUpdateBar(u) {
    if (!u || !u.version) return;
    var cmp = (window.BNNSemver && window.BNNSemver.compare) ? window.BNNSemver.compare(u.version, u.current) : 0;
    if (cmp <= 0) return;                        // नया नहीं है — कुछ न दिखाओ
    try { if (localStorage.getItem(UPD_SKIP_KEY) === u.version) return; } catch (e) {}
    if (document.getElementById('updBar')) return;
    UPD_U = u;
    var sha = (u.sha512 && (UPD_MODE === 'portable' || UPD_MODE === 'mac')) ? u.sha512[UPD_MODE] : '';
    var inApp = !!(sha && window.desktop && window.desktop.updDownload);
    updShow(L('BNN Shakti का नया संस्करण ', 'A newer version of BNN Shakti is available: ') + verTxt(u.version) + ' ' + L('उपलब्ध है', 'is available') +
      ' — ' + L('update करें', 'please update'),
      [{ id: 'updGo', label: inApp ? L('अभी डाउनलोड करें', 'Download now') : L('डाउनलोड करें', 'Download'),
         fn: function () { if (inApp) startDownload(u, sha); else openDlPage(u); } }],
      function () { try { localStorage.setItem(UPD_SKIP_KEY, u.version); } catch (e) {} });
  }
  function startDownload(u, sha) {
    updShow(L('नया संस्करण ', 'Downloading version ') + verTxt(u.version) + L(' उतर रहा है… ', '… ') + '<span class="updPct" id="updPct">0%</span>', [], null);
    window.desktop.updDownload(u.version, sha).then(function (r) {
      if (!r || !r.ok) updFail(u);
    }).catch(function () { updFail(u); });
  }
  function updFail(u) {
    updShow(L('नया संस्करण ऐप के भीतर से उतर नहीं सका (internet जाँचें)।', 'The new version could not be downloaded inside the app (check the internet).'),
      [{ id: 'updPage', label: L('website से डाउनलोड करें', 'Download from website'), fn: function () { openDlPage(u || UPD_U); } }], function () {});
  }
  // 1.0.16: update से पहले कुंडलियों का बैकअप; न बन पाए तो भी update न रुके
  var UPD_BK = '';
  function updBackup(ver) {
    UPD_BK = ver || UPD_BK;
    try {
      if (UPD_BK && window.desktop && window.desktop.updBackup) return Promise.resolve(window.desktop.updBackup(UPD_BK, backupJson())).catch(function () { return false; });
    } catch (e) {}
    return Promise.resolve(false);
  }
  window.addEventListener('pagehide', function () { if (UPD_BK) updBackup(); });   // बाद में जोड़ी कुंडलियाँ भी आ जाएँ
  // Mac / Portable: नई file पीछे-पीछे उतरे, फिर एक बटन; न उतर पाए तो “अभी डाउनलोड करें” वाला रास्ता
  function fetchThenOffer(u) {
    var sha = (u.sha512 && (UPD_MODE === 'portable' || UPD_MODE === 'mac')) ? u.sha512[UPD_MODE] : '';
    var cmp = (window.BNNSemver && window.BNNSemver.compare) ? window.BNNSemver.compare(u.version, u.current) : 0;
    if (cmp <= 0) return;
    if (!sha || !window.desktop.updFetch) { showUpdateBar(u); return; }
    window.desktop.updFetch(u.version, sha).then(function (r) {
      if (!r || !r.ok) { showUpdateBar(u); return; }
      updBackup(u.version);
      updShow(L('नया संस्करण ', 'New version ') + verTxt(u.version) + L(' उतर चुका है।', ' has been downloaded.'),
        [{ id: 'updNow', label: L('अभी update करें', 'Update now'), fn: function () {
          updBackup(u.version).then(function () { return window.desktop.updOpen(); }).then(function (ok) { if (!ok) updFail(u); }).catch(function () { updFail(u); });
        } }], function () {});                    // ✕: अभी के लिए हटे, अगली बार फिर दिखे
    }).catch(function () { showUpdateBar(u); });
  }
  function onUpdStatus(st) {
    if (!st || !st.state) return;
    if (st.state === 'downloading') {
      var pc = $('updPct');
      if (pc) { pc.textContent = (st.percent || 0) + '%'; return; }
      if (UPD_MODE === 'auto') {
        UPD_AUTO = 'downloading';
        if (UPD_HIDE_DL) return;                 // ✕ दबाया — उतरना पीछे चलता रहे, पट्टी नहीं
        updShow(L('नया संस्करण ', 'New version ') + verTxt(st.version) + L(' पीछे-पीछे उतर रहा है — आप काम करते रहिए… ', ' is downloading in the background — keep working… ') +
          '<span class="updPct" id="updPct">' + (st.percent || 0) + '%</span>', [], function () { UPD_HIDE_DL = true; });
      }
      return;
    }
    if (st.state === 'ready' && UPD_MODE === 'auto') {
      UPD_AUTO = 'ready';
      updBackup(st.version);
      updShow(L('नया संस्करण ', 'New version ') + verTxt(st.version) + L(' तैयार है। अभी update करें, या अगली बार खोलने पर अपने-आप लग जाएगा (आपकी कुंडलियाँ सुरक्षित रहती हैं)।',
        ' is ready. Update now, or it will be applied by itself the next time you open the software (your kundlis stay safe).'),
        [{ id: 'updNow', label: L('अभी update करें', 'Update now'), fn: function () {
          updShow(L('update लग रहा है… software अभी फिर खुलेगा।', 'Updating… the software will reopen in a moment.'), [], null);
          updBackup(st.version).then(function () { return window.desktop.updInstall(); }).then(function (ok) { if (!ok) updFail(UPD_U); }).catch(function () { updFail(UPD_U); });
        } }],
        function () { toast(L('ठीक है — अगली बार खोलने पर update अपने-आप लग जाएगा।', 'OK — the update will be applied the next time you open the software.')); });
      return;
    }
    if (st.state === 'saved') {
      if (UPD_MODE === 'mac') {
        updShow(L('नया संस्करण ', 'New version ') + verTxt(st.version) + L(' की dmg Downloads में उतरकर खुल गई है — BNN Shakti को Applications में खींचिए (पुराने को बदल दें), फिर यह software बंद करके नया खोलिए।',
          ' dmg is in Downloads and opened — drag BNN Shakti to Applications (replace the old one), then close this and open the new one.'), [], function () {});
      } else {
        updShow(L('नई Portable file ', 'The new Portable file ') + '<b>' + esc(st.file || '') + '</b>' + L(' Downloads में रख दी गई है (folder खुल गया)। यह software बंद करके नई file चलाइए — कुंडलियाँ वही रहेंगी। अपने-आप update चाहिए तो Setup वाली file लगाइए।',
          ' is saved in Downloads (folder opened). Close this and run the new file — your kundlis stay the same. For automatic updates, install the Setup file.'), [], function () {});
      }
      return;
    }
    if (st.state === 'error') {
      if (UPD_MODE === 'auto') {
        UPD_AUTO = 'error';
        if (UPD_U && !document.getElementById('updBar')) showUpdateBar(UPD_U);   // अपने-आप नहीं हुआ → पुराना रास्ता (website)
        else if (document.getElementById('updPct')) updFail(UPD_U);
      } else if (document.getElementById('updPct')) updFail(UPD_U);
    }
  }
  // राउंड 67 / टास्क 12: web पर पुरानी files दिख रही हों (browser cache) तो पतली पट्टी +
  // “ताज़ा करें” बटन। desktop पर यह नहीं — वहाँ डाउनलोड वाला सूचना-रास्ता ही रहता है।
  function showStaleBar(serverVer) {
    if (!serverVer) return;
    var cmp = (window.BNNSemver && window.BNNSemver.compare) ? window.BNNSemver.compare(serverVer, APP_VER) : 0;
    if (cmp <= 0) return;                       // server पर भी वही या पुराना — कुछ न दिखाओ
    if (document.getElementById('updBar')) return;
    var bar = document.createElement('div');
    bar.id = 'updBar';
    bar.className = 'updbar stale';
    bar.innerHTML = '<span class="updTxt">' + L('नया संस्करण ', 'A newer version ') + '<b>v' + esc(serverVer) + '</b> ' +
      L('उपलब्ध है — पन्ना ताज़ा करें', 'is available — reload the page') + '</span><span class="sp"></span>' +
      '<button type="button" class="updGo" id="updReload">' + L('ताज़ा करें', 'Reload') + '</button>';
    document.body.insertBefore(bar, document.body.firstChild);
    var rl = $('updReload');
    if (rl) rl.addEventListener('click', function () { try { location.reload(); } catch (e) {} });
  }
  // version.json से आया course link सहायता की खिड़की को दो (ख़ाली/ग़लत → नहीं दिखेगा)
  function applyCourseUrl(u) {
    try { if (window.BNNHelp && window.BNNHelp.setCourseUrl) window.BNNHelp.setCourseUrl(u); } catch (e) {}
  }
  // जाँच — खुलने के 5 सेकंड बाद एक बार (देरी से, ताकि शुरुआत धीमी न हो)
  function scheduleUpdateCheck() {
    if (!(window.desktop && window.desktop.checkUpdate)) {
      // web: वही version.json इसी साइट से (same-origin) — सिर्फ़ course link के लिए
      setTimeout(function () {
        try {
          fetch('version.json', { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) { if (j) { applyCourseUrl(j.courseUrl); showStaleBar(j.version); } })
            .catch(function () { /* चुपचाप — internet/file नहीं */ });
        } catch (e) {}
      }, 1200);
      return;
    }
    // 1.0.5: पहले जानो कि यह कौन-सी file है, और main.js की update-ख़बरें सुनो
    try {
      if (window.desktop.onUpdStatus) window.desktop.onUpdStatus(onUpdStatus);
      if (window.desktop.updInfo) window.desktop.updInfo().then(function (i) {
        if (!i) return;
        UPD_MODE = i.mode || 'none';
        if (i.status) onUpdStatus(i.status);
      }).catch(function () {});
    } catch (e) {}
    setTimeout(function () {
      try {
        window.desktop.checkUpdate().then(function (u) {
          if (!u) return;                 // बंद/विफल — चुपचाप
          applyCourseUrl(u.courseUrl);    // भरा हो तभी link दिखेगा
          UPD_U = u;
          // Setup वाली file: update GitHub से अपने-आप आता है — पट्टी तभी, जब वह रास्ता विफल हो
          if (UPD_MODE === 'auto' && UPD_AUTO !== 'error') return;
          fetchThenOffer(u);
        }).catch(function () {});
      } catch (e) { /* चुपचाप */ }
    }, 5000);
  }
  window.BNN_showUpdateBar = showUpdateBar;   // जाँच के लिए (नुक़सान नहीं)
  window.BNN_updTest = { fetch: fetchThenOffer, setMode: function (m) { UPD_MODE = m; }, status: onUpdStatus };   // 1.0.5: जाँच के लिए
  window.BNN_showStaleBar = showStaleBar;     // जाँच के लिए (नुक़सान नहीं)
  // 1.0.4 / टास्क 02: जाँच के लिए — जो offset/dst अभी तय हुआ और कुंडली का record
  window.BNN_offNow = function () { return OFF_NOW; };
  window.BNN_gather = function () { return gather(); };
  window.BNN_setTz = function (n) { setTz(n, true); return applyTzOffset(); };

  function setStatus() {
    var d = new Date();
    var hh = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    $('status').textContent = L('॥ श्री गणेशाय नमः ॥ · कुल कुंडलियाँ: ', '॥ Shree Ganeshaya Namah ॥ · Total kundlis: ') + state.records.length + L(' · अंतिम सहेजा: ', ' · Last saved: ') + hh;
  }

  function loadState() {
    try {
      var t = localStorage.getItem(LS_KEY);
      if (t) {
        var o = JSON.parse(t);
        if (o && Array.isArray(o.records)) {
          state = o;
          if (!state.groups || !state.groups.length) state.groups = ['परिवार', 'मित्र'];
          if (state.groups.indexOf('ग्राहक') > -1) {
            var gUsed = state.records.some(function (r) { return r.group === 'ग्राहक'; });
            if (!gUsed) { state.groups = state.groups.filter(function (g) { return g !== 'ग्राहक'; }); saveState(); }
          }
          if (!(state.nextRef >= 1)) state.nextRef = 1 + state.records.reduce(function (m, r) { return Math.max(m, r.ref || 0); }, 0);
        }
      }
    } catch (e) { /* पहली बार — ख़ाली से शुरू */ }
  }
  function saveState() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); return true; }
    catch (e) { toast(L('⚠️ इस ब्राउज़र में सहेजना उपलब्ध नहीं — बैकअप फ़ाइल वाला तरीक़ा इस्तेमाल करें', '⚠️ Saving is not available in this browser — use the Backup File method')); return false; }
  }

  // राउंड 65 (4-11-2026): महीने में उतने दिन हैं या नहीं — यह जाँच पहले नहीं थी,
  // इसलिए 31-02 / 30-02 / 31-04 / 29-02-2021 जैसी अनहोनी तारीख़ें पार हो जाती थीं
  // और गणना चुपचाप अगले महीने की तारीख़ पर चल पड़ती थी।
  function daysInMonth(y, mo) {
    if (mo === 2) return ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 29 : 28;
    return (mo === 4 || mo === 6 || mo === 9 || mo === 11) ? 30 : 31;
  }
  function vDate(s) {
    s = (s || '').trim();
    var m = /^(\d{1,2})[\-\/.](\d{1,2})[\-\/.](\d{4})$/.exec(s);
    if (!m) return null;
    var d = +m[1], mo = +m[2], y = +m[3];
    if (mo < 1 || mo > 12 || y < 1800 || y > 2400) return null;
    if (d < 1 || d > daysInMonth(y, mo)) return null;
    return ('0' + d).slice(-2) + '-' + ('0' + mo).slice(-2) + '-' + y;
  }
  // खाने में पूरी तारीख़ जैसा कुछ लिखा है या नहीं (सिर्फ़ संदेश चुनने के लिए)
  function isDateShaped(s) { return /^\d{1,2}[\-\/.]\d{1,2}[\-\/.]\d{4}$/.test((s || '').trim()); }
  function vTime(s) {
    // राउंड 64 / चरण 2: सेकंड वैकल्पिक है। maskTyped समय-खाने में मिनट भरते ही आख़िरी ':'
    // लगा देता है (ताकि सीधे सेकंड टाइप हो सकें), इसलिए आख़िर के ':' हटाकर जाँचें।
    s = (s || '').trim().replace(/:+$/, '');
    var m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
    if (!m) return null;
    var h = +m[1], mi = +m[2], se = +(m[3] || 0);
    if (h > 23 || mi > 59 || se > 59) return null;
    return ('0' + h).slice(-2) + ':' + ('0' + mi).slice(-2) + ':' + ('0' + se).slice(-2);
  }
  // GMT: सादा घंटा (5.5) या offset की शक्ल में (+05:30 / +05:31:57 / -04:00) — दोनों चलें
  // (राउंड 65 / टास्क 08)
  function parseOffsetText(s) {
    var m = /^([+-]?)(\d{1,2})(?::([0-5]\d)(?::([0-5]\d))?)?$/.exec(String(s || '').trim());
    if (!m) return null;
    var sign = m[1] === '-' ? -1 : 1;
    var mins = sign * (Number(m[2]) * 60 + Number(m[3] || 0) + Number(m[4] || 0) / 60);
    if (mins < -720 || mins > 840) return null;
    return mins / 60;                      // घंटे में
  }
  function vGmt(s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return null;
    if (s.indexOf(':') >= 0) return parseOffsetText(s);
    var n = Number(s);
    if (!isFinite(n) || n < -12 || n > 14) return null;
    return n;
  }
  function fmtOffsetHours(h) {              // घंटे → '+05:30' (पूरे मिनट) या '+05:31:57'
    var t = Math.round(Number(h) * 3600), sign = t < 0 ? '-' : '+', a = Math.abs(t);
    var hh = Math.floor(a / 3600), mm = Math.floor((a % 3600) / 60), ss = a % 60;
    return sign + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + (ss ? ':' + (ss < 10 ? '0' : '') + ss : '');
  }
  function vNum(s) {
    s = (s || '').trim();
    if (s === '') return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }

  // ---------- 1.0.4 / टास्क 02: सारे देश + अपने-आप टाइम-ज़ोन ----------
  // देश-सूची app/geo.js से (251 देश, क्रम वहाँ तय: भारत, पड़ोसी/प्रवासी देश, बाक़ी A–Z)।
  // geo.js न मिले (पुरानी build) तो पुरानी नौ देश ही चलेंगी — कोई गड़बड़ नहीं।
  var GEO_C = (window.BNN_GEO_COUNTRIES || []);
  var GEO_TZ = (window.BNN_GEO_TZ || []);
  var ISO_BY_VAL = {}, GEO_BY_ISO = {};
  GEO_C.forEach(function (c) { ISO_BY_VAL[c[3]] = c[0]; GEO_BY_ISO[c[0]] = c; });
  var COUNTRIES = GEO_C.length
    ? GEO_C.map(function (c) { return [c[3], c[2] || c[1]]; })          // [विकल्प-मान, हिंदी]
    : [['India', 'भारत'], ['Nepal', 'नेपाल'], ['Sri Lanka', 'श्रीलंका'], ['UAE', 'संयुक्त अरब अमीरात'], ['USA', 'अमेरिका'], ['UK', 'यूनाइटेड किंगडम'], ['Canada', 'कनाडा'], ['Australia', 'ऑस्ट्रेलिया'], ['Other', 'अन्य']];
  var STATES = [['Andaman & Nicobar', 'अंडमान व निकोबार'], ['Arunachal Pradesh', 'अरुणाचल प्रदेश'], ['Assam', 'असम'], ['Andhra Pradesh', 'आंध्र प्रदेश'], ['Bihar', 'बिहार'], ['Chandigarh', 'चंडीगढ़'], ['Chhattisgarh', 'छत्तीसगढ़'], ['Dadra & Nagar Haveli', 'दादरा व नगर हवेली'], ['Daman & Diu', 'दमन-दीव'], ['Delhi', 'दिल्ली'], ['Goa', 'गोवा'], ['Gujarat', 'गुजरात'], ['Haryana', 'हरियाणा'], ['Himachal Pradesh', 'हिमाचल प्रदेश'], ['Jammu & Kashmir', 'जम्मू-कश्मीर'], ['Jharkhand', 'झारखंड'], ['Karnataka', 'कर्नाटक'], ['Kerala', 'केरल'], ['Ladakh', 'लद्दाख'], ['Lakshadweep', 'लक्षद्वीप'], ['Madhya Pradesh', 'मध्य प्रदेश'], ['Maharashtra', 'महाराष्ट्र'], ['Manipur', 'मणिपुर'], ['Meghalaya', 'मेघालय'], ['Mizoram', 'मिज़ोरम'], ['Nagaland', 'नागालैंड'], ['Odisha', 'ओडिशा'], ['Puducherry', 'पुदुचेरी'], ['Punjab', 'पंजाब'], ['Rajasthan', 'राजस्थान'], ['Sikkim', 'सिक्किम'], ['Tamil Nadu', 'तमिलनाडु'], ['Telangana', 'तेलंगाना'], ['Tripura', 'त्रिपुरा'], ['Uttarakhand', 'उत्तराखंड'], ['Uttar Pradesh', 'उत्तर प्रदेश'], ['West Bengal', 'पश्चिम बंगाल']];
  function hiOfEn(pairs, en) { for (var i = 0; i < pairs.length; i++) if (pairs[i][0] === en) return pairs[i][1]; return en || ''; }
  function enOfHiP(pairs, hi) { for (var i = 0; i < pairs.length; i++) if (pairs[i][1] === hi) return pairs[i][0]; return hi || ''; }
  var PLACE_EN = {
    'मुंबई': 'Mumbai', 'ठाणे': 'Thane', 'वसई-विरार': 'Vasai-Virar', 'पालघर': 'Palghar', 'बोईसर': 'Boisar',
    'नवी मुंबई': 'Navi Mumbai', 'पुणे': 'Pune', 'नासिक': 'Nashik', 'छत्रपति संभाजीनगर': 'Chhatrapati Sambhajinagar',
    'कोल्हापुर': 'Kolhapur', 'सोलापुर': 'Solapur', 'नागपुर': 'Nagpur', 'अमरावती': 'Amravati', 'अकोला': 'Akola',
    'दिल्ली': 'Delhi', 'चंडीगढ़': 'Chandigarh', 'अमृतसर': 'Amritsar', 'लुधियाना': 'Ludhiana', 'शिमला': 'Shimla',
    'जम्मू': 'Jammu', 'देहरादून': 'Dehradun', 'हरिद्वार': 'Haridwar', 'जयपुर': 'Jaipur', 'अजमेर': 'Ajmer',
    'जोधपुर': 'Jodhpur', 'उदयपुर': 'Udaipur', 'कोटा': 'Kota', 'लखनऊ': 'Lucknow', 'कानपुर': 'Kanpur',
    'प्रयागराज': 'Prayagraj', 'आगरा': 'Agra', 'मथुरा': 'Mathura', 'वाराणसी': 'Varanasi', 'अयोध्या': 'Ayodhya',
    'गोरखपुर': 'Gorakhpur', 'पटना': 'Patna', 'रांची': 'Ranchi', 'कोलकाता': 'Kolkata', 'गुवाहाटी': 'Guwahati',
    'भुवनेश्वर': 'Bhubaneswar', 'भोपाल': 'Bhopal', 'इंदौर': 'Indore', 'जबलपुर': 'Jabalpur', 'उज्जैन': 'Ujjain',
    'ग्वालियर': 'Gwalior', 'बेतूल': 'Betul', 'सागर': 'Sagar', 'रायपुर': 'Raipur', 'बिलासपुर': 'Bilaspur',
    'अहमदाबाद': 'Ahmedabad', 'सूरत': 'Surat', 'वडोदरा': 'Vadodara', 'राजकोट': 'Rajkot', 'पणजी': 'Panaji',
    'हैदराबाद': 'Hyderabad', 'बेंगलुरु': 'Bengaluru', 'चेन्नई': 'Chennai', 'कोयंबटूर': 'Coimbatore',
    'कोच्चि': 'Kochi', 'तिरुवनंतपुरम': 'Thiruvananthapuram'
  };
  // शहर-सूची — places.js (GeoNames CC BY 4.0) से; न हो तो छोटी fallback सूची ही चलेगी
  var PLACES = (function () {
    var src = (window.BNN_PLACES || []);
    if (!src.length) {
      src = [
        ['Mumbai', 'मुंबई', 'Maharashtra', 19.0728, 72.8826],
        ['Delhi', 'दिल्ली', 'Delhi', 28.6519, 77.2315],
        ['Pune', 'पुणे', 'Maharashtra', 18.5204, 73.8567],
        ['Jaipur', 'जयपुर', 'Rajasthan', 26.9124, 75.7873],
        ['Lucknow', 'लखनऊ', 'Uttar Pradesh', 26.8467, 80.9462],
        ['Patna', 'पटना', 'Bihar', 25.5941, 85.1376],
        ['Bhopal', 'भोपाल', 'Madhya Pradesh', 23.2599, 77.4126],
        ['Hyderabad', 'हैदराबाद', 'Telangana', 17.384, 78.4564],
        ['Chennai', 'चेन्नई', 'Tamil Nadu', 13.0827, 80.2707],
        ['Kolkata', 'कोलकाता', 'West Bengal', 22.5726, 88.3639]
      ];
    }
    var out = [];
    for (var i = 0; i < src.length; i++) {
      var r = src[i];
      out.push({ en: r[0], n: r[1] || r[0], se: r[2], s: hiOfEn(STATES, r[2]), lat: r[3], lon: r[4], alt: r[5] || '' });
    }
    return out;
  })();

  // देश का विकल्प-मान → iso2 ('USA' → 'US'); 'Other' → ''
  function isoOfVal(val) {
    if (!val || val === 'Other') return '';
    if (ISO_BY_VAL[val]) return ISO_BY_VAL[val];
    if (GEO_BY_ISO[val]) return val;
    for (var i = 0; i < GEO_C.length; i++) if (GEO_C[i][1] === val) return GEO_C[i][0];
    return '';
  }
  function geoRowOf(val) { var iso = isoOfVal(val); return iso ? GEO_BY_ISO[iso] : null; }
  function countryLabelOf(val) { var g = geoRowOf(val); return g ? (g[2] || g[1]) : (val || ''); }

  // ---------- देश: एक ही खाना (टाइप/क्लिक → सूची खुलती है) ----------
  // 1.0.4 / टास्क 03: पहले दो खाने थे (खोज + dropdown) — उनमें select का मान चुपचाप
  // बदल जाता था और change न भेजने से राज्य भारत के ही रह जाते थे (रिफ़ 29 "Arlington,
  // Maharashtra")। अब सूची सिर्फ़ सुझाव है; असली मान हमेशा pickCountry() से तय होता है।
  function countryLabelOf(val) {
    var g = geoRowOf(val);
    return g ? g[1] : (val || '');        // हर जगह अंग्रेज़ी नाम (हिंदी नहीं)
  }
  function countryItems(q) {
    var s = String(q || '').trim().toLowerCase(), out = [];
    GEO_C.forEach(function (c) {
      if (c[0] === 'IN') return;         // भारत नीचे सबसे पहले जुड़ता है
      var hay = (c[1] + ' ' + (c[2] || '') + ' ' + c[0] + ' ' + c[3]).toLowerCase();
      if (s && hay.indexOf(s) < 0) return;
      out.push({ val: c[3], en: c[1], hi: c[2] || '' });
    });
    var india = { val: 'India', en: 'India', hi: 'भारत' };
    if (!s || (india.en + ' ' + india.hi + ' In').toLowerCase().indexOf(s) > -1) out.unshift(india);
    if (!s || 'other अन्य'.indexOf(s) > -1) out.push({ val: 'Other', en: 'Other', hi: 'अन्य' });
    return out;
  }
  var CTRY_ITEMS = [];
  function renderCountrySugg(q) {
    var box = $('countrySugg'); if (!box) return;
    CTRY_ITEMS = countryItems(q);
    if (!CTRY_ITEMS.length) {
      box.innerHTML = '<div class="sItem none">' + L('कोई देश नहीं मिला — नाम अंग्रेज़ी में जैसे India, Nepal, USA', 'No country found — type the English name, e.g. India, Nepal, USA') + '</div>';
    } else {
      var html = '';
      CTRY_ITEMS.forEach(function (c, i) {
        // 1.0.4 / टास्क 03: सूची में सिर्फ़ अंग्रेज़ी नाम (हिंदी सिर्फ़ खोज में काम आती है)
        html += '<div class="sItem" data-ci="' + i + '">' + esc(c.en) + '</div>';
      });
      box.innerHTML = html;
    }
    box.hidden = false;
    var t = $('fCountryTxt'); if (t) t.setAttribute('aria-expanded', 'true');
  }
  function hideCountrySugg() {
    var box = $('countrySugg'); if (box) box.hidden = true;
    var t = $('fCountryTxt'); if (t) t.setAttribute('aria-expanded', 'false');
  }
  function fillCountries() {
    var sel = $('fCountry'); if (!sel) return;
    var keep = sel.value || 'India';
    sel.innerHTML = '';
    GEO_C.forEach(function (c) {
      var o = document.createElement('option'); o.value = c[3]; o.textContent = c[1]; sel.appendChild(o);
    });
    if (!GEO_C.length) {     // geo.js न मिले तो पुरानी नौ
      COUNTRIES.forEach(function (c) { var o = document.createElement('option'); o.value = c[0]; o.textContent = c[0]; sel.appendChild(o); });
    }
    var oo = document.createElement('option'); oo.value = 'Other'; oo.textContent = 'Other'; sel.appendChild(oo);
    var has = false;
    for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === keep) { has = true; break; }
    sel.value = has ? keep : (sel.options[0] ? sel.options[0].value : 'India');
    if ($('fCountryTxt')) $('fCountryTxt').value = countryLabelOf(sel.value);
  }
  // देश चुनना — असली मान छिपे <select> में, बाक़ी सब उसके change पर (एक ही रास्ता)
  function pickCountry(val) {
    var sel = $('fCountry'); if (!sel) return;
    var ok = false;
    for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === val) { ok = true; break; }
    if (!ok) { var o = document.createElement('option'); o.value = val; o.textContent = countryLabelOf(val); sel.appendChild(o); }
    hideCountrySugg();
    sel.value = val;
    if ($('fCountryTxt')) $('fCountryTxt').value = countryLabelOf(val);
    // .value डालने से change अपने-आप नहीं चलता — इसलिए साफ़-साफ़ भेजो (यही असली रास्ता)
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // ---------- राज्य/प्रांत: सिर्फ़ उसी देश की सूची ----------
  // 1.0.4 / टास्क 03 का सबक़: ग़लत देश के राज्य दिखना/सहेजा जाना कभी नहीं होना चाहिए।
  //   भारत → STATES · दूसरा देश → उसकी फ़ाइल की सूची (न हो तो खाना बंद) · Other → ख़ुद लिखें
  function setStateMode(mode, list, pick) {
    var sel = $('fState'), txt = $('fStateTxt');
    if (mode === 'free') {                       // 'Other' — ख़ुद लिखें
      sel.hidden = true; sel.disabled = true; sel.innerHTML = '';
      txt.hidden = false; txt.disabled = false;
      txt.value = pick || '';
      return;
    }
    txt.hidden = true; txt.disabled = true; txt.value = '';
    sel.hidden = false;
    if (mode === 'none') {                       // इस देश में राज्य-सूची नहीं
      sel.innerHTML = '<option value="">—</option>';
      sel.value = '';
      sel.disabled = true;
      return;
    }
    sel.disabled = false;
    sel.innerHTML = '';
    var any = document.createElement('option');
    any.value = ''; any.textContent = L('— राज्य / प्रांत —', '— State / Province —');
    sel.appendChild(any);
    (list || []).forEach(function (st) {
      var o = document.createElement('option'); o.value = st; o.textContent = st; sel.appendChild(o);
    });
    if (mode === 'india') {
      var ok = false;
      if (pick) { for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === pick) ok = true; }
      sel.value = ok ? pick : 'Maharashtra';
      return;
    }
    var oth = document.createElement('option');
    oth.value = '__other__'; oth.textContent = L('✍️ ख़ुद लिखें…', '✍️ Type it yourself…');
    sel.appendChild(oth);
    if (pick) { for (var j = 0; j < sel.options.length; j++) if (sel.options[j].value === pick) { sel.value = pick; return; } sel.value = ''; }
  }
  function rebuildStates(pick) {
    var val = $('fCountry').value || 'India';
    if (val === 'India') { setStateMode('india', STATES.map(function (x) { return x[0]; }), pick); return; }
    if (val === 'Other' || !isoOfVal(val)) { setStateMode('free', null, pick); return; }
    var iso = isoOfVal(val);
    var f = (window.BNN_GEO_PLACES || {})[iso];
    if (f && f.s && f.s.length) { setStateMode('list', f.s.map(function (st) { return st[1]; }), pick); return; }
    if (f) { setStateMode('none'); return; }          // जैसे सिंगापुर — राज्य-सूची ही नहीं
    // फ़ाइल अभी नहीं आई — तब तक खाना बंद (भारत की सूची कभी न दिखे)
    setStateMode('none');
    loadCountryPlaces(iso, function () {
      if ($('fCountry').value !== val) return;      // इस बीच देश बदल गया
      var ff = (window.BNN_GEO_PLACES || {})[iso];
      if (!ff || !ff.s || !ff.s.length) { setStateMode('none'); renderSugg($('fPlace').value); return; }
      setStateMode('list', ff.s.map(function (st) { return st[1]; }), pick);
      renderSugg($('fPlace').value);
    });
  }

  // ---------- देश के शहर (माँगने पर लोड; file:// में भी script-टैग चलता है) ----------
  var PLACE_LOADING = {};
  function loadCountryPlaces(iso, cb) {
    var store = (window.BNN_GEO_PLACES = window.BNN_GEO_PLACES || {});
    if (!iso || iso === 'IN' || store[iso]) { if (cb) cb(); return; }
    if (PLACE_LOADING[iso]) { if (cb) PLACE_LOADING[iso].push(cb); return; }
    PLACE_LOADING[iso] = cb ? [cb] : [];
    var s = document.createElement('script');
    s.src = 'places/' + iso + '.js';
    s.onload = s.onerror = function () {
      var list = PLACE_LOADING[iso] || [];
      delete PLACE_LOADING[iso];
      for (var i = 0; i < list.length; i++) { try { list[i](); } catch (e) {} }
    };
    document.head.appendChild(s);
  }
  function stateNameOf(f, code) {
    if (!f || !f.s) return '';
    for (var i = 0; i < f.s.length; i++) if (f.s[i][0] === code) return f.s[i][1];
    return code || '';
  }
  // अभी चुने देश की शहर-सूची (भारत वाली पहले जैसी)
  function currentPlaces() {
    var val = $('fCountry').value || 'India';
    if (val === 'India' || !isoOfVal(val)) {
      for (var i = 0; i < PLACES.length; i++) if (!PLACES[i].tz) PLACES[i].tz = 'Asia/Kolkata';
      return PLACES;
    }
    var iso = isoOfVal(val);
    var f = (window.BNN_GEO_PLACES || {})[iso];
    if (!f) { loadCountryPlaces(iso, function () { renderSugg($('fPlace').value); }); return []; }
    if (!f._rows) {
      var out = [];
      for (var j = 0; j < f.p.length; j++) {
        var r = f.p[j], stn = stateNameOf(f, r[1]);
        out.push({ en: r[0], n: r[0], se: stn, s: stn, sc: r[1], lat: r[2], lon: r[3], tz: GEO_TZ[r[4]] || '', alt: '' });
      }
      f._rows = out;
    }
    return f._rows;
  }
  var SUGG_ITEMS = [];
  function placeItems(q) {
    var stEN = ($('fCountry').value === 'India') ? $('fState').value : '';
    var list = currentPlaces().slice();
    q = (q || '').trim(); var ql = q.toLowerCase();
    if (q) {
      list = list.filter(function (p) {
        return p.en.toLowerCase().indexOf(ql) > -1 || p.n.indexOf(q) > -1 || p.se.toLowerCase().indexOf(ql) > -1 || (p.s || '').indexOf(q) > -1 || (p.alt && p.alt.toLowerCase().indexOf(ql) > -1);
      });
    } else if (stEN) {
      var same = list.filter(function (p) { return p.se === stEN; });
      var rest = list.filter(function (p) { return p.se !== stEN; });
      list = same.concat(rest);
    }
    return list.slice(0, 60);
  }
  function renderSugg(q) {
    var box = $('placeSugg'); SUGG_ITEMS = placeItems(q);
    if (!SUGG_ITEMS.length) {
      box.innerHTML = '<div class="sItem none">' + L('कोई सुझाव नहीं — नाम वैसा ही रखें, अक्षांश/देशांतर ख़ुद भरें', 'No suggestions — keep the name as is, fill Latitude/Longitude yourself') + '</div>';
    } else {
      var html = '';
      SUGG_ITEMS.forEach(function (p, i) {
        html += '<div class="sItem" data-i="' + i + '">' + esc(p.en) + ' <span>' + esc(p.se) + (p.n !== p.en ? ' · ' + esc(p.n) : '') + '</span></div>';
      });
      box.innerHTML = html;
    }
    box.hidden = false;
  }
  function hideSugg() { $('placeSugg').hidden = true; }
  function pickPlace(p) {
    $('fPlace').value = p.en;
    var sel = $('fState');
    if (sel && !sel.hidden && !sel.disabled) {
      var wants = [p.se, p.sc, p.s].filter(Boolean);     // भारत: राज्य का नाम; बाहर: नाम या admin1 कोड
      for (var w = 0; w < wants.length; w++) {
        var hit = false;
        for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === wants[w]) { sel.value = wants[w]; hit = true; break; }
        if (hit) break;
      }
    }
    $('fLat').value = p.lat; $('fLon').value = p.lon;
    if (p.tz) setTz(p.tz, true);
    GMT_AUTO = true; GMT_TYPED = false; SAVED_DST = 0;   // सूची से चुना → offset टाइम-ज़ोन से
    hideSugg(); updateFormOk(); applyTzOffset();
  }
  function applyPlace() {
    var v = $('fPlace').value.trim();
    var list = currentPlaces();
    for (var i = 0; i < list.length; i++) { if (list[i].en === v || list[i].n === v) { pickPlace(list[i]); return; } }
  }

  function renderGroups() {
    var sel = $('fGroup'); var keep = sel.value; sel.innerHTML = '';
    state.groups.forEach(function (g) {
      var o = document.createElement('option'); o.textContent = g; o.value = g; sel.appendChild(o);
    });
    if (keep) { for (var i = 0; i < sel.options.length; i++) { if (sel.options[i].value === keep) { sel.value = keep; break; } } }
  }

  // ---------- परिवार समूह: record का वैकल्पिक खाना `family`; सूची सदा records से ----------
  function famKey(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function families() {
    var m = Object.create(null), out = [];
    state.records.forEach(function (r) {
      var k = famKey(r.family); if (!k) return;
      if (!m[k]) { m[k] = { name: String(r.family).trim(), recs: [] }; out.push(m[k]); }
      m[k].recs.push(r);
    });
    out.forEach(function (f) { f.recs.sort(function (a, b) { return (a.ref || 0) - (b.ref || 0); }); });
    return out.sort(function (a, b) { return a.name.localeCompare(b.name, 'hi'); });
  }
  function famName(s) {                          // वही नाम पहले से हो तो पहले वाली लिखावट
    var k = famKey(s), n = String(s || '').trim().replace(/\s+/g, ' ');
    families().forEach(function (f) { if (famKey(f.name) === k) n = f.name; });
    return n;
  }
  function renderFamilies(val) {
    var sel = $('fFamily'), v = famName(val), names = families().map(function (f) { return f.name; });
    if (v && names.indexOf(v) < 0) names.push(v);
    sel.innerHTML = '';
    [''].concat(names).forEach(function (n) {
      var o = document.createElement('option'); o.value = n; o.textContent = n || L('— कोई नहीं —', '— None —'); sel.appendChild(o);
    });
    sel.value = v;
  }
  function famCount(n) { return n + L(n === 1 ? ' सदस्य' : ' सदस्य', n === 1 ? ' member' : ' members'); }
  function famRowsHtml(q, fams) {                // खोज: परिवार का नाम या किसी सदस्य का नाम
    return fams.map(function (f, i) {
      var hit = !q || (f.name + ' ' + f.recs.map(function (r) { return r.name || ''; }).join(' ')).toLowerCase().indexOf(q) > -1;
      return hit ? '<button type="button" class="famRow" data-fam="' + i + '">👪 ' + esc(f.name) + ' <small>· ' + famCount(f.recs.length) + '</small></button>' : '';
    }).join('');
  }
  function famModal(id, inner) {
    var old = document.getElementById(id); if (old) old.remove();
    var w = document.createElement('div'); w.id = id; w.className = 'famWrap';
    w.style.cssText = 'position:fixed;inset:0;background:rgba(20,24,32,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
    w.innerHTML = '<div class="famBox" role="dialog" aria-modal="true">' + inner + '</div>';
    document.body.appendChild(w);
    w.addEventListener('mousedown', function (e) { if (e.target === w) w.remove(); });
    w.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); w.remove(); } });
    w.querySelector('.famNo').onclick = function () { w.remove(); };
    return w;
  }
  var FAM_BUSY = false;
  async function openFamily(recs, firstId) {
    if (FAM_BUSY) return;
    var need = recs.filter(function (r) { return !tabFind(r); });
    if (need.length > TAB_MAX - TABS.length) { pickFamily(recs, firstId); return; }
    FAM_BUSY = true;
    var bad = [];
    try {
      for (var i = 0; i < need.length; i++) {      // एक-एक करके; एक में ग़लती हो तो बाकी खुलें
        var ok = false;
        try { ok = await openResult(need[i]); } catch (e) { ok = false; }
        if (!ok || !tabFind(need[i])) bad.push(need[i].name || L('संदर्भ ', 'Ref ') + need[i].ref);
      }
      var go = null;
      recs.forEach(function (r) { if (r.id === firstId && tabFind(r)) go = tabFind(r); });
      if (!go) recs.forEach(function (r) { if (!go) go = tabFind(r); });
      if (go) tabGo(go);
      if (bad.length) toast(L('ये नहीं खुलीं: ', 'Could not open: ') + bad.join(' · '));
    } finally { FAM_BUSY = false; }
  }
  // जगह कम हो तो चुनने की पेटी; अपने-आप कोई tab बंद नहीं होता
  function pickFamily(recs, firstId) {
    var free = TAB_MAX - TABS.length;
    var w = famModal('famPick', '<h3>' + L('कौन-सी कुंडलियाँ खोलें?', 'Which kundlis to open?') + '</h3><div class="famHint">' +
      (free ? L(TAB_MAX + ' तक कुंडलियाँ साथ खुलती हैं। अभी ' + free + ' जगह ख़ाली है।', 'Up to ' + TAB_MAX + ' kundlis open together. ' + free + ' free now.')
        : L('सब ' + TAB_MAX + ' जगह भरी हैं। पहले कोई tab बंद करें।', 'All ' + TAB_MAX + ' places are full. Close a tab first.')) + '</div>' +
      recs.map(function (r) {
        var op = !!tabFind(r);
        return '<label><input type="checkbox" value="' + r.id + '"' + (op ? ' disabled checked data-op="1"' : '') + '>' + esc(r.name || L('संदर्भ ', 'Ref ') + r.ref) + '<i>' + (op ? L('खुली है', 'open') : esc(r.date || '')) + '</i></label>';
      }).join('') + '<div class="famBtns"><button type="button" class="btn amber famYes">' + L('खोलें', 'Open') + '</button><button type="button" class="btn famNo">' + L('रद्द', 'Cancel') + '</button></div>');
    var boxes = [].slice.call(w.querySelectorAll('input:not([data-op])'));
    function sync() {
      var n = boxes.filter(function (b) { return b.checked; }).length;
      boxes.forEach(function (b) { b.disabled = !b.checked && n >= free; });
      w.querySelector('.famYes').disabled = !n;
    }
    boxes.forEach(function (b) { b.addEventListener('change', sync); });
    sync();
    w.querySelector('.famYes').onclick = function () {
      var ids = boxes.filter(function (b) { return b.checked; }).map(function (b) { return +b.value; });
      w.remove();
      var sel = recs.filter(function (r) { return ids.indexOf(r.id) >= 0; });
      openFamily(sel, ids.indexOf(firstId) >= 0 ? firstId : sel[0].id);
    };
  }
  // खुली tabs को एक परिवार बनाना: केवल `family` बदलता है, गणना नहीं
  function openFamilySave() {
    var tabs = TABS.slice(), names = families();
    var w = famModal('famSave', '<h3>' + L('👪 परिवार save करें', '👪 Save as family') + '</h3>' +
      '<input class="inp" id="famSaveName" list="famSaveDL" maxlength="60" autocomplete="off" placeholder="' + L('जैसे: श्यामलाल का परिवार', 'e.g. Shyamlal family') + '"><datalist id="famSaveDL">' +
      names.map(function (f) { return '<option value="' + esc(f.name) + '"></option>'; }).join('') + '</datalist>' +
      tabs.map(function (t, i) {
        var r = tabSaved(t), fam = r && String(r.family || '').trim();
        return '<label><input type="checkbox" value="' + i + '"' + (!r ? ' disabled' : fam ? '' : ' checked') + '>' + esc(tabTitle(t)) + '<i>' + (!r ? L('पहले सहेजें', 'save it first') : esc(fam || '')) + '</i></label>';
      }).join('') + '<div class="famBtns"><button type="button" class="btn amber famYes">' + L('सहेजें', 'Save') + '</button><button type="button" class="btn famNo">' + L('रद्द', 'Cancel') + '</button></div>');
    var inp = $('famSaveName'), boxes = [].slice.call(w.querySelectorAll('input[type=checkbox]')), touched = {};
    boxes.forEach(function (b) { b.addEventListener('change', function () { touched[b.value] = 1; }); });
    // लिखे हुए परिवार के सदस्य पहले से टिक रहें; दूसरे परिवार वाले बिना टिक
    inp.addEventListener('input', function () {
      boxes.forEach(function (b) {
        var r = tabSaved(tabs[+b.value]); if (!r || touched[b.value] || !famKey(r.family)) return;
        b.checked = famKey(r.family) === famKey(inp.value);
      });
    });
    function save() {
      var name = famName(inp.value);
      if (!name) { toast(L('पहले परिवार का नाम लिखें', 'Type a family name first')); inp.focus(); return; }
      var sel = boxes.filter(function (b) { return b.checked; }).map(function (b) { return tabSaved(tabs[+b.value]); }).filter(Boolean);
      if (!sel.length) { toast(L('कम से कम एक कुंडली चुनें', 'Choose at least one kundli')); return; }
      var clean = !formDirty();
      sel.forEach(function (r) { r.family = name; });
      if (saveState() === false) return;
      // form में वही कुंडली खुली हो तो वहाँ भी यही नाम, नहीं तो अगली बार सहेजने पर मिट जाता
      var inForm = sel.some(function (r) { return r.id === currentId; });
      renderFamilies(inForm ? name : $('fFamily').value);
      if (inForm && clean) FORM_SIG = formSig();
      w.remove();
      toast(name + ': ' + L(famCount(sel.length) + ' सहेजे', famCount(sel.length) + ' saved'));
    }
    w.querySelector('.famYes').onclick = save;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    inp.focus();
  }
  function openFamilyModal() { $('familyModal').hidden = false; $('familyName').value = ''; $('familyName').focus(); }
  function closeFamilyModal() { $('familyModal').hidden = true; }
  function createFamily() {
    var n = famName($('familyName').value);
    if (!n) { toast(L('पहले परिवार का नाम लिखें', 'Type a family name first')); return; }
    renderFamilies(n); closeFamilyModal();
    toast(L('अब कुंडली सहेजें — परिवार जुड़ जाएगा', 'Now save the kundli to add it to the family'));
  }

  function renderList(filter) {
    renderFamilies($('fFamily').value);            // बैकअप/मिटाने के बाद भी परिवारों की सूची ताज़ी
    var el = $('list');
    var q = ((filter && filter.q) || '').trim();
    $('count').textContent = L('कुल कुंडलियाँ: ', 'Total kundlis: ') + state.records.length;
    if (filterField === 'group') {
      el.innerHTML = '';
      var qq = q.toLowerCase();
      if (grpSel) {
        var back = document.createElement('div');
        back.className = 'li grpBack';
        back.textContent = L('← सभी ग्रुप', '← All Groups');
        back.addEventListener('click', function () { grpSel = null; $('q').value = ''; renderList(); });
        el.appendChild(back);
        var mem = state.records.filter(function (r) { return (r.group || '') === grpSel; });
        if (qq) mem = mem.filter(function (r) { var v = [r.ref == null ? '' : String(r.ref), r.name || '', r.mobile || ''].join(' ').toLowerCase(); return v.indexOf(qq) > -1; });
        mem.sort(function (a, b) { return (a.ref || 0) - (b.ref || 0); });
        if (!mem.length) { el.insertAdjacentHTML('beforeend', '<div class="empty">' + L('इस ग्रुप में कुछ नहीं मिला।', 'Nothing in this group.') + '</div>'); }
        mem.forEach(function (r) {
          var d = document.createElement('div');
          d.className = 'li' + (r.id === currentId ? ' on' : '');
          d.innerHTML = '<b>' + r.ref + '</b> · ' + esc(r.name || '—') + (r.mobile ? '<span class="liSub">' + esc(r.mobile) + '</span>' : '');
          d.addEventListener('click', function () { loadRecord(r.id); });
          el.appendChild(d);
        });
      } else {
        var groups = state.groups.slice();
        if (qq) groups = groups.filter(function (g) { return g.toLowerCase().indexOf(qq) > -1; });
        if (!groups.length) { el.innerHTML = '<div class="empty">' + (state.groups.length ? L('कोई ग्रुप नहीं मिला।', 'No groups found.') : L('अभी कोई ग्रुप नहीं है।', 'No groups yet.')) + '</div>'; setStatus(); return; }
        groups.forEach(function (g) {
          var cnt = state.records.filter(function (r) { return (r.group || '') === g; }).length;
          var d = document.createElement('div');
          d.className = 'li grpItem';
          d.innerHTML = '📁 <b>' + esc(g) + '</b><span class="liSub">' + cnt + L(' कुंडलियाँ', ' kundlis') + '</span>';
          d.addEventListener('click', function () { grpSel = g; $('q').value = ''; renderList(); });
          el.appendChild(d);
        });
      }
      setStatus();
      return;
    }
    var rows = state.records.slice().sort(function (a, b) { return (a.ref || 0) - (b.ref || 0); });
    if (q) {
      var ql = q.toLowerCase();
      rows = rows.filter(function (r) {
        var v = '';
        if (filterField === 'ref') v = String(r.ref == null ? '' : r.ref);
        else if (filterField === 'name') v = r.name || '';
        else if (filterField === 'group') v = r.group || '';
        else v = r.mobile || '';
        return String(v).toLowerCase().indexOf(ql) > -1;
      });
    }
    el.innerHTML = '';
    if (!rows.length) {
      el.innerHTML = '<div class="empty">' + (state.records.length ? L('इस खोज में कुछ नहीं मिला।', 'Nothing found in this search.') : L('अभी कोई कुंडली नहीं है।<br>नई कुंडली भरकर 💾 सहेजें दबाएँ।', 'No kundli yet.<br>Fill a new kundli and press 💾 Save.')) + '</div>';
      setStatus();
      return;
    }
    rows.forEach(function (r) {
      var d = document.createElement('div');
      d.className = 'li' + (r.id === currentId ? ' on' : '');
      d.dataset.id = r.id;
      d.innerHTML = '<b>' + r.ref + '</b> · ' + esc(r.name || '—') + (r.mobile ? '<span class="liSub">' + esc(r.mobile) + '</span>' : '');
      d.addEventListener('click', function () { loadRecord(r.id); });
      el.appendChild(d);
    });
    setStatus();
  }

  // 1.0.4 / टास्क 02: सहेजी कुंडली का offset — छेड़े बिना, जैसा सहेजा था वैसा ही
  function showSavedOffset(r) {
    var note = tzNoteBox(''); if (!note) return;
    var T = window.BNNTz || null;
    var gmt = Number(r.gmt), dst = Number(r.dst) || 0;
    if (!isFinite(gmt)) gmt = 5.5;
    var offMin = Math.round((gmt + dst) * 60);
    var txt = (T ? T.fmt(offMin) : fmtOffsetHours(gmt + dst));
    var line = '';
    if (r.tz && T && T.valid(r.tz)) line += '<b>' + esc(r.tz) + '</b> · ';
    line += txt + (dst ? ' ' + L('(इसमें ' + dstText(dst) + ' DST शामिल)', ' (includes ' + dstText(dst) + ' DST)') : '');
    line += ' ' + L('<span class="tzx">(सहेजे हुए मान)</span>', '<span class="tzx">(saved value)</span>');
    if (!r.tz) line += '<span class="tzx">' + L('तारीख़/समय या स्थान बदलेंगे तो offset टाइम-ज़ोन से नया बनेगा।', 'If you change the date/time or place, the offset will be computed again from the time zone.') + '</span>';
    note.className = 'tznote saved';
    note.innerHTML = line;
  }

  function loadRecord(id) {
    var r = null;
    for (var i = 0; i < state.records.length; i++) if (state.records[i].id === id) r = state.records[i];
    if (!r) return;
    currentId = id;
    $('fRef').value = r.ref;
    $('fName').value = r.name || '';
    renderGroups(); $('fGroup').value = r.group || state.groups[0];
    renderFamilies(r.family || '');
    var gs = document.getElementsByName('gender');
    for (var j = 0; j < gs.length; j++) gs[j].checked = (gs[j].value === (r.gender || 'पुरुष'));
    $('fMobile').value = r.mobile || '';
    $('fDate').value = r.date || ''; $('fTime').value = r.time || '';
    if ($('fDate').__dtRefresh) $('fDate').__dtRefresh();
    if ($('fTime').__dtRefresh) $('fTime').__dtRefresh();   // kl-02: ढाँचा भरे अंकों पर न चढ़े (1.0.6 bug)
    var ctryEN = r.countryEN || enOfHiP(COUNTRIES, r.country) || 'India';
    var csel = $('fCountry'), cok = false;
    for (var ci = 0; ci < csel.options.length; ci++) if (csel.options[ci].value === ctryEN) cok = true;
    if (!cok) { var co = document.createElement('option'); co.value = ctryEN; co.textContent = ctryEN; csel.appendChild(co); }
    csel.value = ctryEN;
    if ($('fCountryTxt')) $('fCountryTxt').value = countryLabelOf(ctryEN);
    rebuildStates(r.stateEN || enOfHiP(STATES, r.state) || r.state || '');
    var plv = r.placeEN || r.place || '';
    for (var pj = 0; pj < PLACES.length; pj++) { if (PLACES[pj].n === plv) { plv = PLACES[pj].en; break; } }
    $('fPlace').value = plv; hideSugg();
    $('fLat').value = r.lat != null ? r.lat : ''; $('fLon').value = r.lon != null ? r.lon : '';
    setTz(r.tz || '', false);
    $('fGmt').value = r.gmtText || (r.gmt != null ? r.gmt : 5.5);
    DST_PICK = (r.dstPick === 'second') ? 'second' : 'first';
    GMT_AUTO = false;   // सहेजी कुंडली का offset कभी अपने-आप न बदले
    GMT_TYPED = false;
    SAVED_DST = Number(r.dst) || 0;
    GMT_AUTO_TEXT = String($('fGmt').value || '').trim();
    showSavedOffset(r); // 1.0.4: “(सहेजे हुए मान)” की पंक्ति
    refreshFormTitle();
    clearErr(); updateHour12(); updateFormOk(); renderList();
    FORM_SIG = formSig();
    toast(L('कुंडली खोल दी — संदर्भ ', 'Kundli opened — Ref ') + r.ref);
  }

  function clearErr() {
    ['fDate', 'fTime', 'fLat', 'fLon', 'fGmt', 'fPlace'].forEach(function (id) { $(id).classList.remove('err'); });
    $('hDate').textContent = maskHelp('date'); $('hTime').textContent = maskHelp('time');
    $('hDate').className = 'hint'; $('hTime').className = 'hint';
  }

  // ---------- 1906 से पहले का जन्म: स्थानीय समय (LMT) (राउंड 65 / टास्क 07-ग) ----------
  // भारत में 01-01-1906 से पहले घड़ी स्थानीय (सूर्य) समय पर थी। ऐसे जन्म में GMT-खाना
  // देशांतर/15 से भर देते हैं (ऐप offset मिनट तक ही रखता है, इसलिए निकटतम मिनट)।
  // उपयोगकर्ता ने ख़ुद offset लिखा हो तो **कभी नहीं** बदलते।
  var GMT_AUTO = true;          // true = हमने भरा है (बदला जा सकता है); false = user ने ख़ुद लिखा
  function pad2n(n) { return (n < 10 ? '0' : '') + n; }
  function lmtOf(lon) {          // देशांतर → {min घंटे में, text '+05:32:56'}
    var hoursExact = Number(lon) / 15;
    var totalSec = Math.round(hoursExact * 3600);
    var sign = totalSec < 0 ? '-' : '+';
    var a = Math.abs(totalSec);
    var h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), sec = a % 60;
    var minutes = Math.round(hoursExact * 60);          // ऐप इतना ही रखता है
    return { gmt: minutes / 60, text: sign + pad2n(h) + ':' + pad2n(m) + ':' + pad2n(sec) };
  }
  function isIndia() {
    var c = $('fCountry');
    return !c || c.value === 'India' || $('fCountry').value === '';
  }
  // ---------- 1.0.4 / टास्क 02: टाइम-ज़ोन से offset अपने-आप ----------
  // नियम: rec.gmt = उस साल का मानक offset, rec.dst = असली − मानक (कभी ऋणात्मक नहीं),
  // यानी gmt + dst = IANA का offset, पूरा। 1906 से पहले का भारत और LMT-युग के देश
  // देशांतर से स्थानीय (सूर्य) समय लेते हैं — पहले जैसा।
  var TZ_AUTO = true;          // टाइम-ज़ोन खाना हमने भरा (user ने बदला तो नहीं)
  var GMT_TYPED = false;       // user ने GMT ख़ुद लिखा → कभी अपने-आप न बदलो
  var GMT_AUTO_TEXT = '';      // हमने GMT-खाने में जो लिखा (इससे अलग मिले तो user का लिखा मानो)
  var SAVED_DST = 0;           // सहेजी कुंडली में जो DST था (पुरानी कुंडलियाँ बदलें नहीं)
  var DST_PICK = 'first';      // जो समय दो बार आया — 'first' (DST) या 'second' (मानक)
  var OFF_NOW = null;          // {gmt, dst, off, kind}
  var TZ_ERR = '';             // 'gap' = वह समय उस दिन नहीं आया
  function tzOf() { var el = $('fTz'); return el ? String(el.value || '').trim() : ''; }
  function setTz(name, auto) {
    var el = $('fTz'); if (!el) return;
    if (name !== undefined) el.value = name || '';
    if (auto) TZ_AUTO = true;
  }
  function defaultTzOfCountry() {
    var g = geoRowOf($('fCountry').value);
    if (g && g[4] >= 0 && GEO_TZ[g[4]]) return GEO_TZ[g[4]];
    return isIndia() ? 'Asia/Kolkata' : '';
  }
  function fillTzList() {
    var dl = $('tzDL'); if (!dl || dl.options.length) return;
    var html = '';
    for (var i = 0; i < GEO_TZ.length; i++) html += '<option value="' + esc(GEO_TZ[i]) + '"></option>';
    dl.innerHTML = html;
  }
  function dstText(dst) {
    var h = Math.round(dst * 60) / 60;
    if (h === 1) return L('1 घंटा', '1 hour');
    if (h === 0.5) return L('30 मिनट', '30 minutes');
    if (h === 2) return L('2 घंटे', '2 hours');
    return (Math.round(h * 100) / 100) + L(' घंटे', ' hours');
  }
  function tzNoteBox(kind) {
    var note = $('tzNote'); if (!note) return null;
    note.className = 'tznote' + (kind ? ' ' + kind : '');
    return note;
  }
  function applyTzOffset() {
    var note = tzNoteBox(''); if (!note) return true;
    OFF_NOW = null; TZ_ERR = '';
    note.innerHTML = ''; fillTzList();
    var hg0 = $('hGmt'); if (hg0) { hg0.textContent = ''; hg0.className = 'hint'; }
    var tz = tzOf();
    var d = vDate($('fDate').value), t = vTime($('fTime').value);
    var lon = vNum($('fLon').value);
    var iso = isoOfVal($('fCountry').value) || 'IN';
    var y = d ? +d.slice(-4) : 0;
    var place = String($('fPlace').value || '');
    var T = window.BNNTz;
    // (क) भारत — 01-01-1906 से पहले घड़ी स्थानीय (सूर्य) समय पर थी
    if (d && iso === 'IN' && y < 1906 && lon !== null) {
      var l = lmtOf(lon);
      if (GMT_AUTO) { $('fGmt').value = l.text; GMT_AUTO_TEXT = l.text; }
      OFF_NOW = { gmt: Math.round(Number(lon) / 15 * 60) / 60, dst: 0, off: Math.round(Number(lon) / 15 * 60), kind: 'lmt' };
      var hg = $('hGmt');
      if (hg && GMT_AUTO) {
        hg.textContent = L('1906 से पहले का जन्म — स्थानीय समय (LMT) ' + l.text + ' लगाया गया (देशांतर ' + Number(lon).toFixed(2) + '°); चाहें तो बदल सकते हैं।',
          'Birth before 1906 — local mean time (LMT) ' + l.text + ' filled in (longitude ' + Number(lon).toFixed(2) + '°); you may change it.');
        hg.className = 'hint lmt';
      }
      if (!GMT_AUTO) return true;               // हाथ से लिखा offset अछूता
      note.className = 'tznote lmt';
      note.innerHTML = L('1906 से पहले का जन्म — स्थानीय समय (LMT) <b>' + l.text + '</b> लगाया गया (देशांतर ' + Number(lon).toFixed(2) + '°); चाहें तो बदल सकते हैं।',
        'Birth before 1906 — local mean time (LMT) <b>' + l.text + '</b> filled in (longitude ' + Number(lon).toFixed(2) + '°); you may change it.');
      return true;
    }
    if (!GMT_AUTO) {                  // user ने GMT ख़ुद लिखा — कभी न बदलो
      var man = vGmt($('fGmt').value);
      if (man !== null) {
        OFF_NOW = { gmt: man, dst: 0, off: Math.round(man * 60), kind: 'manual' };
        note.className = 'tznote manual';
        note.innerHTML = L('GMT हाथ से भरा — <b>' + fmtOffsetHours(man) + '</b> (DST इसी में शामिल माना गया)', 'GMT typed by hand — <b>' + fmtOffsetHours(man) + '</b> (DST is taken as included)');
      }
      return true;
    }
    if (!tz || !T || !T.valid(tz)) {
      note.innerHTML = L('टाइम ज़ोन अपने-आप नहीं तय हो सका — नीचे GMT खाने में offset लिखें (DST उसी में जोड़ लें)।',
        'Time zone could not be set automatically — type the offset in the GMT box (include DST in it).');
      note.className = 'tznote warn';
      return true;
    }
    if (!d) {
      note.innerHTML = '<b>' + esc(tz) + '</b> · ' + L('जन्म की तारीख़ भरते ही offset अपने-आप तय होगा।', 'the offset is fixed as soon as the birth date is filled.');
      return true;
    }
    // समय नहीं भरा तो दोपहर 12:00 मानकर offset तय करो (वैसे भी दिन में offset नहीं बदलता;
    // घड़ी बदलने वाले दिन user समय भरते ही साफ़ चेतावनी पाएगा)
    var tm = t ? t.split(':') : ['12', '00', '00'];
    var info = T.wallInfo(y, +d.slice(3, 5), +d.slice(0, 2), +tm[0], +tm[1], +(tm[2] || 0), tz);
    if (t && info.kind === 'gap') {
      TZ_ERR = 'gap';
      note.className = 'tznote bad';
      note.innerHTML = L('⚠️ यह समय उस दिन <b>नहीं आया</b> — ' + esc(tz) + ' में उस रात घड़ी आगे बढ़ी थी। जन्म-समय जाँचें (या एक घंटा आगे/पीछे देखें)।',
        '⚠️ This time <b>did not exist</b> that day — the clock moved forward in ' + esc(tz) + '. Please check the birth time.');
      return false;
    }
    var off = info.off;
    var rep = !!(t && info.kind === 'repeat');
    if (rep) off = (DST_PICK === 'second') ? info.off2 : info.off;
    // LMT-युग: जिस तारीख़ का offset 15 मिनट का गुणज नहीं (यानी घड़ी अभी मानक नहीं थी)
    if (off % 15 !== 0 && lon !== null) {
      var l2 = lmtOf(lon);
      var m2 = Math.round(Number(lon) / 15 * 60);
      OFF_NOW = { gmt: m2 / 60, dst: 0, off: m2, kind: 'lmt' };
      if (GMT_AUTO) { $('fGmt').value = l2.text; GMT_AUTO_TEXT = l2.text; }
      var hg2 = $('hGmt');
      if (hg2) {
        hg2.textContent = L('उस समय उस देश में मानक समय नहीं था — स्थानीय समय (LMT) ' + l2.text + ' लगाया गया (देशांतर ' + Number(lon).toFixed(2) + '°); चाहें तो बदल सकते हैं।',
          'Standard time was not in use there then — local mean time (LMT) ' + l2.text + ' filled in (longitude ' + Number(lon).toFixed(2) + '°); you may change it.');
        hg2.className = 'hint lmt';
      }
      note.className = 'tznote lmt';
      note.innerHTML = L('उस समय उस देश में मानक समय नहीं था — स्थानीय समय (LMT) <b>' + l2.text + '</b> लगाया गया (देशांतर ' + Number(lon).toFixed(2) + '°); चाहें तो बदल सकते हैं।',
        'Standard time was not in use there then — local mean time (LMT) <b>' + l2.text + '</b> filled in (longitude ' + Number(lon).toFixed(2) + '°); you may change it.');
      return true;
    }
    var std = T.stdOffsetOfYear(tz, y);
    if (std === null || off < std) std = off;
    var dst = (off - std) / 60;
    OFF_NOW = { gmt: std / 60, dst: dst, off: off, kind: 'ok' };
    if (GMT_AUTO) { $('fGmt').value = T.fmt(std); GMT_AUTO_TEXT = T.fmt(std); }
    var line = '<b>' + esc(tz) + '</b> · ' + T.fmt(off);
    if (dst > 0) {
      line += ' — ' + L(T.fmt(std) + ' मानक + ' + dstText(dst) + ' DST = ' + T.fmt(off) + ' (अपने-आप)',
        T.fmt(std) + ' standard + ' + dstText(dst) + ' DST = ' + T.fmt(off) + ' (automatic)');
    } else {
      line += ' · ' + L('DST लागू नहीं', 'no DST');
    }
    var extra = '';
    if (iso === 'IN' && off === 390 && y >= 1942 && y <= 1945) extra += '<span class="tzx">' + L('युद्ध-काल का समय +06:30 (अपने-आप)', 'War-time clock +06:30 (automatic)') + '</span>';
    var isBom = /mumbai|bombay|मुंबई|बॉम्बे/i.test(place), isCal = /kolkata|calcutta|कोलकाता|कलकत्ता/i.test(place);
    var hgB = $('hGmt');
    if (iso === 'IN' && isBom && y >= 1906 && y <= 1955) {
      var tb = L('उस समय बॉम्बे-समय (+04:51) चलता था — जानकारी के लिए (ऐप offset अपने-आप नहीं बदलता)।', 'Bombay Time (+04:51) was in use then — for information (the app does not change the offset by itself).');
      extra += '<span class="tzx">' + tb + '</span>';
      if (hgB) { hgB.textContent = tb; hgB.className = 'hint lmt'; }
    } else if (iso === 'IN' && isCal && y >= 1906 && y <= 1948) {
      var tc = L('उस समय कलकत्ता-समय (+05:53:20) चलता था — जानकारी के लिए (ऐप offset अपने-आप नहीं बदलता)।', 'Calcutta Time (+05:53:20) was in use then — for information (the app does not change the offset by itself).');
      extra += '<span class="tzx">' + tc + '</span>';
      if (hgB) { hgB.textContent = tc; hgB.className = 'hint lmt'; }
    }
    if (y && y < 1970 && ['IN', 'NP', 'LK'].indexOf(iso) < 0) extra += '<span class="tzx">' + L('1970 से पहले — पुरानी घड़ी का हिसाब कुछ देशों में अधूरा है, offset एक बार जाँच लें।', 'Before 1970 — old clock history is incomplete for some countries; please check the offset once.') + '</span>';
    if (rep) {
      extra += '<span class="tzpick">' + L('यह समय उस दिन दो बार आया —', 'This time came twice that day —') + ' '
        + '<button type="button" class="tzb' + (DST_PICK === 'first' ? ' on' : '') + '" data-pick="first">' + L('पहली बार (DST)', 'first (DST)') + '</button>'
        + '<button type="button" class="tzb' + (DST_PICK === 'second' ? ' on' : '') + '" data-pick="second">' + L('दूसरी बार (मानक)', 'second (standard)') + '</button></span>';
    }
    note.innerHTML = line + extra;
    return true;
  }
  // पुराना नाम — बाक़ी जगहों से अभी भी बुलाया जाता है
  function maybeLmt() { return applyTzOffset(); }
  function gather() {
    var errs = []; clearErr();
    // 1.0.4 / टास्क 02: offset पहले ताज़ा करो — तभी नीचे की जाँचें अपने संदेश लिख सकें
    var dst = 0, tzUse = '';
    // GMT-खाने में जो हमने नहीं लिखा, वह user का लिखा है (चाहे उसने event न भेजा हो)
    var gmtField = String($('fGmt').value || '').trim();
    if (GMT_AUTO && gmtField !== GMT_AUTO_TEXT) { GMT_AUTO = false; GMT_TYPED = true; SAVED_DST = 0; }
    applyTzOffset();
    var gapErr = (TZ_ERR === 'gap');
    // राउंड 65 / टास्क 09-घ: अधूरा मान (जैसे 14:4 या 04-11-1YYY) कभी गणना तक न पहुँचे
    if ($('fDate').__mask) $('fDate').__mask.commit({ requireFull: true });
    if ($('fTime').__mask) $('fTime').__mask.commit({ requireFull: true });
    var date = vDate($('fDate').value);
    var dInc = $('fDate').__mask && $('fDate').__mask.incomplete();   // टास्क 09-घ
    if (!date) {
      errs.push(L('जन्म तिथि', 'Date of Birth')); $('fDate').classList.add('err');
      // खाना भरा हुआ पर तारीख़ अनहोनी है (31-02 आदि) — तब साफ़ बात लिखो
      var shaped = isDateShaped($('fDate').value);
      if (!dInc) $('hDate').textContent = shaped
        ? L('यह तारीख़ नहीं होती — महीने में उतने दिन नहीं हैं (जैसे 31-02 नहीं होता)। तारीख़ जाँचें।', 'That date does not exist (e.g. 31-02). Please check the date.')
        : L('दिन-महीना-साल भरें — जैसे 18-06-1995', 'Fill DD-MM-YYYY — e.g. 18-06-1995');
      $('hDate').className = 'hint err';
    }
    var time = vTime($('fTime').value);
    var tInc = $('fTime').__mask && $('fTime').__mask.incomplete();
    if (!time) { errs.push(L('जन्म समय', 'Time of Birth')); $('fTime').classList.add('err'); if (!tInc) $('hTime').textContent = L('घंटा:मिनट भरें (सेकंड वैकल्पिक) — जैसे 14:47 या 14:47:32', 'Fill HH:MM (seconds optional) — e.g. 14:47 or 14:47:32'); $('hTime').className = 'hint err'; }
    var lat = vNum($('fLat').value);
    if (lat === null || lat < -90 || lat > 90) { errs.push(L('अक्षांश', 'Latitude')); $('fLat').classList.add('err'); }
    var lon = vNum($('fLon').value);
    if (lon === null || lon < -180 || lon > 180) { errs.push(L('देशांतर', 'Longitude')); $('fLon').classList.add('err'); }
    var gmt = vGmt($('fGmt').value);
    if (gmt === null) {
      errs.push('GMT'); $('fGmt').classList.add('err');
      var hG = $('hGmt');
      if (hG) { hG.textContent = L('GMT ऐसे लिखें: +05:30 या +05:31:57 (या सादा 5.5) — घंटा 0–14, मिनट/सेकंड 0–59', 'Write GMT like +05:30 or +05:31:57 (or plain 5.5) — hours 0–14, minutes/seconds 0–59'); hG.className = 'hint err'; }
    }
    // ---------- 1.0.4 / टास्क 02: offset टाइम-ज़ोन से ----------
    // GMT_AUTO = हमने भरा (टाइम-ज़ोन से) · false = user ने ख़ुद लिखा → वही रहेगा, DST उसी में माना जाएगा
    if (gapErr) {
      errs.push(L('जन्म समय', 'Time of Birth')); $('fTime').classList.add('err');
    }
    if (GMT_AUTO && OFF_NOW) {
      gmt = Math.round(OFF_NOW.gmt * 3600) / 3600;
      dst = Math.round(OFF_NOW.dst * 3600) / 3600;
      tzUse = tzOf();
    } else {
      gmt = (gmt === null) ? 5.5 : Math.round(gmt * 3600) / 3600;   // सेकंड तक साफ़
      dst = GMT_TYPED ? 0 : SAVED_DST;   // सहेजी कुंडली का DST ज्यों का त्यों
    }
    var placeRaw = $('fPlace').value.trim();
    if (!placeRaw) { errs.push(L('जन्म स्थान', 'Birth Place')); $('fPlace').classList.add('err'); }
    var placeHI = placeRaw, placeEN = placeRaw;
    var curList = currentPlaces();
    for (var pi = 0; pi < curList.length; pi++) { if (curList[pi].en === placeRaw || curList[pi].n === placeRaw) { placeHI = curList[pi].n; placeEN = curList[pi].en; break; } }
    // राउंड 64 / चरण 3: लिंग का कोई default नहीं — engine में gender से ग्रह-क्रम बदलता है
    // (ORDER_M / ORDER_F), इसलिए गलत default ख़तरनाक था।
    var gender = null;
    var gs = document.getElementsByName('gender');
    for (var j = 0; j < gs.length; j++) if (gs[j].checked) gender = gs[j].value;
    if (!gender) errs.push(L('कृपया पुरुष या स्त्री चुनें', 'Please choose Male or Female'));
    var countryEN = $('fCountry').value || 'India';
    var isInd = (countryEN === 'India');
    var stSel = $('fState'), stTxt = $('fStateTxt');
    var stVal = (stSel && !stSel.disabled && !stSel.hidden) ? String(stSel.value || '') : '';
    var freeTxt = (stTxt && !stTxt.hidden) ? String(stTxt.value || '').trim() : '';
    var stateENv;
    if (isInd) stateENv = stVal;
    else if (stVal === '__other__' || (!stVal && freeTxt)) stateENv = freeTxt;   // ख़ुद लिखा
    else stateENv = stVal;                     // सूची से · खाना बंद → '' (भारत का राज्य कभी नहीं)
    // सुरक्षा-जाल: भारत से बाहर कोई भारतीय राज्य नाम किसी भी हालत में न जाए
    if (!isInd && stateENv) {
      for (var si = 0; si < STATES.length; si++) if (STATES[si][0] === stateENv) { stateENv = ''; break; }
    }
    var rec = {
      name: $('fName').value.trim(), group: $('fGroup').value || state.groups[0], gender: gender,
      mobile: $('fMobile').value.trim(), date: date || $('fDate').value.trim(), time: time || $('fTime').value.trim(),
      country: hiOfEn(COUNTRIES, countryEN), countryEN: countryEN,
      state: isInd ? hiOfEn(STATES, stateENv) : stateENv, stateEN: stateENv, place: placeHI, placeEN: placeEN,
      lat: lat, lon: lon, gmt: gmt, gmtText: fmtOffsetHours(gmt), dst: dst
    };
    if (tzUse) {                     // टाइम-ज़ोन सिर्फ़ तब सहेजें जब offset उसी से बना हो
      rec.tz = tzUse;
      if (DST_PICK === 'second') rec.dstPick = 'second';
    }
    var fam = famName($('fFamily').value); if (fam) rec.family = fam;   // ख़ाली हो तो खाना ही नहीं
    return { rec: rec, errs: errs };
  }

  // खुले रिकॉर्ड का "व्यक्ति" बदला या नहीं — नाम या जन्म-विवरण (तारीख़/समय/स्थान/लिंग)
  // अलग हो तो यह दूसरा व्यक्ति है; सिर्फ़ group/मोबाइल बदलना "सुधार" है।
  function identityChanged(oldR, rec) {
    if (!oldR) return false;
    var g1 = String(oldR.gender || 'पुरुष'), g2 = String(rec.gender || 'पुरुष');
    return String(oldR.name || '').trim() !== String(rec.name || '').trim()
      || String(oldR.date || '') !== String(rec.date || '')
      || String(oldR.time || '') !== String(rec.time || '')
      || String(oldR.placeEN || oldR.place || '') !== String(rec.placeEN || rec.place || '')
      || Number(oldR.lat) !== Number(rec.lat) || Number(oldR.lon) !== Number(rec.lon)
      || Number(oldR.gmt) !== Number(rec.gmt) || Number(oldR.dst || 0) !== Number(rec.dst || 0)
      || g1 !== g2;
  }
  // पूछने वाली खिड़की: "बदलें" या "नई कुंडली" (default = नई कुंडली)
  function askOverwrite(oldName, done) {
    var old = document.getElementById('owModal'); if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'owModal';
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(20,24,32,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
    wrap.innerHTML = '<div style="background:#faf6ee;border:2px solid #d97706;border-radius:14px;max-width:560px;padding:20px 22px;box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:inherit">' +
      '<div style="font-size:18px;font-weight:800;color:#7a4a18;margin-bottom:8px">' + L('यह कुंडली बदलें या नई सहेजें?', 'Replace this kundli or save as new?') + '</div>' +
      '<div style="font-size:14.5px;color:#3f3627;line-height:1.65;margin-bottom:16px">' +
      L('इसमें नाम या जन्म-विवरण बदला हुआ है। <b>' + esc(oldName || 'पुरानी') + '</b> की कुंडली बदलें, या इसे <b>नई कुंडली</b> के रूप में सहेजें?',
        'The name or birth details have changed. Replace <b>' + esc(oldName || 'the old') + '</b> kundli, or save this as a <b>new</b> kundli?') + '</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button id="owNew" class="btn" style="height:40px;background:#d97706;color:#fff;border-color:#d97706;font-weight:800">' + L('नई कुंडली सहेजें', 'Save as new') + '</button>' +
      '<button id="owReplace" class="btn" style="height:40px">' + L('पुरानी बदलें', 'Replace old') + '</button>' +
      '<button id="owCancel" class="btn" style="height:40px;margin-left:auto">' + L('रद्द', 'Cancel') + '</button>' +
      '</div></div>';
    document.body.appendChild(wrap);
    var close = function () { wrap.remove(); };
    var first = wrap.querySelector('#owNew');
    wrap.querySelector('#owNew').onclick = function () { close(); done('new'); };
    wrap.querySelector('#owReplace').onclick = function () { close(); done('replace'); };
    wrap.querySelector('#owCancel').onclick = function () { close(); done('cancel'); };
    wrap.addEventListener('click', function (e) { if (e.target === wrap) { close(); done('cancel'); } });
    setTimeout(function () { try { first.focus(); } catch (e) {} }, 30);
  }

  async function saveKundli(silent) {
    var g = gather();
    if (g.errs.length) { toast(L('कृपया पहले ठीक करें: ', 'Please fix first: ') + g.errs.join(' · ')); return null; }
    var rec = g.rec;
    var oldR = null;
    if (currentId) { for (var k = 0; k < state.records.length; k++) if (state.records[k].id === currentId) oldR = state.records[k]; }
    var mode = 'new';
    if (oldR && identityChanged(oldR, rec)) {
      mode = await new Promise(function (res) { askOverwrite(oldR.name, res); });
      if (mode === 'cancel') return null;      // कुछ नहीं बदला
    } else if (oldR) {
      mode = 'replace';                         // कुछ बदला ही नहीं (या केवल group/मोबाइल) → वही रिकॉर्ड
    }
    var isNew = (mode !== 'replace') || !oldR;
    if (!isNew) {
      rec.id = currentId; rec.ref = oldR.ref;
      for (var i = 0; i < state.records.length; i++) if (state.records[i].id === currentId) { state.records[i] = rec; break; }
    } else {
      rec.id = Date.now(); rec.ref = state.nextRef; state.nextRef++;
      state.records.push(rec); currentId = rec.id;
    }
    saveState();
    refreshFormTitle();
    $('fRef').value = isNew ? state.nextRef : rec.ref;
    renderList(); renderFamilies(rec.family || '');
    FORM_SIG = formSig(); renderTabs();
    if (!silent) toast(L('✅ सहेज दिया — संदर्भ क्रमांक ', '✅ Saved — Ref No. ') + rec.ref);
    return rec;
  }

  function newKundli() {
    currentId = null;
    $('fName').value = ''; $('fMobile').value = '';
    $('fDate').value = ''; $('fTime').value = '';
    if ($('fDate').__dtRefresh) $('fDate').__dtRefresh();
    if ($('fTime').__dtRefresh) $('fTime').__dtRefresh();   // kl-02: खाली खाने पर ढाँचा फिर दिखे
    $('fCountry').value = 'India'; rebuildStates('Maharashtra'); $('fPlace').value = ''; hideSugg();
    $('fLat').value = ''; $('fLon').value = ''; $('fGmt').value = 5.5; GMT_AUTO_TEXT = '5.5';
    setTz(defaultTzOfCountry(), true); OFF_NOW = null; TZ_ERR = ''; DST_PICK = 'first';
    if ($('tzNote')) { $('tzNote').className = 'tznote'; $('tzNote').innerHTML = ''; }
    GMT_AUTO = true; GMT_TYPED = false; SAVED_DST = 0;
    applyDefaultPlace();
    var gs = document.getElementsByName('gender');
    for (var j = 0; j < gs.length; j++) gs[j].checked = false;   // चरण 3: पहले से कुछ चुना न हो
    renderGroups(); renderFamilies('');
    $('fRef').value = state.nextRef;
    refreshFormTitle();
    clearErr(); updateHour12(); updateFormOk(); renderList();
    FORM_SIG = formSig();
    toast(L('नई कुंडली — अगला संदर्भ क्रमांक ', 'New kundli — next Ref No. ') + state.nextRef);
  }

  // राउंड 59: अपना confirm-modal (Electron में window.confirm कई हालतों में false लौटा देता है)
  function uiConfirm(msg, okText) {
    return new Promise(function (resolve) {
      var old = document.getElementById('cnfModal'); if (old) old.remove();
      var w = document.createElement('div');
      w.id = 'cnfModal';
      w.style.cssText = 'position:fixed;inset:0;background:rgba(20,24,32,.55);display:flex;align-items:center;justify-content:center;z-index:10001';
      var box = document.createElement('div');
      box.style.cssText = 'background:#faf6ee;border:2px solid #d97706;border-radius:14px;max-width:460px;padding:20px 22px;box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:inherit';
      var txt = document.createElement('div');
      txt.id = 'cnfMsg';
      txt.style.cssText = 'font-size:15.5px;font-weight:700;color:#5b3a12;line-height:1.55';
      txt.textContent = msg;
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;margin-top:16px';
      var no = document.createElement('button');
      no.className = 'btn'; no.style.height = '36px'; no.textContent = L('रद्द', 'Cancel');
      var yes = document.createElement('button');
      yes.className = 'btn'; yes.style.cssText = 'height:36px;background:#b91c1c;border-color:#b91c1c;color:#fff;font-weight:800';
      yes.textContent = okText || L('हाँ, मिटाएँ', 'Yes, delete');
      row.appendChild(no); row.appendChild(yes);
      box.appendChild(txt); box.appendChild(row); w.appendChild(box); document.body.appendChild(w);
      var done = function (v) { w.remove(); resolve(v); };
      yes.onclick = function () { done(true); };
      no.onclick = function () { done(false); };
      w.addEventListener('click', function (e) { if (e.target === w) done(false); });
    });
  }

  function deleteKundli() {
    if (!currentId) { toast(L('पहले सूची से कोई कुंडली खोलें, फिर मिटाएँ', 'First open a kundli from the list, then Delete')); return; }
    var r = null;
    for (var i = 0; i < state.records.length; i++) if (state.records[i].id === currentId) r = state.records[i];
    if (!r) return;
    var dtag = L('संदर्भ ', 'Ref ') + r.ref + (r.name ? ' (' + r.name + ')' : '');
    uiConfirm(dtag + L(' मिटानी है?', ' — delete?')).then(function (ok) {
      if (!ok) return;
      state.records = state.records.filter(function (x) { return x.id !== currentId; });
      var gone = currentId;
      currentId = null; saveState(); newKundli(); tabForget(gone);
      toast(L('🗑 मिटा दिया', '🗑 Deleted'));
    });
  }

  function download(name, text) {
    var a = document.createElement('a');
    a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(text);
    a.download = name; a.click();
  }

  // ---------- परिणाम दृश्य (कुंडली देखें) ----------
  var RESULT = null, RESULT_REC = null;
  var RMODE = 'AP', RCHART = 'north', RBHAVA_TAB = '159', RPLANET_TAB = '1579', RDASHA_TAB = 'maha';
  // राउंड 64 (चरण 4): गोचर मोड अलग स्थिति है — RMODE (BP/AP) जैसा रहता है।
  var RTRANSIT = false;
  function curT() { return (RTRANSIT && RESULT && RESULT.trTables) ? RESULT.trTables : RESULT; }
  var RST = null;
  var HI = { sun: 'सूर्य', moon: 'चंद्र', mars: 'मंगल', mercury: 'बुध', jupiter: 'गुरु', venus: 'शुक्र', saturn: 'शनि', rahu: 'राहु', ketu: 'केतु' };
  // संस्करण — version.js से (एक ही स्थिरांक); न मिले तो सिर्फ़ नाम
  var APP_VER = (window.BNNSemver && window.BNNSemver.appVersion) ? window.BNNSemver.appVersion : '';
  var APP_LABEL = 'BNN Shakti' + (APP_VER ? ' ' + APP_VER : '');
  // राउंड 67 / टास्क 12: build की तारीख़ — build करते समय index.html के meta से आती है
  // (make-web.mjs / prepare.mjs build/version.json की date भरते हैं)। न मिले → केवल संस्करण।
  var BUILD_DATE = ((document.querySelector('meta[name="bnn-build-date"]') || {}).content || '').trim();
  function renderVersionBits() {
    var b = $('appVerBadge');
    if (b) { b.textContent = APP_VER ? 'v' + APP_VER : ''; b.hidden = !APP_VER; }
    var v = $('brandVer');
    // 1.0.4: build की तारीख़ dd-mm-yyyy में (पहले yyyy-mm-dd दिखती थी)
    var bd = String(BUILD_DATE || '');
    var bm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(bd);
    if (bm) bd = bm[3] + '-' + bm[2] + '-' + bm[1];
    if (v) v.textContent = APP_VER ? (L('संस्करण ', 'Version ') + APP_VER + (bd ? ' · ' + bd : '')) : '';
  }
  var SHORT = { sun: 'SUN', moon: 'MOO', mars: 'MAR', mercury: 'MER', jupiter: 'JUP', venus: 'VEN', saturn: 'SAT', rahu: 'RAH', ketu: 'KET' }; // राउंड 11: बड़े code (website जैसे)
  var RASHIS = ['मेष', 'वृष', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन'];
  var RASHIS_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  var PLANET_EN = { sun: 'Sun', moon: 'Moon', mars: 'Mars', mercury: 'Mercury', jupiter: 'Jupiter', venus: 'Venus', saturn: 'Saturn', rahu: 'Rahu', ketu: 'Ketu' };
  function rashiName(i) { return LANG === 'en' ? (RASHIS_EN[i] || RASHIS[i]) : RASHIS[i]; }
  function planetName(k) { return LANG === 'en' ? (PLANET_EN[k] || k) : (HI[k] || k); }
  function genderName(g) { if (!g) return ''; return LANG === 'en' ? (g === 'स्त्री' ? 'Female' : 'Male') : g; }
  function recPlace(r) {
    if (LANG !== 'en') return r.place || r.placeEN || '';
    if (r.placeEN) return r.placeEN;
    for (var i = 0; i < PLACES.length; i++) if (PLACES[i].n === r.place) return PLACES[i].en;
    if (PLACE_EN[r.place]) return PLACE_EN[r.place];
    return r.place || '';
  }
  function recState(r) {
    if (LANG !== 'en') return r.state || r.stateEN || '';
    return r.stateEN || enOfHiP(STATES, r.state) || r.state || '';
  }
  var COLORS = { sun: '#1d4ed8', moon: '#1d4ed8', jupiter: '#1d4ed8', venus: '#1d4ed8', mars: '#15803d', mercury: '#15803d', saturn: '#c2410c', rahu: '#c2410c', ketu: '#db2777' };
  var BHAVA_TH = { 159: '1-5-9 में ग्रह||Planets in 1-5-9', 1579: '1-5-7-9 में ग्रह||Planets in 1-5-7-9', brsss: 'BRSSS चक्र||BRSSS Cycle', special: 'SPECIAL — स्वामी · बैठे ग्रह||SPECIAL — Lord · Sitting' };
  var PLANET_TH = { 1579: '1-5-7-9 संयोजन||1-5-7-9 Combination', 159: '1-5-9 संयोजन||1-5-9 Combination', special: 'SPECIAL — स्वामी · देता · तारा||SPECIAL — Lord · Gives · Star', r311: '3-11 संबंध (60° ±3°)||3-11 Link (60° ±3°)', prsss: 'PRSSS चक्र||PRSSS Cycle' };
  var DASHA_TH = { maha: 'महादशा||Mahadasha', bhukthi: 'भुक्ति||Bhukti', andhiram: 'अंतर||Antar' };

  function pad2(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function fmtDeg(d) { var g = Math.floor(d), m = Math.round((d - g) * 60); if (m === 60) { g++; m = 0; } return pad2(g) + '.' + pad2(m); }
  function fmtISO(iso) { if (!iso) return '—'; var p = String(iso).split('-'); return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : iso; }
  function ageFrom(ds) { var m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(ds || ''); if (!m) return ''; var b = new Date(+m[3], +m[2] - 1, +m[1]); var n = new Date(); var a = n.getFullYear() - b.getFullYear(); var mm = n.getMonth() - b.getMonth(); if (mm < 0 || (mm === 0 && n.getDate() < b.getDate())) a--; return a; }
  function chainText(ch) { if (ch == null) return '—'; if (Array.isArray(ch)) return ch.join(' · '); if (typeof ch === 'object') { try { return Object.keys(ch).map(function (k) { var v = ch[k]; return Array.isArray(v) ? v.join(' · ') : String(v); }).join(' · '); } catch (e) { return '—'; } } return String(ch); }
  // पाठ 24 सूत्र 6 (Vas22, 12-11-2026; पक्का — ex 16-07-1996 Nagpur: VEN = MAR, JUP#·15 हरा;
  // RAH = MAR4, JUP#·0 हरा): PLANET तालिका में वक्री मंगल/बुध/गुरु/शुक्र सदस्य 20% से कम (0% तक) हो तब भी हरा।
  // AP में कुर्सी की चाल (परिवर्तन-जोड़ी में साथी ग्रह की जन्म-चाल)। राहु-केतु, दृष्टि-बिंदु और BHAVA तालिका पर नहीं।
  var VAKRI_HARA = { mars: 1, mercury: 1, jupiter: 1, venus: 1 };
  function vakriMember(e, mode) {
    if (!mode || !e || e.type !== 'planet' || !VAKRI_HARA[e.key] || !RESULT || !RESULT.bnn) return false;
    var k = e.key;
    if (mode === 'AP') (RESULT.exchanges || []).forEach(function (p) { if (p[0] === e.key) k = p[1]; else if (p[1] === e.key) k = p[0]; });
    var r = false;
    RESULT.bnn.planets.forEach(function (p) { if (p.key === k) r = !!p.retro; });
    return r;
  }
  function entTd(e, idx, map, pmode) {
    if (!e) return '<td class="entc"></td>';
    var cls = idx === 0 ? 'b' : (((e.type === 'planet' && e.key === 'saturn') || vakriMember(e, pmode)) ? 'g' : (e.percent >= 20 ? 'g' : 'o'));
    var txt;
    if (e.type === 'aspect') {
      var lbl = String(e.label || '');
      var m = /^([A-Z]+)(\d+)$/.exec(lbl);
      txt = (m ? m[1] + '<span class="drishti-digit">' + m[2] + '</span>' : esc(lbl)) + ' · ' + Math.round(e.percent);
    } else {
      txt = (map ? tCode(e.key, map) : pCode(e.key)) + ' · ' + Math.round(e.percent);
    }
    var pl = (e.type === 'planet' && e.key) ? ' data-pl="' + e.key + '"' : '';
    return '<td class="entc ce' + cls + '"' + pl + '>' + txt + '</td>';
  }
  function pCode(k) {
    var np = null;
    RESULT.bnn.planets.forEach(function (p) { if (p.key === k) np = p; });
    return (SHORT[k] || k) + (((np && np.retro) && k !== 'rahu' && k !== 'ketu') ? '#' : '');
  }
  // राउंड 64 / भाग B: जिन तालिकाओं के सदस्य गोचर-ग्रह हैं, वहाँ '#' गोचर-वक्री से लगे।
  function trRetro() {
    var m = {};
    if (RESULT && RESULT.transit && RESULT.transit.planets) {
      RESULT.transit.planets.forEach(function (p) { m[p.key] = !!p.retro; });
    }
    return m;
  }
  function tCode(k, map) {
    var r = (map || trRetro())[k];
    return (SHORT[k] || k) + ((r && k !== 'rahu' && k !== 'ketu') ? '#' : '');
  }
  function codeFor(k, useTr, map) { return useTr ? tCode(k, map) : pCode(k); }
  // प्रिंट/PDF हमेशा NATAL — इसलिए वहाँ यही (जन्म का कोड + जन्म का अंक) लगता है,
  // गोचर मोड चालू हो तब भी (भाग E)।
  function pLabNat(k) {
    var s = pCode(k);
    var lb = RESULT && RESULT.labels && RESULT.labels[RMODE];
    if (lb && lb[k] != null) s += '-' + lb[k];
    return s;
  }
  // प्रिंट में ग्रह SPECIAL की पंक्ति-नाम हमेशा NATAL वाला (भाग E) — तीन हिस्सों वाला
  function pSpecLabNat(k) {
    var sp = RESULT && RESULT.tables.special && RESULT.tables.special[RMODE];
    var sits = (sp && sp.rows && sp.rows[k]) ? sp.rows[k].sitsAt : null;
    var s = pCode(k);
    if (sits != null) s += '-' + sits;
    var lb = RESULT && RESULT.labels && RESULT.labels[RMODE];
    if (lb && lb[k] != null) s += '-' + lb[k];
    return s;
  }
  // भाग B (राउंड 64): पंक्ति का नाम = कोड + '#' + '-' + भाव-बिंदु अंक (website जैसा)।
  // पुराना engine (labels नहीं) हो तो बिना अंक के, पहले जैसा।
  function pCodeFor(k) {
    if (RTRANSIT && RESULT && RESULT.transit) {
      // गोचर मोड: कोड + '#' गोचर-वक्री से (राहु-केतु पर '#' नहीं)
      var tp = null;
      RESULT.transit.planets.forEach(function (p) { if (p.key === k) tp = p; });
      return (SHORT[k] || k) + ((tp && tp.retro && k !== 'rahu' && k !== 'ketu') ? '#' : '');
    }
    return pCode(k);
  }
  function pLab(k) {
    var s = pCodeFor(k);
    var src = curT();
    var lb = src && src.labels && src.labels[RMODE];
    if (lb && lb[k] != null) s += '-' + lb[k];
    return s;
  }
  // ग्रह SPECIAL की पंक्ति: कोड + '#' + '-' + बैठा भाव + '-' + भाव-बिंदु अंक (सर: JUP#-3-15)
  function pSpecLab(k) {
    var T = curT();
    var sp = T && T.tables && T.tables.special && T.tables.special[RMODE];
    var sits = (sp && sp.rows && sp.rows[k]) ? sp.rows[k].sitsAt : null;
    var s = pCodeFor(k);
    if (sits != null) s += '-' + sits;
    var lb = T && T.labels && T.labels[RMODE];
    if (lb && lb[k] != null) s += '-' + lb[k];
    return s;
  }
  // LORD / फलदाता (Director) और STAR कॉलम बिना '#' रहते हैं
  function pNoHash(k) { return SHORT[k] || k; }
  function setTabs(id, val) { var el = $(id); if (!el) return; var t = el.querySelectorAll('.tab'); for (var i = 0; i < t.length; i++) { t[i].classList.toggle('on', t[i].dataset.t === val); } }
  function showView(which) {
    if (TAB && !$('viewResult').hidden) TAB.scroll = resScroll();   // tab पर लौटें तो वहीं से
    document.querySelector('.shell').hidden = (which !== 'form');
    $('viewResult').hidden = (which !== 'result');
    try { document.dispatchEvent(new Event('bnn:skel')); } catch (e) {}   // तारीख़-खानों का ढाँचा फिर बैठाओ
    // कुंडली खुलते ही page ऊपर-से (पूरी view) दिखे — user request 2026-10-16
    if (which === 'result') { try { window.scrollTo(0, 0); } catch (e) {} }
    renderTabs();
  }
  function setModeTabs() {
    $('tabAp').classList.toggle('on', RMODE === 'AP');
    $('tabBp').classList.toggle('on', RMODE === 'BP');
    if ($('tabTr')) { $('tabTr').classList.toggle('on', RTRANSIT); $('tabTr').classList.toggle('blink', RTRANSIT); }
    if ($('btnTransitMode')) $('btnTransitMode').classList.toggle('on', RTRANSIT);
    if ($('rKindA')) $('rKindA').textContent = RTRANSIT ? 'TRANSIT' : 'NATAL';
    if ($('rKindB')) $('rKindB').textContent = RTRANSIT ? 'TRANSIT' : 'NATAL';
  }
  // चरण 4.3: गोचर-चार्ट मोड चालू/बंद — बंद होते ही सब NATAL पर लौटता है
  function setTransitMode(on) {
    if (!RESULT) return;
    if (on && $('gocharTime').__mask) { if (!$('gocharTime').__mask.commit({ requireFull: true })) return; }
    on = !!on;
    if (RTRANSIT === on) return;
    RTRANSIT = on;
    setModeTabs();
    if (RTRANSIT) {
      var w = parseWallInput($('gocharTime').value);
      if (w) computeTransitAt(w, { keepField: true });
      else if (RESULT.trTables) { renderBhava(); renderPlanet(); }
    } else {
      renderBhava(); renderPlanet();
    }
  }

  function renderParivartan() {
    // राउंड 66 / टास्क 10-घ: छोटी गोली की जगह बड़ी आयताकार पेटी (शीर्षक + गाढ़े नाम)
    var box = $('rParivartan'), pane = $('pPariv');
    if (!box) return;
    box.hidden = false;
    if (pane) pane.classList.toggle('on', !!(RESULT.exchanges && RESULT.exchanges.length));
    if (!RESULT.exchanges.length) { box.textContent = '—'; return; }
    // दो परिवर्तन हों तो दो पंक्तियाँ
    box.innerHTML = RESULT.exchanges.map(function (p) {
      return esc(planetName(p[0]) + ' ⇄ ' + planetName(p[1]));
    }).join('<br>');
  }
  // ---------- राउंड 37 (user 19-10-2026): ग्रह पर mouse → उसके फल-भावों तक उसी रंग की पतली तीर-रेखाएँ ----------
  var HOV_NS = 'http://www.w3.org/2000/svg';
  function hovClear() {
    var box = $('rChart'); if (!box) return;
    var o = box.querySelector('svg.hovln'); if (o && o.parentNode) o.parentNode.removeChild(o);
    var hot = box.querySelectorAll('.bhhot');
    for (var i = 0; i < hot.length; i++) hot[i].classList.remove('bhhot');
  }
  function hovHouses(key) {          // SPECIAL तालिका वाला ही नियम: जहाँ बैठा + जिनका फल देता
    var sp = RESULT && RESULT.tables && RESULT.tables.special && RESULT.tables.special[RMODE];
    var row = sp && sp.rows ? sp.rows[key] : null;
    if (!row) return [];
    var out = [];
    if (row.sitsAt != null) out.push(+row.sitsAt);
    (row.gives || []).forEach(function (h) { h = +h; if (isFinite(h) && out.indexOf(h) < 0) out.push(h); });
    return out;
  }
  // सुधार-राउंड 45: box हमेशा तीर की उलटी दिशा में — तीर/भाव-अंक न ढके
  function tipSide(el, key) {
    var box = $('rChart');
    if (!box || !el.closest || !el.closest('#rChart')) return 'left';
    var hs = hovHouses(key); if (!hs.length) return 'left';
    var sx = 0, sy = 0, n = 0;
    var labels = box.querySelectorAll('[data-bh]');
    for (var i = 0; i < labels.length; i++) {
      var h = +labels[i].getAttribute('data-bh');
      if (hs.indexOf(h) < 0) continue;
      var r = labels[i].getBoundingClientRect();
      sx += r.left + r.width / 2; sy += r.top + r.height / 2; n++;
    }
    if (!n) return 'left';
    var er = el.getBoundingClientRect();
    var dx = (sx / n) - (er.left + er.width / 2), dy = (sy / n) - (er.top + er.height / 2);
    if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'right' : 'left';
    return dy < 0 ? 'down' : 'up';
  }
  // तीर (23-12-2026): दूसरे भाव तक सीधी रेखा; अपने भाव के लिए ग्रह से निकलता छोटा तीर, उसी भाव की ख़ाली जगह में
  var HOV_PTS = [];                 // बने हुए तीरों के बिंदु (चार्ट-svg के px में) — टिप इनसे बचती है
  function hovRect(el, sr, padX, insetY) {
    var r = el.getBoundingClientRect(), iy = r.height * insetY;
    return { l: r.left - sr.left - padX, r: r.right - sr.left + padX, t: r.top - sr.top + iy, b: r.bottom - sr.top - iy };
  }
  function hovDist(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }
  function hovRectDist(x, y, R) {
    var dx = Math.max(R.l - x, 0, x - R.r), dy = Math.max(R.t - y, 0, y - R.b);
    return Math.sqrt(dx * dx + dy * dy);
  }
  function hovSegDist(x, y, g) {
    var vx = g[1][0] - g[0][0], vy = g[1][1] - g[0][1], L = vx * vx + vy * vy;
    var t = L ? Math.max(0, Math.min(1, ((x - g[0][0]) * vx + (y - g[0][1]) * vy) / L)) : 0;
    vx = x - g[0][0] - vx * t; vy = y - g[0][1] - vy * t;
    return Math.sqrt(vx * vx + vy * vy);
  }
  // भाव के खानों की दिखने वाली रेखाएँ, px में (बीच के नाम-बक्से के पीछे छिपा हिस्सा छोड़कर)
  function hovCells(svg, sr) {
    var M = svg.getScreenCTM(), segs = [], out = [];
    if (!M) return out;
    [].forEach.call(svg.querySelectorAll('rect,line,polygon'), function (e) {
      function n(k) { return +e.getAttribute(k) || 0; }
      var v, i;
      if (e.tagName === 'line') v = [[n('x1'), n('y1')], [n('x2'), n('y2')]];
      else if (e.tagName === 'polygon') {
        v = (e.getAttribute('points') || '').trim().split(/\s+/).map(function (t) { return t.split(',').map(Number); });
        v.push(v[0]);
      } else {
        var x = n('x'), y = n('y'), w = n('width'), h = n('height');
        v = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
      }
      v = v.map(function (p) { return [p[0] * M.a + M.e - sr.left, p[1] * M.d + M.f - sr.top]; });
      for (i = 0; i < v.length - 1; i++) segs.push([v[i], v[i + 1]]);
    });
    var mid = svg.querySelector('rect[rx]');
    if (!mid) return segs;
    var B = hovRect(mid, sr, -2, 0), N = 60;
    segs.forEach(function (g) {
      var from = null, i, x, y;
      function at(t) { return [g[0][0] + (g[1][0] - g[0][0]) * t, g[0][1] + (g[1][1] - g[0][1]) * t]; }
      for (i = 0; i <= N; i++) {
        x = at((i + 0.5) / N); y = x[1]; x = x[0];
        var seen = i < N && !(x > B.l && x < B.r && y > B.t + 2 && y < B.b - 2);
        if (seen && from == null) from = i;
        if (!seen && from != null) { out.push([at(from / N), at(i / N)]); from = null; }
      }
    });
    return out;
  }
  // दूसरे भाव तक सीधा तीर: भाव-अंक के उस किनारे पर, जहाँ नोक किसी और अक्षर पर न पड़े
  function hovStraight(S, T, others) {
    var a = [(S.l + S.r) / 2, (S.t + S.b) / 2], b = [(T.l + T.r) / 2, (T.t + T.b) / 2], best = null;
    function edge(R, c, ux, uy) {
      var t = Math.min(ux ? ((R.r - R.l) / 2 + 3) / Math.abs(ux) : 1e9, uy ? ((R.b - R.t) / 2 + 3) / Math.abs(uy) : 1e9);
      return [c[0] + ux * t, c[1] + uy * t];
    }
    var d = hovDist(a, b) || 1;
    [edge(T, b, (a[0] - b[0]) / d, (a[1] - b[1]) / d), [T.r + 4, b[1]], [T.l - 4, b[1]], [b[0], T.t - 3]].forEach(function (e, n) {
      var D = hovDist(a, e) || 1, ux = (e[0] - a[0]) / D, uy = (e[1] - a[1]) / D, sc = n * 4, i, k, L, x, y;
      for (i = 1; i <= 60; i++) {
        L = D * i / 60; x = e[0] - ux * L; y = e[1] - uy * L;
        for (k = 0; k < others.length; k++) {
          var R = others[k];
          if (x > R.l - 2 && x < R.r + 2 && y > R.t - 1 && y < R.b + 1) { sc += L < 18 ? 60 : 1.2 * D / 60; break; }
        }
      }
      if (!best || sc < best.sc) best = { sc: sc, p: edge(S, a, ux, uy), e: e };
    });
    return best;
  }
  // अपने भाव का छोटा तीर। tight = पास में जगह नहीं: तीर पूरा लंबा रहे, अपने भाव के अक्षरों के ऊपर से जा सकता है,
  // पर नोक ख़ाली जगह में हो और खाने की रेखा पार न करे
  function hovOwn(S, texts, cells, longs, z, tight) {
    var w = S.r - S.l, cy = (S.t + S.b) / 2, st = [], best = null;
    [0.1, 0.25, 0.35, 0.5, 0.65, 0.75, 0.9].forEach(function (f) {
      st.push([S.l + w * f, S.b + 2, 90, 8 + Math.abs(f - 0.5) * 6], [S.l + w * f, S.t - 2, -90, tight ? 8 + Math.abs(f - 0.5) * 6 : 26]);
    });
    st.push([S.r + 2, cy, 0, 0], [S.r + 2, cy + 3, 25, 1], [S.l - 2, cy, 180, 18]);
    var want = (tight ? 56 : 36) * z, lens = tight ? [56, 52, 48, 60, 64, 68, 72, 44, 40, 36] : [36, 32, 28, 24, 20, 17];
    st.forEach(function (s) {
      for (var d = -75; d <= 75; d += 5) {
        var an = (s[2] + d) * Math.PI / 180, ux = Math.cos(an), uy = Math.sin(an);
        var lean = s[2] === 90 ? Math.min(Math.abs(d + 35) * 0.3, Math.abs(d - 35) * 0.3 + 12) : (tight && s[2] === -90) ? Math.abs(d - 30) * 0.3 : Math.abs(d) * 0.05;
        for (var n = 0; n < lens.length; n++) {
          var L = lens[n] * z, hit = 0, over = 0, clr = 99, i, k, m;
          for (i = 0; i <= 18; i++) {
            var q = L * i / 18, x = s[0] + ux * q, y = s[1] + uy * q, hw = L - q < 12 * z ? z + (L - q) * 0.5 : 1.6, tip = L - q < 16 * z;
            var mt = 99, mc = 99;
            for (k = 0; k < texts.length; k++) mt = Math.min(mt, hovRectDist(x, y, texts[k]) - hw);
            for (k = 0; k < cells.length; k++) mc = Math.min(mc, hovSegDist(x, y, cells[k]) - hw - 1);
            m = Math.min(mt, mc);
            if (i > 3 && hovRectDist(x, y, S) < hw) hit += 20;
            if (mc < 0.8) hit += 10;
            if (mt < 0.8) { if (tight && !tip) over++; else hit += 10; }
            if (tight ? tip : q > L * 0.45) clr = Math.min(clr, m);
            for (k = 0; k < longs.length; k++) if (hovSegDist(x, y, longs[k]) < hw + 3) { hit += 2; break; }
          }
          var sc = hit * 50 + over * 1.5 + s[3] + Math.abs(want - L) / z * (tight ? 0.5 : 1.6) - Math.min(clr / z, 14) * 2.4 + lean;
          if (!best || sc < best.sc) best = { sc: sc, p: [s[0], s[1]], e: [s[0] + ux * L, s[1] + uy * L], hit: hit, len: lens[n] };
        }
      }
    });
    return best;
  }
  function hovShow(plEl) {
    var box = $('rChart'); if (!box) return;
    var key = plEl.getAttribute('data-pl');
    var sp = RESULT && RESULT.tables && RESULT.tables.special && RESULT.tables.special[RMODE];
    var row = sp && sp.rows ? sp.rows[key] : null; if (!row) return;
    var gives = (row.gives || []).map(Number).filter(isFinite);
    var sits = row.sitsAt != null ? +row.sitsAt : null;
    var svg = box.querySelector('svg'); if (!svg) return;
    var br = box.getBoundingClientRect(), sr = svg.getBoundingClientRect();
    var W = sr.width, H = sr.height, col = COLORS[key] || '#334155', z = Math.max(0.5, Math.min(1, W / 770));
    var ov = document.createElementNS(HOV_NS, 'svg');
    function mkEl(tag, at, parent) {
      var e = document.createElementNS(HOV_NS, tag);
      Object.keys(at).forEach(function (n) { e.setAttribute(n, at[n]); });
      (parent || ov).appendChild(e); return e;
    }
    ov.setAttribute('class', 'hovln');
    ov.setAttribute('width', Math.round(W)); ov.setAttribute('height', Math.round(H));
    ov.style.left = (sr.left - br.left) + 'px'; ov.style.top = (sr.top - br.top) + 'px';
    HOV_PTS = [];
    // नोक का सिरा ठीक e पर, रेखा त्रिकोण के आधार तक
    function arrow(p, e, h, own) {
      var d = hovDist(p, e) || 1, ux = (e[0] - p[0]) / d, uy = (e[1] - p[1]) / d, hl = 13 * z, hw = (own ? 6.4 : 5.5) * z, i;
      var b = [e[0] - ux * hl, e[1] - uy * hl], f = function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); };
      var g = mkEl('g', { opacity: own ? '1' : '.78', 'data-to': h, 'data-own': own ? '1' : '0' });
      mkEl('path', { d: 'M' + f(p) + ' L' + f(b), fill: 'none', stroke: col, 'stroke-width': ((own ? 3.2 : 2.3) * Math.max(0.7, z)).toFixed(1), 'stroke-linecap': 'round' }, g);
      mkEl('path', { d: 'M' + f(e) + ' L' + f([b[0] - uy * hw, b[1] + ux * hw]) + ' L' + f([b[0] + uy * hw, b[1] - ux * hw]) + ' Z', fill: col }, g);
      for (i = 0; i <= 40; i++) HOV_PTS.push([p[0] + (e[0] - p[0]) * i / 40, p[1] + (e[1] - p[1]) * i / 40]);
    }
    var texts = svg.querySelectorAll('text'), byHouse = {}, items = [], all = [], i;
    for (i = 0; i < texts.length; i++) {
      var el = texts[i], bh = el.getAttribute('data-bh');
      if (bh) byHouse[+bh] = el;
      if (el === plEl) continue;
      all.push(hovRect(el, sr, 0, 0.14));
      if (bh || el.hasAttribute('data-pl') || el.hasAttribute('data-tr')) items.push(all[all.length - 1]);
    }
    var S = hovRect(plEl, sr, 0, 0.14), drawn = 0, longs = [], own = null, home = plEl.getAttribute('data-house');
    gives.forEach(function (h, n) {
      var t = byHouse[h]; if (!t || gives.indexOf(h) !== n) return;
      if (t.getAttribute('data-house') === home) { own = h; return; }      // ग्रह इसी खाने में लिखा है
      var c = hovStraight(S, hovRect(t, sr, 0, 0.14), items);
      arrow(c.p, c.e, h, false); longs.push([c.p, c.e]);
      t.classList.add('bhhot'); drawn++;
    });
    if (own != null) {
      var cells = hovCells(svg, sr), o = hovOwn(S, all, cells, longs, z, false);
      if (o.hit || o.len < 32) { var o2 = hovOwn(S, all, cells, longs, z, true); if (o2.hit <= o.hit || o2.hit < 10) o = o2; }
      arrow(o.p, o.e, own, true);
      byHouse[own].classList.add('bhhot'); drawn++;
    }
    // बैठा है पर उस भाव का फल नहीं देता → तीर नहीं, सिर्फ़ बैठक बताने वाला टूटी-रेखा का घेरा
    if (sits != null && gives.indexOf(sits) < 0 && byHouse[sits]) {
      var q = hovRect(byHouse[sits], sr, 3, -0.08);
      mkEl('rect', { x: q.l.toFixed(1), y: q.t.toFixed(1), width: (q.r - q.l).toFixed(1), height: (q.b - q.t).toFixed(1), rx: '4', fill: 'none', stroke: col, 'stroke-width': '1.4', 'stroke-dasharray': '4 3', 'data-sit': sits });
      drawn++;
    }
    if (drawn) box.appendChild(ov);
  }
  // चार्ट के ग्रह की टिप: तीर, ग्रह और भाव-अंक — किसी को न ढके
  function hovTipPos(el, tw, th) {
    var svg = document.querySelector('#rChart svg'); if (!svg) return null;
    var key = el.getAttribute('data-pl') + '|' + RMODE + '|' + tw;
    var sr = svg.getBoundingClientRect(), r = el.getBoundingClientRect();
    var c = hovTipPos.c;
    if (c && c.el === el && c.key === key && c.x === r.left && c.y === r.top) return c.p;
    var obs = [], best = null, bs = Infinity;
    svg.querySelectorAll('[data-pl],[data-bh],[data-tr]').forEach(function (e) { obs.push([e.getBoundingClientRect(), e.hasAttribute('data-tr') ? 60 : 400]); });
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    [12, 26, 44, 70, 100, 140, 190].forEach(function (g) {
      [-1, -0.5, 0, 0.5, 1].forEach(function (sh) {
        [[r.right + g, cy - th / 2 + sh * g], [r.left - tw - g, cy - th / 2 + sh * g], [cx - tw / 2 + sh * g, r.top - th - g], [cx - tw / 2 + sh * g, r.bottom + g]].forEach(function (p) {
          if (p[0] < 8 || p[1] < 8 || p[0] + tw > window.innerWidth - 8 || p[1] + th > window.innerHeight - 8) return;
          var s = g + Math.abs(sh) * g * 0.5;
          obs.forEach(function (o) { var b = o[0]; if (p[0] < b.right + 2 && p[0] + tw > b.left - 2 && p[1] < b.bottom && p[1] + th > b.top) s += o[1]; });
          HOV_PTS.forEach(function (q) { var x = q[0] + sr.left, y = q[1] + sr.top; if (x > p[0] - 5 && x < p[0] + tw + 5 && y > p[1] - 5 && y < p[1] + th + 5) s += 90; });
          if (s < bs) { bs = s; best = { left: p[0], top: p[1] }; }
        });
      });
    });
    hovTipPos.c = { el: el, key: key, x: r.left, y: r.top, p: best };
    return best;
  }
  function hovWire() {
    var box = $('rChart'); if (!box || box.__hv) return; box.__hv = 1;
    box.addEventListener('mouseover', function (e) {
      var t = (e.target && e.target.closest) ? e.target.closest('[data-pl]') : null;
      if (!t) return;
      if (box.__cur === t) return;
      box.__cur = t; hovClear(); hovShow(t);
    });
    box.addEventListener('mouseout', function (e) {
      var t = (e.target && e.target.closest) ? e.target.closest('[data-pl]') : null;
      if (!t) return;
      var to = e.relatedTarget;
      if (to && to.closest && to.closest('[data-pl]') === t) return;
      box.__cur = null; hovClear();
    });
  }
  // ---------- राउंड 39 (user 19-10-2026): ग्रह पर mouse → नक्षत्र · बैठक · lordship का सुंदर box ----------
  function plHouse(p) {
    var asc = RESULT && RESULT.bnn ? RESULT.bnn.ascendant.rashi : 0;
    return ((p.rashi - asc + 12) % 12) + 1;
  }
  function plInfo(key) {
    if (!RESULT || !RESULT.bnn) return null;
    var p = null;
    (RESULT.bnn.planets || []).forEach(function (x) { if (x.key === key) p = x; });
    if (!p) return null;
    var sp = RESULT.tables.special[RMODE] || {};
    var row = (sp.rows && sp.rows[key]) || {};
    var nk = p.nakshatra || (Math.floor(p.longitude / (360 / 27)) + 1);
    var pd = p.pada || (Math.floor((p.longitude % (360 / 27)) / (360 / 108)) + 1);
    return { p: p, row: row, nk: nk, pd: pd };
  }
  function plTipEl() {
    var t = document.getElementById('plTip');
    if (!t) { t = document.createElement('div'); t.id = 'plTip'; document.body.appendChild(t); }
    return t;
  }
  function showPlTip(el, key, cx, cy) {
    var inf = plInfo(key); if (!inf) return;
    var r = inf.row, col = COLORS[key] || '#334155';
    var slKey = r.starLord ? String(r.starLord).replace(/[^a-z]/gi, '') : '';
    var sl = slKey ? pCode(slKey) : '';
    var st = (r.starAt != null && r.starAt !== '') ? pad2(r.starAt) : '';
    var sg = (r.starGives || []).map(function (h) { return String(h); }).join(',');
    var inner = '';
    if (sl) {
      inner = '<b style="color:' + (COLORS[slKey] || '#334155') + '">' + sl + '</b>';
      if (st) inner += ' - ' + st;
      if (sg) inner += ' - ' + sg;
    } else { inner = '—'; }
    var t = plTipEl();
    t.innerHTML = '<span class="pt-min" style="border-left-color:' + col + '">' + inner + '</span>';
    t.classList.add('on');
    document.__plSide = tipSide(el, key);
    plTipPlace(cx, cy);
  }
  function bhTipEl() {
    var t = document.getElementById('bhTip');
    if (!t) { t = document.createElement('div'); t.id = 'bhTip'; document.body.appendChild(t); }
    return t;
  }
  function showBhTip(el, n) {
    var sp = RESULT && RESULT.tables && RESULT.tables.special && RESULT.tables.special[RMODE];
    var lord = sp && sp.directors ? sp.directors[n] : null;
    if (!lord) return;
    // साथ में उसी ग्रह का "sits → gives" (PLANET COMBINATION — SPECIAL से)
    var prow = (sp.rows && sp.rows[lord]) || {};
    var sits = (prow.sitsAt != null && prow.sitsAt !== '') ? pad2(prow.sitsAt) : '—';
    var gives = (prow.gives && prow.gives.length) ? prow.gives.join(',') : '—';
    var t = bhTipEl();
    t.innerHTML = '<span class="bdot"></span><span>' + pCode(lord) + '</span>'
      + '<span class="bsep"></span><span class="bx">' + sits + ' → ' + gives + '</span>';
    t.classList.add('on');
    var r = el.getBoundingClientRect(), tw = t.offsetWidth, th = t.offsetHeight;
    var left = r.left - tw - 12;
    if (left < 8) left = r.right + 12;
    var top = r.top + r.height / 2 - th / 2;
    top = Math.max(8, Math.min(top, window.innerHeight - th - 8));
    t.style.left = Math.round(left) + 'px';
    t.style.top = Math.round(top) + 'px';
  }
  function hideBhTip() { var t = document.getElementById('bhTip'); if (t) t.classList.remove('on'); }
  function plTipPlace(cx, cy) {
    var t = document.getElementById('plTip');
    if (!t || !t.classList.contains('on')) return;
    var tw = t.offsetWidth, th = t.offsetHeight;
    var left, top, el = document.__plEl;
    var hp = (el && el.closest && el.closest('#rChart') && el.hasAttribute('data-pl')) ? hovTipPos(el, tw, th) : null;
    if (hp) { left = hp.left; top = hp.top; }
    else if (el && el.getBoundingClientRect) {
      var r = el.getBoundingClientRect(), side = document.__plSide || 'left';
      if (side === 'right') { left = r.right + 12; top = r.top + r.height / 2 - th / 2; }
      else if (side === 'up') { left = r.left + r.width / 2 - tw / 2; top = r.top - th - 10; }
      else if (side === 'down') { left = r.left + r.width / 2 - tw / 2; top = r.bottom + 10; }
      else { left = r.left - tw - 12; top = r.top + r.height / 2 - th / 2; }
      if (left < 8) left = r.right + 12;
      if (left + tw > window.innerWidth - 8) left = Math.max(8, r.left - tw - 12);
    } else {
      left = cx + 18; top = cy - th - 10;
      if (left + tw > window.innerWidth - 8) left = cx - tw - 18;
    }
    left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
    top = Math.max(8, Math.min(top, window.innerHeight - th - 8));
    t.style.left = Math.round(left) + 'px';
    t.style.top = Math.round(top) + 'px';
  }
  function hidePlTip() { var t = document.getElementById('plTip'); if (t) t.classList.remove('on'); }
  // राउंड 66: 3-11 के खाने और मध्य-बिंदु की पेटी पर सादा टिप (वही #plTip बक्सा)
  function showMiniTip(el, txt, col) {
    var t = plTipEl();
    t.innerHTML = '<span class="pt-min" style="border-left-color:' + (col || '#1d4ed8') + '">' + esc(txt) + '</span>';
    t.classList.add('on');
    document.__plEl = el; document.__plSide = 'left';
    plTipPlace(0, 0);
  }
  function tgTipText(el) {
    var v = String(el.getAttribute('data-tg') || '').split('|');
    var side = v[0] === '3' ? L('3रा', '3rd') : L('11वाँ', '11th');
    var g = Number(v[1]) || 0;
    var dg = Math.floor(g), mn = Math.round((g - dg) * 60);
    if (mn === 60) { dg++; mn = 0; }
    return side + ' · ' + L('अंतर ', 'gap ') + dg + '°' + pad2(mn) + '′';
  }
  function plTipWire() {
    if (document.__plTip) return; document.__plTip = 1;
    document.addEventListener('mouseover', function (e) {
      var bh = (e.target && e.target.closest) ? e.target.closest('[data-lord]') : null;
      if (bh && RESULT) { hidePlTip(); showBhTip(bh, +bh.getAttribute('data-lord')); return; }
      hideBhTip();
      var tg = (e.target && e.target.closest) ? e.target.closest('[data-tg]') : null;
      if (tg && RESULT) { document.__plKey = null; showMiniTip(tg, tgTipText(tg), '#1d4ed8'); return; }
      var mb = (e.target && e.target.closest) ? e.target.closest('[data-mb]') : null;
      if (mb && RESULT) { document.__plKey = null; showMiniTip(mb, mb.getAttribute('data-mbtip') || '', '#b45309'); return; }
      var t = (e.target && e.target.closest) ? e.target.closest('[data-pl]') : null;
      if (!t || !RESULT) return;
      document.__plEl = t;
      if (document.__plKey === t.getAttribute('data-pl') && plTipEl().classList.contains('on')) { plTipPlace(e.clientX, e.clientY); return; }
      document.__plKey = t.getAttribute('data-pl');
      showPlTip(t, t.getAttribute('data-pl'), e.clientX, e.clientY);
    });
    document.addEventListener('mousemove', function (e) {
      var t = (e.target && e.target.closest) ? e.target.closest('[data-pl],[data-tg],[data-mb]') : null;
      if (!t) return;
      plTipPlace(e.clientX, e.clientY);
    });
    document.addEventListener('mouseout', function (e) {
      var bh = (e.target && e.target.closest) ? e.target.closest('[data-lord]') : null;
      if (bh && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-lord]'))) hideBhTip();
      var t = (e.target && e.target.closest) ? e.target.closest('[data-pl],[data-tg],[data-mb]') : null;
      if (!t) return;
      var to = e.relatedTarget;
      if (to && to.closest && to.closest('[data-pl],[data-tg],[data-mb]')) return;
      hidePlTip();
    });
    document.addEventListener('scroll', function () { hidePlTip(); hideBhTip(); }, true);
    window.addEventListener('resize', hidePlTip);
  }
  function renderChart() {
    $('rChart').innerHTML = (RCHART === 'north') ? northSvgString() : southSvgString();
    renderMidBand(); renderBadhak();
    hovClear(); hovWire(); plTipWire();
  }
  // ---------- राउंड 66 / टास्क 10 (ख): राहु-केतु मध्य बिंदु की छोटी पेटी ----------
  // चार्ट के ऊपर-दाएँ कोने के बाहर, चार्ट के आकार/स्थान को छुए बिना (absolute)।
  // सदा जन्म (NATAL) का; AP/BP चुनने पर उसी mode की सीट से।
  function fmtRashiDM(lon) {
    var x = ((lon % 360) + 360) % 360, r = Math.floor(x / 30), v = x - r * 30;
    var g = Math.floor(v), m = Math.round((v - g) * 60);
    if (m === 60) { g++; m = 0; }
    return rashiName(r) + ' ' + g + '°' + pad2(m) + '′';
  }
  // राउंड 66 / टास्क 10-ख: print व All-Charts PNG के लिए वही पेटी चार्ट के अंदर (SVG में)
  // बनती है — screen पर HTML वाली पेटी है, इसलिए दोनों में डेटा यही एक जगह से आता है।
  function midBandData(mode) {
    var mp = RESULT && RESULT.midpoint ? RESULT.midpoint[mode] : null;
    if (!mp) return null;
    return {
      codes: mp.members.map(function (e) { return pCode(e.key); }).join(' . '),
      more: mp.members.length > 1,
      pts: mp.points.map(fmtRashiDM).join(' · ')
    };
  }
  function midBandSvg(kind, mode) {
    var d = midBandData(mode);
    // 1.0.4 / टास्क 03: शीर्षक ऊपर (परिवर्तन-पेटी जैसा), नीचे सिर्फ़ कोड या “—” — अंश-पंक्ति हटी
    var g = kind === 'south'
      ? { x: 504, w: 166, c: 15.5, s: 10.6, lh: 13.2, pad: 6 }
      : { x: 282, w: 128, c: 11.5, s: 8.2, lh: 10.2, pad: 5 };
    var codes = d && d.codes ? d.codes : '—';
    var more = !!(d && d.more);
    var lines = 1 + 1 + (more ? 1 : 0);              // शीर्षक + कोड/— + (नोट)
    var h = g.pad * 2 + g.s + g.lh * (lines - 1) + 1;
    var y0 = -2 - h;
    var cx = g.x + g.w / 2;
    var out = '<g class="mbg" data-mb="1"><rect x="' + g.x + '" y="' + y0.toFixed(1) + '" width="' + g.w + '" height="' + h.toFixed(1) +
      '" rx="3" fill="#fcd9c4" stroke="#b4643a" stroke-width="1"/>';
    var ty = y0 + g.pad + g.s * 0.82;
    out += '<text x="' + cx + '" y="' + ty.toFixed(1) + '" text-anchor="middle" font-family="sans-serif" font-size="' + g.s +
      '" font-weight="600" fill="#7a4a2c">' + esc(L('राहु-केतु मध्य बिंदु', 'Rahu-Ketu Midpoint')) + '</text>';
    ty += g.lh + 1;
    out += '<text x="' + cx + '" y="' + ty.toFixed(1) + '" text-anchor="middle" font-family="sans-serif" font-size="' + g.c +
      '" font-weight="800" fill="#5b2b10">' + esc(codes) + '</text>';
    if (more) {
      ty += g.lh;
      out += '<text x="' + cx + '" y="' + ty.toFixed(1) + '" text-anchor="middle" font-family="sans-serif" font-size="' + g.s +
        '" font-weight="600" fill="#8a5a3a">' + esc(L('एक से अधिक — प्रभाव नहीं', 'More than one — no effect')) + '</text>';
    }
    out += '</g>';
    return out;
  }
  // परिवर्तन की पेटी (PNG की SVG में नहीं — वहाँ header में अपना बक्सा पहले से है)
  // राउंड 66 / टास्क 10-ग: **print/PDF** की पेटी HTML में (position:absolute) — अक्षर सीधे
  // px/mm में, इसलिए चार्ट कितना भी छोटा-बड़ा हो, A4 पर पढ़ने लायक रहते हैं।
  // PNG की पेटी वही SVG वाली (midBandSvg) रहती है — वह पहले से ठीक है।
  function exchangesOf() { return (RESULT && RESULT.exchanges) ? RESULT.exchanges : []; }
  function parivText() {
    var ex = exchangesOf();
    if (!ex.length) return '—';
    return ex.map(function (p) { return planetName(p[0]) + ' ⇄ ' + planetName(p[1]); }).join(' · ');
  }
  function midBandHtml(mode) {
    var d = midBandData(mode);
    var more = !!(d && d.more);
    var codes = d && d.codes ? d.codes : '—';
    var h = '<div class="pMid" data-mb="1">';
    h += '<div class="pmt">' + esc(L('राहु-केतु मध्य बिंदु', 'Rahu-Ketu Midpoint')) + '</div>';
    h += '<div class="pmc">' + esc(codes) + '</div>';
    if (more) h += '<div class="pmn">' + esc(L('एक से अधिक — प्रभाव नहीं', 'More than one — no effect')) + '</div>';
    return h + '</div>';
  }
  // 1.0.4 / टास्क 03: print/PDF में परिवर्तन की पेटी (चार्ट के ऊपर-बाएँ, मध्य-बिंदु जैसी ही)
  function parivHtml() {
    var h = '<div class="pPar" data-pv="1">';
    h += '<div class="pmt">' + esc(L('परिवर्तन', 'Parivartan')) + '</div>';
    h += '<div class="pmc">' + esc(parivText()) + '</div>';
    return h + '</div>';
  }
  function renderMidBand() {
    // राउंड 66 / टास्क 10-घ: यह अब चार्ट के अंदर नहीं, चार्ट के ऊपर-दाएँ कोने के बाहर बनी
    // स्थिर पेटी (#pMid) में भरती है — परिवर्तन वाली पेटी के आमने-सामने, एक ही नाप की।
    var pane = $('pMid'), val = $('rMidV'), note = $('rMidN');
    if (!pane || !val) return;
    var mp = RESULT && RESULT.midpoint ? RESULT.midpoint[RMODE] : null;
    if (!mp) { val.textContent = '—'; if (note) note.hidden = true; return; }
    var codes = mp.members.map(function (e) { return pCode(e.key); }).join(' . ');
    val.textContent = codes || '—';
    if (note) {
      if (mp.members.length > 1) { note.textContent = L('एक से अधिक — प्रभाव नहीं', 'More than one — no effect'); note.hidden = false; }
      else { note.textContent = ''; note.hidden = true; }
    }
    // टिप: दोनों बिंदु राशि-डिग्री के साथ (पहले जैसा)
    pane.setAttribute('data-mb', '1');
    pane.setAttribute('data-mbtip', L('राहु-केतु मध्य बिंदु (±3°): ', 'Rahu-Ketu midpoint (±3°): ') +
      mp.points.map(fmtRashiDM).join(' · '));
  }
  var WEEKDAYS_EN = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  var WEEKDAYS_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
  var NAK_HI = ['अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी', 'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा', 'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वा भाद्रपद', 'उत्तरा भाद्रपद', 'रेवती'];
  var NAK_EN = ['ASHWINI', 'BHARANI', 'KRITTIKA', 'ROHINI', 'MRIGASHIRA', 'ARDRA', 'PUNARVASU', 'PUSHYA', 'ASHLESHA', 'MAGHA', 'PURVA PHALGUNI', 'UTTARA PHALGUNI', 'HASTA', 'CHITRA', 'SWATI', 'VISHAKHA', 'ANURADHA', 'JYESHTHA', 'MOOLA', 'PURVASHADHA', 'UTTARASHADHA', 'SHRAVANA', 'DHANISHTA', 'SHATABHISHA', 'PURVA BHADRAPADA', 'UTTARA BHADRAPADA', 'REVATI'];
  var TITHI_HI = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा', 'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'अमावस्या'];
  var TITHI_EN = ['PRATIPADA', 'DWITIYA', 'TRITIYA', 'CHATURTHI', 'PANCHAMI', 'SHASHTHI', 'SAPTAMI', 'ASHTAMI', 'NAVAMI', 'DASHAMI', 'EKADASHI', 'DWADASHI', 'TRAYODASHI', 'CHATURDASHI', 'PURNIMA', 'PRATIPADA', 'DWITIYA', 'TRITIYA', 'CHATURTHI', 'PANCHAMI', 'SHASHTHI', 'SAPTAMI', 'ASHTAMI', 'NAVAMI', 'DASHAMI', 'EKADASHI', 'DWADASHI', 'TRAYODASHI', 'CHATURDASHI', 'AMAVASYA'];
  var YOGA_HI = ['विष्कुम्भ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगण्ड', 'सुकर्मा', 'धृति', 'शूल', 'गण्ड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतिपात', 'वरीयान', 'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म', 'इन्द्र', 'वैधृति'];
  var YOGA_EN = ['VISHKAMBHA', 'PRITI', 'AYUSHMAN', 'SAUBHAGYA', 'SHOBHANA', 'ATIGANDA', 'SUKARMAN', 'DHRITI', 'SHULA', 'GANDA', 'VRIDDHI', 'DHRUVA', 'VYAGHATA', 'HARSHANA', 'VAJRA', 'SIDDHI', 'VYATIPATA', 'VARIYANA', 'PARIGHA', 'SHIVA', 'SIDDHA', 'SADHYA', 'SHUBHA', 'SHUKLA', 'BRAHMA', 'INDRA', 'VAIDHRITI'];
  function ageYMDOf(ds) {
    var m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(ds || ''); if (!m) return null;
    var b = new Date(+m[3], +m[2] - 1, +m[1]), n = new Date();
    var y = n.getFullYear() - b.getFullYear(), mo = n.getMonth() - b.getMonth(), dd = n.getDate() - b.getDate();
    if (dd < 0) { mo--; dd += new Date(n.getFullYear(), n.getMonth(), 0).getDate(); }
    if (mo < 0) { y--; mo += 12; }
    return { y: y, m: mo, d: dd };
  }
  function splitLong(t, max) {
    if (t.length <= max) return [t];
    var cut = t.lastIndexOf(' ', Math.ceil(max * 0.75));
    if (cut <= 0) cut = t.indexOf(' ', Math.ceil(max * 0.5));
    if (cut <= 0) return [t];
    return [t.slice(0, cut), t.slice(cut + 1)];
  }
  function chartPanelData() {
    var rec = RESULT_REC, b = RESULT.bnn, out = [], i;
    if (rec.name) { var nm = splitLong(rec.name, 20); for (i = 0; i < nm.length; i++) out.push({ t: nm[i], size: 12.5, w: 700 }); }
    var pl = recPlace(rec) + (recState(rec) ? ', ' + recState(rec) : '');
    if (pl) { var pcs = splitLong(pl, 22); for (i = 0; i < pcs.length; i++) out.push({ t: pcs[i], size: 11.5, w: 600 }); }
    var mm = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(rec.date || '');
    var wd = '';
    if (mm) { var wi = new Date(+mm[3], +mm[2] - 1, +mm[1]).getDay(); wd = ' ' + (LANG === 'en' ? WEEKDAYS_EN[wi] : WEEKDAYS_HI[wi]); }
    out.push({ t: rec.date + ' - ' + rec.time + wd, size: 11, w: 600 });
    var age = ageYMDOf(rec.date);
    if (age) out.push({ t: L('आयु: ', 'AGE : ') + age.y + 'Y-' + age.m + 'M-' + age.d + 'D ' + (rec.gender === 'स्त्री' ? L('स्त्री', 'FEMALE') : L('पुरुष', 'MALE')), size: 11, w: 600 });
    var moon = null;
    b.planets.forEach(function (p) { if (p.key === 'moon') moon = p; });
    if (moon) {
      var nk = moon.nakshatra || (Math.floor(moon.longitude / (360 / 27)) + 1);
      var pd = moon.pada || (Math.floor((moon.longitude % (360 / 27)) / (360 / 108)) + 1);
      var nkName = (LANG === 'en' ? NAK_EN : NAK_HI)[nk - 1] || '';
      if (nkName) out.push({ t: nkName + ' - ' + pd, size: 11, w: 600 });
    }
    if (b.tithiIndex && b.tithiIndex >= 1) {
      var ti = b.tithiIndex - 1;
      var pak = ti < 15 ? L('शुक्ल', 'SHUKLA') : L('कृष्ण', 'KRISHNA');
      var tn = (LANG === 'en' ? TITHI_EN : TITHI_HI)[ti] || '';
      if (tn) out.push({ t: pak + ' - ' + tn, size: 11, w: 600 });
    }
    if (b.yogaIndex && b.yogaIndex >= 1) {
      var yn = (LANG === 'en' ? YOGA_EN : YOGA_HI)[b.yogaIndex - 1] || '';
      if (yn) out.push({ t: yn + L(' योग', ' YOGA'), size: 11, w: 600 });
    }
    var d = RESULT.dasha;
    var mi = d.running && d.running.mahaIndex;
    if (mi != null && d.mahadashas[mi] && d.mahadashas[mi].lord) {
      var mr = d.mahadashas[mi];
      out.push({ t: planetName(mr.lord) + L(' दशा: ', ' DHASA: ') + fmtISO(mr.startISO) + ' → ' + fmtISO(mr.endISO), size: 9.4, w: 600 });
    }
    var bhs = (d.running && d.running.bhukthis) || [];
    var bi = d.running && d.running.bhukthiIndex;
    if (bi != null && bhs[bi] && bhs[bi].lord) {
      var br = bhs[bi];
      out.push({ t: planetName(br.lord) + L(' भुक्ति: ', ' BHUKTI: ') + fmtISO(br.startISO) + ' → ' + fmtISO(br.endISO), size: 9.4, w: 600 });
    }
    return out;
  }
  function panelLinesTxt(cx, cy, s, lines) {
    var h = 0, i;
    for (i = 0; i < lines.length; i++) h += lines[i].size * s * 1.3;
    var y = cy - h / 2, out = '';
    for (i = 0; i < lines.length; i++) {
      var sz = lines[i].size * s;
      y += sz * 1.3;
      out += '<text x="' + cx + '" y="' + (y - sz * 0.3).toFixed(1) + '" font-size="' + sz.toFixed(1) + '" font-weight="' + (lines[i].w || 600) + '" text-anchor="middle" fill="#3a2410">' + esc(lines[i].t) + '</text>';
    }
    return out;
  }

  // सुधार-राउंड 10: भाव-केंद्र website (render.js N_CENTERS) जैसे — भाव 1 ऊपर-मध्य, फिर विपरीत दिशा।
  var NC = [[0.5, 0.25], [0.25, 0.12], [0.12, 0.25], [0.25, 0.5], [0.12, 0.75], [0.25, 0.88], [0.5, 0.75], [0.75, 0.88], [0.88, 0.75], [0.75, 0.5], [0.88, 0.25], [0.75, 0.12]];
  // चार्ट-वर्ग (3..337) के भाव-बहुभुज; बीच का केंद्र-पैनल (88..252) अलग बाधा है।
  var N_POLY = {
    1: [[170, 3], [253.5, 86.5], [170, 170], [86.5, 86.5]],
    2: [[3, 3], [170, 3], [86.5, 86.5]],
    3: [[3, 3], [86.5, 86.5], [3, 170]],
    4: [[3, 170], [86.5, 86.5], [170, 170], [86.5, 253.5]],
    5: [[3, 170], [86.5, 253.5], [3, 337]],
    6: [[86.5, 253.5], [170, 337], [3, 337]],
    7: [[86.5, 253.5], [170, 170], [253.5, 253.5], [170, 337]],
    8: [[253.5, 253.5], [170, 337], [337, 337]],
    9: [[337, 337], [337, 170], [253.5, 253.5]],
    10: [[337, 170], [253.5, 86.5], [170, 170], [253.5, 253.5]],
    11: [[337, 170], [253.5, 86.5], [337, 3]],
    12: [[337, 3], [253.5, 86.5], [170, 3]]
  };
  function nInPoly(x, y, poly) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  }
  function nSegDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    var t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    var qx = ax + t * dx - px, qy = ay + t * dy - py;
    return Math.sqrt(qx * qx + qy * qy);
  }
  function nPolyClear(x, y, poly) {
    var d = 1e9;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) d = Math.min(d, nSegDist(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]));
    return nInPoly(x, y, poly) ? d : -d;
  }
  // अंदाज़ी text-block (चौड़ाई प्रति अक्षर ≈ 0.58 × size) — भाव-सीमा और केंद्र-पैनल,
  // दोनों में से जो कम बची वही अंक (बाहर निकले तो ऋणात्मक)।
  function nBlockClear(house, lines, size, sp, cx, cy) {
    var w = 0;
    lines.forEach(function (L) { w = Math.max(w, L.t.length * size * 0.58); });
    var h = lines.length * sp, x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
    var poly = N_POLY[house], m = 1e9;
    [[x0, y0], [x1, y0], [x0, y1], [x1, y1], [cx, y0], [cx, y1], [x0, cy], [x1, cy]].forEach(function (p) {
      m = Math.min(m, nPolyClear(p[0], p[1], poly));
    });
    var ox = Math.min(x1, 252) - Math.max(x0, 88), oy = Math.min(y1, 252) - Math.max(y0, 88);
    var pd;
    if (ox > 0 && oy > 0) { pd = -Math.min(ox, oy); }
    else {
      var dxp = Math.max(88 - x1, x0 - 252, 0), dyp = Math.max(88 - y1, y0 - 252, 0);
      pd = Math.sqrt(dxp * dxp + dyp * dyp);
    }
    return Math.min(m, pd);
  }
  // नामी जगह ठीक (≥2.5) हो तो वहीं; वरना 2.0 का लक्ष्य पाने वाली सबसे नज़दीकी जगह; कहीं न मिले तो सबसे बेहतर।
  function nFit(house, lines, size, sp, cx0, cy0) {
    var best = { cx: cx0, cy: cy0, s: nBlockClear(house, lines, size, sp, cx0, cy0), d: 0 };
    if (best.s >= 2.5) return { cx: cx0, cy: cy0 };
    var pick = null;
    for (var dx = -40; dx <= 40; dx += 2) for (var dy = -40; dy <= 40; dy += 2) {
      if (!dx && !dy) continue;
      var s = nBlockClear(house, lines, size, sp, cx0 + dx, cy0 + dy);
      var d = Math.abs(dx) + Math.abs(dy);
      if (s >= 2.0 && (!pick || d < pick.d)) pick = { cx: cx0 + dx, cy: cy0 + dy, s: s, d: d };
      if (s > best.s + 0.01) best = { cx: cx0 + dx, cy: cy0 + dy, s: s, d: d };
    }
    return pick ? { cx: pick.cx, cy: pick.cy } : { cx: best.cx, cy: best.cy };
  }

  function northSvgString(midMode, opts) {
    var noTr = !!(opts && opts.noTransit);   // 1.0.4 / टास्क 04: PNG में गोचर-ग्रह नहीं
    var b = RESULT.bnn, asc = b.ascendant.rashi;
    var byH = {};
    b.planets.forEach(function (p) { var h = ((p.rashi - asc + 12) % 12) + 1; (byH[h] = byH[h] || []).push(p); });
    var T = '', BD = bdkOn() ? bdkCalc(RMODE) : null;
    for (var h = 1; h <= 12; h++) {
      var lines = [];
      var cp = b.cusps[h - 1];
      // सुधार-राउंड 38 (user 19-10-2026): उत्तर चार्ट में भाव-अंक की जगह राशि-अंक
      // (दक्षिण चार्ट में भाव जगह बदलते हैं, उत्तर में राशियाँ — इसलिए यहाँ राशि सही पहचान है)
      if (cp) lines.push({ t: pad2(((asc + h - 1) % 12) + 1) + ' ' + fmtDeg(cp.degInSign), c: '#c62828', w: 700, bh: h });
      // सुधार-राउंड 44 (user 19-10-2026): उत्तर चार्ट में ASC पंक्ति नहीं — राशि+डिग्री पहले से है
      (byH[h] || []).forEach(function (p) { lines.push({ t: (SHORT[p.key] || p.short) + ((p.retro && p.key !== 'rahu' && p.key !== 'ketu') ? '#' : '') + ' ' + fmtDeg(p.degInSign), c: COLORS[p.key] || '#334155', w: 600, pl: p.key }); });
      if (!lines.length) continue;
      var big = lines.length >= 5, size = big ? 11 : 12;
      var sp = big ? 13.2 : 14.4;
      if (big && (h === 1 || h === 7)) sp = 11.2; // चोटी/तल का कोना पतला — पंक्ति भाव के भीतर रहे
      var cx = 3 + NC[h - 1][0] * 334, cy = 3 + NC[h - 1][1] * 334;
      var fit = nFit(h, lines.map(function (L) { return bdkKind(BD, L) ? { t: L.t + '  ' } : L; }), size, sp, cx, cy);
      if (BD && lines.some(function (L) { return bdkKind(BD, L); })) {      // गोले के कारण अंक चौखट की रेखा की ओर न खिसके
        var f0 = nFit(h, lines, size, sp, cx, cy); fit.cy = f0.cy < 170 ? Math.max(fit.cy, f0.cy) : Math.min(fit.cy, f0.cy);
      }
      cx = fit.cx; cy = fit.cy;
      var y0 = cy - (lines.length * sp) / 2;
      T += '<g class="house" data-house="' + h + '" font-size="12" text-anchor="middle">';
      lines.forEach(function (L, i) {
        var at = (L.pl ? ' class="pl" data-pl="' + L.pl + '" data-house="' + h + '"' : (L.bh ? ' class="bhx" data-bh="' + L.bh + '" data-house="' + h + '"' : ''));
        var kd = bdkKind(BD, L), tx = cx, ty = y0 + (i + 1) * sp - size * 0.3;
        if (kd) {
          var br = big ? 5.2 : 6, tw = bdkTextW(L.t, size, L.w);
          tx = Math.max(cx, tw / 2 + 2 * br + 4, Math.min(cx + br + 1, 333 - tw / 2));   // गोला चौखट की रेखा पर न चढ़े
          T += bdkSvg(tx - tw / 2 - 2 - br, ty - size * 0.35, br, kd === 'g');
        }
        T += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '"' + (big ? ' font-size="11"' : '') + ' font-weight="' + L.w + '" fill="' + L.c + '"' + at + '>' + L.t + '</text>';
      });
      T += '</g>';
    }
    var tg = noTr ? '' : northTransitLines(asc).map(function (L) { return '<text data-tr="1" x="' + L.x + '" y="' + L.y + '" font-size="11" font-weight="600" text-anchor="' + L.anchor + '" fill="' + L.c + '">' + L.t + '</text>'; }).join('');
    var panelTxt = panelLinesTxt(170, 170, 1, chartPanelData());
    var mb = midMode ? midBandSvg('north', midMode) : '';
    return '<svg class="nchart" xmlns="http://www.w3.org/2000/svg" viewBox="-72 -72 484 484" width="560" height="560"><g font-family="sans-serif">' + tg + '<rect x="3" y="3" width="334" height="334" fill="#fffdf7" stroke="#c9a24a" stroke-width="1.6"/><line x1="3" y1="3" x2="337" y2="337" stroke="#c9a24a" stroke-width="1.2"/><line x1="337" y1="3" x2="3" y2="337" stroke="#c9a24a" stroke-width="1.2"/><polygon points="170,3 337,170 170,337 3,170" fill="none" stroke="#c9a24a" stroke-width="1.2"/><rect x="88" y="88" width="164" height="164" rx="10" fill="#fffdf3" stroke="#e3d2a6"/>' + panelTxt + T + mb + '</g></svg>';
  }
  function southSvgString(midMode, opts) {
    var noTr = !!(opts && opts.noTransit);   // 1.0.4 / टास्क 04: PNG में गोचर-ग्रह नहीं
    var b = RESULT.bnn, asc = b.ascendant.rashi;
    var byR = {};
    b.planets.forEach(function (p) { (byR[p.rashi] = byR[p.rashi] || []).push(p); });
    var cuspByR = {};
    b.cusps.forEach(function (c) { (cuspByR[c.rashi] = cuspByR[c.rashi] || []).push(c); });
    var grid = [[11, 0, 1, 2], [10, -1, -1, 3], [9, -1, -1, 4], [8, 7, 6, 5]];
    var cell = 135, s = '', BD = bdkOn() ? bdkCalc(RMODE) : null;
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
      var ri = grid[r][c], x = c * cell, y = r * cell;
      if (ri === -1) continue;
      var isAsc = (ri === asc);
      s += '<rect x="' + x + '" y="' + y + '" width="' + cell + '" height="' + cell + '" fill="' + (isAsc ? '#fff7e6' : '#fffdf7') + '" stroke="#c9a24a" stroke-width="1"/>';
      // राउंड 47: लग्न-खाने के ऊपरी-दाएँ कोने पर दो छोटे निशान (पारंपरिक/website जैसा)
      if (isAsc) { [22, 30].forEach(function (d) { s += '<line x1="' + (x + cell - d) + '" y1="' + y + '" x2="' + (x + cell) + '" y2="' + (y + d) + '" stroke="#b45309" stroke-width="2"/>'; }); }
      var lines = [], hno = ((ri - asc + 12) % 12) + 1;
      // राउंड 47: लग्न-खाने में '01 12.53' नहीं (ASC वही बात कहता है)
      (cuspByR[ri] || []).forEach(function (cp) { if (cp.n === 1) return; lines.push({ t: pad2(cp.n) + ' ' + fmtDeg(cp.degInSign), c: '#c62828', w: 700, bh: cp.n }); });
      if (isAsc) lines.push({ t: 'ASC ' + fmtDeg(b.ascendant.degInSign), c: '#1e3a8a', w: 700, bh: 1 });
      (byR[ri] || []).forEach(function (p) { lines.push({ t: (SHORT[p.key] || p.short) + ((p.retro && p.key !== 'rahu' && p.key !== 'ketu') ? '#' : '') + ' ' + fmtDeg(p.degInSign), c: COLORS[p.key] || '#334155', w: 600, pl: p.key }); });
      lines.forEach(function (ln, i) {
        var at = (ln.pl ? ' class="pl" data-pl="' + ln.pl + '" data-house="' + hno + '"' : (ln.bh ? ' class="bhx" data-bh="' + ln.bh + '" data-house="' + hno + '"' : ''));
        var kd = bdkKind(BD, ln), lx = x + 8;
        if (kd === 'g') { lx = x + 21; s += bdkSvg(x + 11.5, y + 15.2 + i * 19.5, 7.6, true); }
        else if (kd) s += bdkSvg((cuspByR[ri] || []).length > 1 ? lx + bdkTextW(ln.t, 16.5, ln.w) + 12 : x + cell - 13, y + 15.2 + i * 19.5, 7.6, false);
        s += '<text x="' + lx + '" y="' + (y + 21 + i * 19.5) + '" font-size="16.5" font-weight="' + ln.w + '" fill="' + ln.c + '"' + at + '>' + ln.t + '</text>';
      });
    }
    s += '<rect x="135" y="135" width="270" height="270" fill="#fffdf3" stroke="#e3d2a6"/>';
    s += panelLinesTxt(270, 270, 1.3, chartPanelData());
    var tg = noTr ? '' : southTransitLines(asc).map(function (L) { return '<text data-tr="1" x="' + L.x + '" y="' + L.y + '" font-size="16" font-weight="600" text-anchor="' + L.anchor + '" fill="' + L.c + '">' + L.t + '</text>'; }).join('');
    var mb = midMode ? midBandSvg('south', midMode) : '';
    return '<svg class="nchart" xmlns="http://www.w3.org/2000/svg" viewBox="-132 -72 804 736" width="804" height="736"><g font-family="sans-serif">' + tg + s + mb + '</g></svg>';
  }

  // ---------- बाधक भाव और बाधक भाव का ग्रह ----------
  var BDK_LORDS = ['mars','venus','mercury','moon','sun','mercury','venus','mars','jupiter','saturn','saturn','jupiter'];
  function bdkOn() { return SETTINGS.showBadhak !== false; }
  function bdkCalc(mode) {
    var sp = RESULT && RESULT.tables && RESULT.tables.special && RESULT.tables.special[mode];
    if (!sp || !sp.directors || !sp.inBhava) return null;
    var pc = RESULT.tables.planet[mode], bc = RESULT.tables.bhava[mode], R = function (l) { return Math.floor((((l % 360) + 360) % 360) / 30); };
    var seats = {}; RESULT.bnn.planets.forEach(function (p) { seats[p.key] = R(p.longitude); });
    if (mode === 'AP') (RESULT.exchanges || []).forEach(function (x) { var t = seats[x[0]]; seats[x[0]] = seats[x[1]]; seats[x[1]] = t; });
    var cs = RESULT.bnn.cusps.map(function (c) { return R(c.longitude); }), number = [11, 3, 7][cs[0] % 3], sign = (cs[0] + number - 1) % 12, lord = BDK_LORDS[sign];
    var starts = []; cs.forEach(function (x, i) { if (x === sign) starts.push(i + 1); });
    var bhava = !starts.length ? null : (starts.indexOf(number) >= 0 ? number : starts[0]);
    var seated = bhava ? sp.inBhava[bhava].map(function (x) { return x.key; }).filter(function (k) { return seats[k] === sign; }) : [];
    // भार: भाव और राशि दोनों में बैठा ग्रह; ऐसा कोई न हो तो राशि का स्वामी
    var dir = bhava ? sp.directors[bhava] : null;
    var holder = seated.indexOf(dir) >= 0 ? dir : (seated[0] || lord);
    var nodes = seated.filter(function (k) { return (k === 'rahu' || k === 'ketu') && k !== holder; });
    var all = [holder].concat(nodes);
    var hit = function (e, row) { var s = e && (e.key || e.from); return !!e && s !== row && all.indexOf(s) >= 0 && e.percent >= 1; };
    var touch = {}, main = [];
    RESULT.order.forEach(function (k) {
      var l = (pc[k] || {}).list1579 || [];
      for (var i = 0; i < l.length; i++) if (hit(l[i], k)) { touch[k] = { main: i === 0, p: Math.round(l[i].percent) }; if (i === 0) main.push(k); break; }
    });
    return { sign: sign, lord: lord, bhava: bhava, holder: holder, seated: seated, nodes: nodes, all: all, hit: hit, touch: touch, main: main };
  }
  function bdkB(full) { return '<span class="bdkB' + (full ? ' f' : '') + '" title="' + (full ? L('बाधक ग्रह', 'Badhaka planet') : L('बाधक घर', 'Badhaka house')) + '">B</span>'; }
  function bdkMark(td, e, b, row) { return (b && b.hit(e, row)) ? td.replace(/<\/td>$/, bdkB(true) + '</td>') : td; }
  function bdkLine(b) {
    return '<div class="bdkLine">' + L('बाधक राशि ', 'Badhaka sign ') + '<b>' + rashiName(b.sign) + '</b> · ' + L('बाधक भाव ', 'Badhaka house ') + '<b>' + (b.bhava ? 'B' + pad2(b.bhava) + bdkB(false) : L('नहीं', 'none')) + '</b> · ' +
      L('भार ', 'held by ') + '<b>' + pNoHash(b.holder) + bdkB(true) + '</b>' + (b.nodes.length ? L(' · साथ में ', ' · with ') + '<b>' + b.nodes.map(pNoHash).join(', ') + bdkB(true) + '</b>' : '') + (b.holder !== b.lord ? L(' (स्वामी ' + pNoHash(b.lord) + ' मुक्त)', ' (lord ' + pNoHash(b.lord) + ' free)') : '') + '</div>';
  }
  function bdkCell(b, k) {
    if (k === b.holder) return L('बाधक भाव का ग्रह', 'Badhaka planet') + bdkB(true);
    var o = [];
    if (b.seated.indexOf(k) >= 0) o.push(L('बैठा', 'seated'));
    if (b.touch[k]) o.push((b.touch[k].main ? L('मुख्य ', 'main ') : L('उप ', 'sub ')) + b.touch[k].p + '%');
    return (o.join(' · ') || '—') + (b.nodes.indexOf(k) >= 0 ? bdkB(true) : '');
  }
  function bdkTip() { return L('लग्न की राशि से: चर 11वाँ, स्थिर 3रा, द्विस्वभाव 7वाँ। आयु, स्वास्थ्य और आचरण के प्रश्न में देखिए; धन, भूमि और काम के प्रश्न में नहीं।', 'From the Lagna sign: movable 11th, fixed 3rd, dual 7th. Use it for longevity, health and conduct; not for money, land or work.'); }
  function bdkWho(b) { return b.all.map(pNoHash).join(', '); }
  function bdkHouse(b) { return b.bhava ? 'B' + pad2(b.bhava) : L('भाव नहीं', 'no house'); }
  function bdkMain(b) { return L('मुख्य: ', 'Main: ') + (b.main.map(pNoHash).join(', ') || '—'); }
  function bdkValue(b) { return bdkWho(b) + bdkB(true) + ' · ' + bdkHouse(b) + (b.bhava ? bdkB(false) : ''); }
  function renderBadhak() {
    var pane = $('pBadhak'); if (!pane) return;
    var b = bdkOn() ? bdkCalc(RMODE) : null; pane.hidden = !b; if (!b) return;
    pane.title = bdkTip();
    $('rBdkV').innerHTML = bdkValue(b); $('rBdkN').textContent = bdkMain(b);
  }
  function bdkHtml(mode) {
    var b = bdkOn() ? bdkCalc(mode) : null; if (!b) return '';
    return '<div class="pBdk"><div class="pmt">' + esc(L('बाधक', 'Badhaka')) + '</div><div class="pmc">' + bdkValue(b) + '</div><div class="pmn">' + esc(bdkMain(b)) + '</div></div>';
  }
  // चार्ट (screen, print, PNG तीनों) में गोल B
  var BDK_CTX = null;
  function bdkTextW(t, size, w) {
    if (BDK_CTX === null) { try { BDK_CTX = document.createElement('canvas').getContext('2d') || false; } catch (e) { BDK_CTX = false; } }
    if (!BDK_CTX) return t.length * size * 0.58;
    BDK_CTX.font = w + ' ' + size + 'px sans-serif';
    return BDK_CTX.measureText(t).width;
  }
  function bdkSvg(cx, cy, r, full) {
    return '<g class="bdkG"><title>' + (full ? L('बाधक ग्रह', 'Badhaka planet') : L('बाधक घर', 'Badhaka house')) + '</title><circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r + '" fill="' + (full ? '#A7E8E0' : '#ffffff') + '" stroke="#14A098" stroke-width="1.3"/><text x="' + cx.toFixed(1) + '" y="' + (cy + r * 0.52).toFixed(1) + '" text-anchor="middle" font-size="' + (r * 1.45).toFixed(1) + '" font-weight="700" fill="#0B5F59">B</text></g>';
  }
  // पंक्ति पर कौन-सा चिह्न: 'g' = बाधक ग्रह, 'b' = बाधक घर
  function bdkKind(b, ln) { return !b ? '' : (ln.pl && b.all.indexOf(ln.pl) >= 0) ? 'g' : (ln.bh && ln.bh === b.bhava) ? 'b' : ''; }
  function renderBhava() {
    hidePlTip(); hideBhTip();
    var T = curT();
    var bc = T.tables.bhava[RMODE], sp = T.tables.special[RMODE];
    var i, n, html = '', B = (bdkOn() && !RTRANSIT) ? bdkCalc(RMODE) : null, bt = bdkOn() ? ' bdkT' : '';
    var hb = function (n) { return B && B.bhava === n ? bdkB(false) : ''; };
    if (RBHAVA_TAB === '159' || RBHAVA_TAB === '1579') {
      var key = RBHAVA_TAB === '159' ? 'list159' : 'list1579';
      var max = 0;
      for (n = 1; n <= 12; n++) { var ln = (bc[String(n)][key] || []).length; if (ln > max) max = ln; }
      var TM = RTRANSIT ? trRetro() : null;   // भाग B: भाव-पंक्तियों के सदस्य गोचर-ग्रह हैं
      for (n = 1; n <= 12; n++) {
        var list = bc[String(n)][key] || [];
        html += '<tr><td class="rlab" data-lord="' + n + '">B' + pad2(n) + hb(n) + '</td>';
        for (i = 0; i < max; i++) html += i ? entTd(list[i], i, TM) : bdkMark(entTd(list[i], i, TM), list[i], B);
        html += '</tr>';
      }
      $('rBhava').innerHTML = '<table class="coltbl' + bt + '">' + html + '</table>';
      return;
    }
    if (RBHAVA_TAB === 'brsss') {
      var maxB = 0;
      for (n = 1; n <= 12; n++) { var lb0 = (T.brsss && T.brsss[n - 1]) || []; if (lb0.length > maxB) maxB = lb0.length; }
      for (n = 1; n <= 12; n++) {
        var lb = (T.brsss && T.brsss[n - 1]) || [];
        html += '<tr><td class="rlab" data-lord="' + n + '">B' + pad2(n) + '</td>';
        for (i = 0; i < maxB; i++) html += '<td class="entc">' + (lb[i] ? esc(SHORT[lb[i]] || lb[i]) : '') + '</td>';   // इस तालिका में नक्षत्र-टिप नहीं
        html += '</tr>';
      }
      $('rBhava').innerHTML = '<table class="coltbl">' + html + '</table>';
      return;
    }
    var TM2 = RTRANSIT ? trRetro() : null;   // भाग B: SPECIAL के सदस्य गोचर-ग्रह हैं
    html += '<tr><th></th><th>' + L('स्वामी', 'LORD') + '</th><th>' + L('बैठे ग्रह (A)', 'PLANETS(A)') + '</th><th>' + L('तारा (A) में', 'IN STAR OF A') + '</th><th>' + L('फलदाता', 'LORDSHIP') + '</th></tr>';
    for (n = 1; n <= 12; n++) {
      var inb = (sp.inBhava[n] || []).map(function (x) { return codeFor(x.key, RTRANSIT, TM2); }).join(', ') || '—';
      var instar = (sp.inStarOf[n] || []).map(function (k) { return codeFor(k, RTRANSIT, TM2); }).join(', ') || '—';
      html += '<tr><td class="rlab" data-lord="' + n + '">B' + pad2(n) + hb(n) + '</td><td class="entc plbtn" data-pl="' + sp.lords[n] + '">' + pNoHash(sp.lords[n]) + '</td><td class="entc">' + inb + '</td><td class="entc">' + instar + '</td><td class="entc">' + pNoHash(sp.directors[n]) + '</td></tr>';
    }
    $('rBhava').innerHTML = (B ? bdkLine(B) : '') + '<table class="coltbl">' + html + '</table>';
  }
  function renderPlanet() {
    hidePlTip(); hideBhTip();
    var T = curT();
    var pc = T.tables.planet[RMODE], sp = T.tables.special[RMODE];
    var astro = (T.astro && T.astro[RMODE]) || {};
    var i, html = '', B = (bdkOn() && !RTRANSIT) ? bdkCalc(RMODE) : null, bt = bdkOn() ? ' bdkT' : '';
    if (RPLANET_TAB === '1579' || RPLANET_TAB === '159') {
      var key = RPLANET_TAB === '1579' ? 'list1579' : 'list159';
      var max = 0;
      RESULT.order.forEach(function (k) { var ln = ((pc[k] || {})[key] || []).length; if (ln > max) max = ln; });
      var cols = Math.max(7, max);
      RESULT.order.forEach(function (k) {
        var list = (pc[k] || {})[key] || [];
        html += '<tr><td class="rlab plbtn" data-pl="' + k + '">' + pLab(k) + '</td>';
        for (i = 0; i < cols; i++) { var td = entTd(list[i], i, undefined, RTRANSIT ? null : RMODE); html += i ? td : bdkMark(td, list[i], B, k); }
        var partner = astro[k];
        html += '<td class="entc cep">' + (partner ? esc(codeFor(partner, RTRANSIT)) : '—') + '</td>';
        html += '</tr>';
      });
      $('rPlanet').innerHTML = '<table class="coltbl' + bt + '">' + html + '</table>';
      return;
    }
    if (RPLANET_TAB === 'r311') {
      // सादी गहरी-नीली प्रविष्टियाँ — कोई प्रतिशत/भूमिका-रंग नहीं (सर जैसा)
      var tg = (RESULT.tables.r311 && RESULT.tables.r311[RMODE]) || {};
      var maxT = 0;
      RESULT.order.forEach(function (k) { var ln = (tg[k] || []).length; if (ln > maxT) maxT = ln; });
      var colsT = Math.max(7, maxT);
      RESULT.order.forEach(function (k) {
        var list = tg[k] || [];
        html += '<tr><td class="rlab plbtn" data-pl="' + k + '">' + pLabNat(k) + '</td>';
        for (i = 0; i < colsT; i++) {
          var e = list[i];
          html += '<td class="entc tgc"' + (e ? ' data-tg="' + e.side + '|' + e.gap + '"' : '') + '>' + (e ? esc(pCode(e.key)) : '') + '</td>';
        }
        html += '</tr>';
      });
      $('rPlanet').innerHTML = '<table class="coltbl">' + html + '</table>';
      return;
    }
    if (RPLANET_TAB === 'special') {
      html += '<tr><th></th><th>' + L('स्वामी', 'LORD') + '</th><th>' + L('बैठा → देता', 'sits → gives') + '</th><th>' + L('तारा', 'STAR') + '</th><th>' + L('फलदाता', 'LORDSHIP') + '</th>' + (B ? '<th title="' + esc(bdkTip()) + '">' + L('बाधक', 'BADHAKA') + '</th>' : '') + '</tr>';
      RESULT.order.forEach(function (k) {
        var r = sp.rows[k] || {};
        var owns = (r.owns && r.owns.length) ? r.owns.join(',') : '—';
        var gives = (r.gives && r.gives.length) ? r.gives.join(',') : '—';
        var sits = (r.sitsAt != null) ? pad2(r.sitsAt) + ' → ' + gives : gives;
        var star = r.starLord ? pNoHash(r.starLord) + ' - ' + r.starAt : '—';
        var sg = (r.starGives && r.starGives.length) ? r.starGives.join(',') : '—';
        html += '<tr><td class="rlab plbtn" data-pl="' + k + '">' + pSpecLab(k) + '</td><td class="entc">' + owns + '</td><td class="entc">' + sits + '</td><td class="entc">' + star + '</td><td class="entc">' + sg + '</td>' + (B ? '<td class="entc bdkC">' + bdkCell(B, k) + '</td>' : '') + '</tr>';
      });
      $('rPlanet').innerHTML = (B ? bdkLine(B) : '') + '<table class="coltbl">' + html + '</table>';
      return;
    }
    var maxP = 0;
    RESULT.order.forEach(function (k) { var ln = (T.prsss[k] || []).length; if (ln > maxP) maxP = ln; });
    RESULT.order.forEach(function (k) {
      var lb = T.prsss[k] || [];
      html += '<tr><td class="rlab">' + pLab(k) + '</td>';
      for (i = 0; i < maxP; i++) html += '<td class="entc">' + (lb[i] ? esc(codeFor(lb[i], RTRANSIT)) : '') + '</td>';   // इस तालिका में नक्षत्र-टिप नहीं
      html += '</tr>';
    });
    $('rPlanet').innerHTML = '<table class="coltbl">' + html + '</table>';
  }
  var RDASHA_MI = null, RDASHA_BI = null, DASHA_ROW_CLICK = null;
  // सुधार-राउंड 11: दशा/भुक्ति/अंतर manually चुनकर देखना — किसी भी पंक्ति पर क्लिक = अंदर खुलना।
  function renderDasha() {
    var d = RESULT.dasha;
    var runMI = d.running.mahaIndex, runBI = d.running.bhukthiIndex, runAI = d.running.andhiramIndex;
    var selMI = (RDASHA_MI != null) ? RDASHA_MI : runMI;
    var selBI = (RDASHA_BI != null) ? RDASHA_BI : runBI;
    var mahaRow = (selMI != null && selMI >= 0 && d.mahadashas[selMI]) ? d.mahadashas[selMI] : null;
    var bhRow = (mahaRow && mahaRow.bhukthis && selBI != null && selBI >= 0 && mahaRow.bhukthis[selBI]) ? mahaRow.bhukthis[selBI] : null;
    var list = [], hi = -1, sel = -1, note = '';
    DASHA_ROW_CLICK = null;
    if (RDASHA_TAB === 'maha') {
      list = d.mahadashas; hi = runMI; sel = (RDASHA_MI != null) ? RDASHA_MI : -1;
      note = L('किसी दशा-पंक्ति पर क्लिक करें — उसकी भुक्तियाँ खुलेंगी।', 'Click a dasha row — its bhuktis will open.');
      DASHA_ROW_CLICK = function (i) { RDASHA_MI = i; RDASHA_BI = null; RDASHA_TAB = 'bhukthi'; setTabs('rDashaTabs', RDASHA_TAB); renderDasha(); };
    } else if (RDASHA_TAB === 'bhukthi') {
      list = (mahaRow && mahaRow.bhukthis) || []; hi = (selMI === runMI) ? runBI : -1; sel = (RDASHA_BI != null) ? RDASHA_BI : -1;
      note = (mahaRow ? planetName(mahaRow.lord) + L(' महादशा — किसी भुक्ति पर क्लिक करें, उसके अंतर खुलेंगे।', ' mahadasha — click a bhukti to open its andhirams.') : '');
      DASHA_ROW_CLICK = function (i) { if (!list[i] || list[i].blank) return; RDASHA_BI = i; RDASHA_TAB = 'andhiram'; setTabs('rDashaTabs', RDASHA_TAB); renderDasha(); };
    } else {
      list = (bhRow && bhRow.andhirams) || []; hi = (selMI === runMI && selBI === runBI) ? runAI : -1;
      note = (mahaRow && bhRow) ? (planetName(mahaRow.lord) + ' → ' + planetName(bhRow.lord) + L(' भुक्ति — सभी अंतर', ' bhukti — all andhirams')) : '';
    }
    var path = '<div class="dnote">' + esc(note);
    if (RDASHA_MI != null || RDASHA_BI != null) path += '<button class="btn small" id="dashRunBtn">' + L('↺ चल रही पर लौटें', '↺ Back to current') + '</button>';
    path += '</div>';
    if (!list.length) { $('rDasha').innerHTML = path + '<div class="note" style="margin:4px 2px">' + L('इस चयन की भुक्ति/अंतर उपलब्ध नहीं।', 'Bhukti/Antar not available for this selection.') + '</div>'; return; }
    var head = '<tr><th>' + T(DASHA_TH[RDASHA_TAB]) + '</th><th>' + L('अंत तिथि', 'End Date') + '</th><th>' + L('आयु', 'Age') + '</th></tr>';
    function partRows(from, to) {
      var rows = '';
      for (var i = from; i < to; i++) {
        var r = list[i];
        var lord = r.blank ? '—' : planetName(r.lord);
        var cls = (i === hi) ? 'cur' : ((i === sel) ? 'sel' : '');
        if (DASHA_ROW_CLICK) cls = (cls ? cls + ' ' : '') + 'drow';
        rows += '<tr' + (cls ? ' class="' + cls + '"' : '') + ' data-i="' + i + '"><td>' + lord + '</td><td>' + fmtISO(r.endISO) + '</td><td>' + (r.age ? (r.age.y + 'Y-' + r.age.m + 'M-' + r.age.d + 'D') : '—') + '</td></tr>';
      }
      return rows;
    }
    var half = Math.ceil(list.length / 2);
    $('rDasha').innerHTML = path + '<div class="dcols one"><table>' + head + partRows(0, list.length) + '</table></div>';
  }
  function renderResult() {
    renderParivartan(); renderChart();
    $('rModeA').textContent = RMODE; $('rModeB').textContent = RMODE;
    renderBhava(); renderPlanet(); renderDasha();
    $('rTransitPlace').textContent = recPlace(RESULT_REC) + (recState(RESULT_REC) ? ', ' + recState(RESULT_REC) : '');
  }
  // web पर engine पीछे-पीछे (async) आता है — ज़रूरत पड़े तो उसका इंतज़ार करो
  // kl-02: patient = true → कोई समय-सीमा नहीं (link वाली कुंडली धीमे mobile data पर भी खुले)
  async function ensureEngine(maxMs, patient) {
    if (window.BNNEngine) return true;
    var p = window.__bnnEngineReady;
    if (p && p.then) {
      if (patient) { try { await p; } catch (e) {} }
      else { try { await Promise.race([p, new Promise(function (r) { setTimeout(r, maxMs || 20000) })]); } catch (e) {} }
    }
    return !!window.BNNEngine;
  }
  async function openResult(rec, opts) {
    opts = opts || {};
    var demo = !!rec.guideDemo;                  // गाइड की नमूना कुंडली tab नहीं बनती
    var tab = demo ? null : tabFind(rec);
    if (tab && tab.key === tabCalcKey(rec)) {    // पहले से खुली है, विवरण वही — उसी tab पर जाओ
      tab.rec = rec; if (tab === TAB) RESULT_REC = rec;
      tabGo(tab);
      return true;
    }
    if (!demo && !tabRoom(rec)) return false;
    if (!window.BNNEngine) {
      toast(L('गणना इंजन तैयार हो रहा है…', 'Preparing the calculation engine…'));
      var okE = await ensureEngine(opts.patient ? 0 : 25000, !!opts.patient);
      if (!okE) { toast(L('गणना इंजन लोड नहीं हुआ', 'Calculation engine not loaded')); return false; }
    }
    try {
      toast(L('⏳ गणना हो रही है…', '⏳ Calculating…'));
      var res = await window.BNNEngine.compute(rec);
      if (!demo) {                               // इंतज़ार के बीच tab खुले/बंद हुए हों — फिर देखो
        tab = tabFind(rec);
        if (!tab && !tabRoom(rec)) return false;
      }
      tabSnap();
      if (!opts.fromLink) clearLinkBar();        // सामान्य कुंडली खुली — link की पट्टी हटा दो
      else { if (TAB) dropLinkHash(); LINK = null; }
      if (!demo && !tab) { tab = {}; TABS.push(tab); }
      if (tab) { tab.rec = rec; tab.result = res; tab.key = tabCalcKey(rec); tab.link = null; }
      TAB = tab;
      RESULT = res; RESULT_REC = rec; window.BNN_LAST = res;
      RTRANSIT = false; // चरण 4.3: नई कुंडली खुलने पर गोचर मोड बंद
      RMODE = (Number(ageFrom(rec.date)) >= 30) ? 'AP' : 'BP';
      RCHART = (SETTINGS.chartDefault === 'south') ? 'south' : 'north'; RBHAVA_TAB = '159'; RPLANET_TAB = '1579'; RDASHA_TAB = 'maha'; RDASHA_MI = null; RDASHA_BI = null;
      setTabs('rBhavaTabs', RBHAVA_TAB); setTabs('rPlanetTabs', RPLANET_TAB); setTabs('rDashaTabs', RDASHA_TAB);
      setModeTabs(); renderResult(); showView('result'); setResScroll(null);
      RST = { group: 'sg', birth: 'sun', mode: '1579', result: null };
      setTabsAttr('rStGroups', 'g', RST.group); setTabsAttr('rStBirth', 'p', RST.birth); setTabsAttr('rStMode', 'm', RST.mode);
      syncStModeRow();
      var rng = stDateRange();
      $('stStart').value = isoToDMY(rng.s); $('stEnd').value = isoToDMY(rng.e);
      try { if ($('stStart').__dtRefresh) $('stStart').__dtRefresh(); if ($('stEnd').__dtRefresh) $('stEnd').__dtRefresh(); document.dispatchEvent(new Event('bnn:skel')); } catch (e) {}   // ढाँचा + आख़िरी सही मान (राउंड 65 / 09-ग, 09-घ · kl-02: __dtRefresh)
      computeTransitAt(null);
      runSpecial();
      toast(L('✅ कुंडली तैयार — ', '✅ Kundli ready — ') + (rec.name || (L('संदर्भ ', 'Ref ') + rec.ref)));
      return true;
    } catch (e) {
      console.error(e);
      toast(L('गणना नहीं हो सकी — ', 'Calculation failed — ') + e.message);
      return false;
    }
  }

  // ---------- जन्मपत्री-tabs: कई कुंडलियाँ साथ खुली, सामने एक ----------
  // • हर tab अपनी पूरी स्थिति रखता है (परिणाम, AP/BP, चुनी तालिकाएँ, गोचर-समय, स्पेशल ट्रांज़िट, scroll)।
  //   सामने वाले tab की स्थिति ऊपर के चर (RESULT, RMODE …) में रहती है; हटते समय tabSnap() उसे tab में
  //   रखता है और tabLoad() लौटाता है — दोबारा गणना नहीं होती।
  // • tabs केवल इसी बार के लिए हैं; software बंद करने पर नहीं बचते। ✕ से सहेजी कुंडली नहीं मिटती।
  var TAB_MAX = 6, TABS = [], TAB = null;
  var FORM_SIG = null, GOCHAR_LIVE = { t: null, w: null };

  function tabCalcKey(r) {
    return JSON.stringify([r.gender || 'पुरुष', r.date, r.time, Number(r.lat), Number(r.lon), Number(r.gmt), Number(r.dst || 0), r.tz || '']);
  }
  function tabSaved(t) {
    if (t.rec.id) for (var i = 0; i < state.records.length; i++) if (state.records[i].id === t.rec.id) return state.records[i];
    return null;
  }
  function tabFind(rec) {
    var k = tabCalcKey(rec);
    for (var i = 0; i < TABS.length; i++) {
      var r = TABS[i].rec;
      if (r === rec || (rec.id && r.id === rec.id)) return TABS[i];
      if (!rec.id && !r.id && r.name === rec.name && TABS[i].key === k) return TABS[i];   // वही link दोबारा
    }
    return null;
  }
  function tabOfResult(res) { for (var i = 0; i < TABS.length; i++) if (TABS[i].result === res) return TABS[i]; return null; }
  function transitOnFor(res) { if (RESULT === res) return RTRANSIT; var t = tabOfResult(res); return !!(t && t.transit); }
  function tabRoom(rec) {
    if (TABS.length < TAB_MAX || tabFind(rec)) return true;
    toast(L(TAB_MAX + ' कुंडलियाँ खुली हैं — पहले कोई एक बंद करें', TAB_MAX + ' kundlis are open — close one first'));
    return false;
  }
  function tabTitle(t) {
    var r = tabSaved(t) || t.rec;
    return String(r.name || '').trim() || (L('संदर्भ ', 'Ref ') + r.ref);
  }

  // phone और website पर page ख़ुद scroll होता है, software में .result — दोनों याद रखो
  function resScroll() { return { v: $('viewResult').scrollTop, w: window.pageYOffset || 0 }; }
  function setResScroll(p) {
    $('viewResult').scrollTop = p ? p.v : 0;
    try { window.scrollTo(0, p ? p.w : 0); } catch (e) {}
  }
  function flushGocharLive() {
    var w = GOCHAR_LIVE.w;
    clearTimeout(GOCHAR_LIVE.t); GOCHAR_LIVE.w = null;
    if (w) computeTransitAt(w, { keepField: true });
  }
  function tabSnap() {
    if (!TAB) return;
    flushGocharLive();                           // अभी-अभी लिखा समय इसी कुंडली पर लगे
    ['gocharTime', 'stStart', 'stEnd'].forEach(function (id) {
      var m = $(id).__mask; if (m && m.incomplete()) m.commit({ requireFull: true });   // अधूरा मान → पिछला सही
    });
    var t = TAB;
    t.result = RESULT; t.rec = RESULT_REC; t.mode = RMODE; t.chart = RCHART; t.transit = RTRANSIT;
    t.bhava = RBHAVA_TAB; t.planet = RPLANET_TAB; t.dasha = RDASHA_TAB; t.mi = RDASHA_MI; t.bi = RDASHA_BI;
    t.rst = RST; t.link = LINK;
    t.hash = /^#k=/.test(location.hash || '') ? location.hash : '';
    t.gochar = $('gocharTime').value; t.st0 = $('stStart').value; t.st1 = $('stEnd').value;
    if (!$('viewResult').hidden) t.scroll = resScroll();
  }
  function setGoodField(id, v) {
    var el = $(id);
    el.value = v || ''; el.dispatchEvent(new Event('dtsetgood'));
    if (el.__dtRefresh) el.__dtRefresh();
  }
  function tabLoad(t) {
    TAB = t;
    RESULT = t.result; RESULT_REC = t.rec; window.BNN_LAST = t.result;
    RMODE = t.mode; RCHART = t.chart; RTRANSIT = t.transit;
    RBHAVA_TAB = t.bhava; RPLANET_TAB = t.planet; RDASHA_TAB = t.dasha; RDASHA_MI = t.mi; RDASHA_BI = t.bi;
    RST = t.rst; LINK = t.link || null;
    setTabs('rBhavaTabs', RBHAVA_TAB); setTabs('rPlanetTabs', RPLANET_TAB); setTabs('rDashaTabs', RDASHA_TAB);
    setModeTabs(); renderResult();
    setTabsAttr('rStGroups', 'g', RST.group); setTabsAttr('rStBirth', 'p', RST.birth); syncStModeRow();
    setGoodField('gocharTime', t.gochar); setGoodField('stStart', t.st0); setGoodField('stEnd', t.st1);
    $('rGocharWhen').textContent = RESULT.transitWall ? fmtWall(RESULT.transitWall) : '';
    paintSt();
    if (t.hash && LINK && !LINK.savedRef) setLinkHash(t.hash); else dropLinkHash();
  }
  function tabGo(t) {
    if (document.body.classList.contains('printing')) return;
    var cur = tabSaved(t);
    if (cur && cur !== t.rec) {                  // form में विवरण बदलकर सहेजे गए हैं
      if (tabCalcKey(cur) !== t.key) { openResult(cur); return; }
      t.rec = cur; if (t === TAB) RESULT_REC = cur;
    }
    if (t === TAB && !$('viewResult').hidden) return;
    tabSnap(); tabLoad(t);
    var pos = t.scroll;
    showView('result'); setResScroll(pos); syncLinkBar();
  }
  function tabClose(t) {
    var i = TABS.indexOf(t); if (i < 0) return;
    TABS.splice(i, 1);
    if (t !== TAB) { renderTabs(); return; }
    var shown = !$('viewResult').hidden, next = TABS[i] || TABS[i - 1] || null;
    clearTimeout(GOCHAR_LIVE.t); GOCHAR_LIVE.w = null;
    TAB = null; LINK = null; dropLinkHash();
    if (next) {
      tabLoad(next);
      if (shown) { var pos = next.scroll; showView('result'); setResScroll(pos); } else renderTabs();
    } else {
      RESULT = null; RESULT_REC = null; RST = null; RTRANSIT = false; window.BNN_LAST = null;
      showView('form');
    }
    syncLinkBar();
  }
  function tabForget(id) {                       // सहेजी कुंडली मिटी → उसका tab भी बंद
    for (var i = TABS.length - 1; i >= 0; i--) if (TABS[i].rec.id === id) tabClose(TABS[i]);
  }

  // form में कुछ लिखा है जो अभी सहेजा नहीं? तो उसे कभी न हटाओ
  function formSig() {
    var g = ''; [].forEach.call(document.getElementsByName('gender'), function (x) { if (x.checked) g = x.value; });
    return ['fName', 'fMobile', 'fGroup', 'fFamily', 'fDate', 'fTime', 'fPlace', 'fLat', 'fLon'].map(function (id) { return $(id).value; }).concat(g).join('|');
  }
  function formDirty() {
    if (FORM_SIG !== null) return formSig() !== FORM_SIG;
    return !!($('fName').value || /\d/.test($('fDate').value + $('fTime').value));
  }
  function backToForm() {
    if (LINK) { backFromLink(); return; }        // kl-02: link वाली कुंडली से पीछे — hash हटे, “फिर खोलें” रहे
    showView('form');
    // form में वही कुंडली दिखे जिससे लौटे हैं
    if (TAB && TAB.rec.id && TAB.rec.id !== currentId && tabSaved(TAB) && !formDirty()) loadRecord(TAB.rec.id);
  }

  function renderTabs() {
    var bar = $('tabStrip'); if (!bar) return;
    bar.hidden = !TABS.length;
    if (!TABS.length) { bar.innerHTML = ''; closeTabPick(); return; }
    var shown = !$('viewResult').hidden, x0 = bar.scrollLeft, h = '';
    TABS.forEach(function (t, i) {
      var r = tabSaved(t) || t.rec, on = shown && t === TAB, nm = esc(tabTitle(t));
      h += '<span class="ktab' + (on ? ' on' : '') + '"><button type="button" class="kgo" data-go="' + i + '"' + (on ? ' aria-current="true"' : '') +
        ' title="' + nm + ' · ' + esc(r.date || '') + ' ' + esc(r.time || '') + '">' + nm + '</button>' +
        '<button type="button" class="kx" data-x="' + i + '" title="' + L('tab बंद करें (कुंडली सुरक्षित रहेगी)', 'Close tab (the kundli stays saved)') + '" aria-label="' + L('बंद करें: ', 'Close: ') + nm + '">✕</button></span>';
    });
    h += '<button type="button" class="kadd" id="tabAdd">' + L('＋ कुंडली खोलें', '＋ Open Kundli') + '</button>';
    if (TABS.length >= 2) h += '<button type="button" class="kadd" id="tabFam">' + L('👪 परिवार save करें', '👪 Save as family') + '</button>';
    bar.innerHTML = h;
    bar.scrollLeft = x0;
    var a = bar.querySelector('.ktab.on');
    if (a) {                                     // फ़ोन: चुना हुआ tab दिखता रहे
      var br = bar.getBoundingClientRect(), ar = a.getBoundingClientRect(), pad = $('tabAdd').offsetWidth + 8;
      if (ar.left < br.left) bar.scrollLeft += ar.left - br.left - 8;
      else if (ar.right > br.right - pad) bar.scrollLeft += ar.right - br.right + pad;
    }
  }

  // ＋ की छोटी सूची: खोजो → दबाओ → कुंडली सीधे नए tab में
  function closeTabPick() { var w = document.getElementById('tabPick'); if (w) w.remove(); }
  function openTabPick() {
    closeTabPick();
    if (TABS.length >= TAB_MAX) { tabRoom({}); return; }
    var w = document.createElement('div');
    w.id = 'tabPick';
    w.innerHTML = '<div class="tpBox" role="dialog" aria-label="' + L('कुंडली खोलें', 'Open Kundli') + '">' +
      '<input class="inp" id="tpQ" autocomplete="off" placeholder="' + L('नाम, संदर्भ, परिवार या मोबाइल…', 'Name, Ref, family or mobile…') + '">' +
      '<div id="tpList"></div>' +
      '<button type="button" class="btn amber" id="tpNew">' + L('नई जन्मपत्री बनाएँ', 'Create a new kundli') + '</button></div>';
    document.body.appendChild(w);
    var box = w.firstChild, r = $('tabAdd').getBoundingClientRect(), vw = document.documentElement.clientWidth;
    box.style.top = (r.bottom + 4) + 'px';
    box.style.left = Math.max(8, Math.min(r.left, vw - box.offsetWidth - 8)) + 'px';
    var FAMS = families();
    function list() {
      var q = $('tpQ').value.trim().toLowerCase(), MAXR = 100;
      var rows = state.records.filter(function (x) {
        return !q || [x.ref, x.name || '', x.family || '', x.mobile || ''].join(' ').toLowerCase().indexOf(q) > -1;
      }).sort(function (a, b) { return (b.ref || 0) - (a.ref || 0); });
      var h = rows.slice(0, MAXR).map(function (x) {
        return '<button type="button" class="tpRow" data-id="' + x.id + '"><b>' + (x.ref == null ? '' : x.ref) + '</b><span class="tpN">' + esc(x.name || '—') + '</span><span class="tpD">' + esc(x.date || '') + '</span>' +
          (tabFind(x) ? '<span class="tpO">' + L('खुली है', 'open') + '</span>' : '') + '</button>';
      }).join('');
      if (rows.length > MAXR) h += '<div class="tpNote">' + L('और ' + (rows.length - MAXR) + ' हैं — ऊपर नाम लिखकर खोजें', (rows.length - MAXR) + ' more — type a name above to search') + '</div>';
      h = famRowsHtml(q, FAMS) + h;
      $('tpList').innerHTML = h || '<div class="tpNote">' + L('कोई कुंडली नहीं मिली।', 'No kundli found.') + '</div>';
    }
    list();
    $('tpQ').addEventListener('input', list);
    $('tpQ').addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      var f = $('tpList').querySelector('.tpRow'); if (f) f.click();
    });
    w.addEventListener('mousedown', function (ev) { if (ev.target === w) closeTabPick(); });
    $('tpList').addEventListener('click', function (ev) {
      var fb = ev.target.closest('.famRow');
      if (fb) { var f = FAMS[+fb.getAttribute('data-fam')]; closeTabPick(); openFamily(f.recs, f.recs[0].id); return; }
      var b = ev.target.closest('.tpRow'); if (!b) return;
      var id = +b.getAttribute('data-id'), rec = null;
      state.records.forEach(function (x) { if (x.id === id) rec = x; });
      closeTabPick();
      if (rec) openResult(rec);
    });
    $('tpNew').addEventListener('click', function () {
      closeTabPick();
      if (LINK) backFromLink(); else showView('form');
      if (currentId || !formDirty()) newKundli();   // आधी लिखी नई कुंडली बनी रहे
      $('fName').focus();
    });
    $('tpQ').focus();
  }
  function initTabs() {
    var bar = $('tabStrip'); if (!bar) return;
    bar.addEventListener('click', function (ev) {
      var x = ev.target.closest('[data-x]'), g = ev.target.closest('[data-go]');
      if (x) tabClose(TABS[+x.getAttribute('data-x')]);
      else if (g) tabGo(TABS[+g.getAttribute('data-go')]);
      else if (ev.target.closest('#tabAdd')) openTabPick();
      else if (ev.target.closest('#tabFam')) openFamilySave();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && document.getElementById('tabPick')) { ev.stopPropagation(); closeTabPick(); return; }
      // Ctrl/Cmd + 1…6 — केवल software में (browser में यह उसका अपना shortcut है)
      if (!(window.desktop && window.desktop.isDesktop) || !(ev.ctrlKey || ev.metaKey) || ev.altKey || ev.shiftKey) return;
      var m = /^(?:Digit|Numpad)([1-6])$/.exec(ev.code || ''), t = m && TABS[+m[1] - 1];
      if (!t || document.querySelector('.modalWrap:not([hidden]),.tmWrap:not([hidden]),.gdWrap:not([hidden]),#cnfModal,#owModal,.famWrap')) return;
      ev.preventDefault(); closeTabPick(); tabGo(t);
    }, true);
  }

  // ---------- kl-02: विशेष link (#k=1&…) से कुंडली ----------
  // ढाँचा: #k=1&n=नाम&g=M|F&d=YYYY-MM-DD&t=HH:MM[:SS]&lat=..&lon=..&tz=..&dst=..&pl=..&gd=..&gt=..
  // • यह साझा function है — desktop (kl-03 “link से खोलें”) भी इसी से पढ़ेगा।
  // • tz = जन्म के समय का **मानक offset** (जैसे भारत 5.5), dst = उसके ऊपर DST (जैसे न्यूयॉर्क गर्मी 1) —
  //   app के gmt/dst वाला ही हिसाब, ताकि link और हाथ से भरी कुंडली हूबहू एक हों।
  // • अपने-आप कुछ नहीं खुलता; खोलना init में, सिर्फ़ browser में।
  var KLINK_VER = '1';
  function klinkFail(code, field) { return { ok: false, err: { code: code, field: field || '' } }; }
  function klinkErrText(e) {
    var c = e && e.code;
    var miss = 'यह link अधूरा है — ', missE = 'This link is incomplete — ';
    if (c === 'no-k') return L(miss + 'इसमें #k=1 नहीं मिला (पूरा link copy करें)', missE + 'no #k=1 found (copy the full link)');
    if (c === 'ver') return L('यह link किसी दूसरे संस्करण का है — यह संस्करण उसे नहीं पढ़ सकता', 'This link is from another version — this version cannot read it');
    if (c === 'g') return L(miss + 'लिंग (g) नहीं मिला — M या F लिखा होना चाहिए', missE + 'gender (g) missing — it must say M or F');
    if (c === 'd') return L(miss + 'जन्म-तारीख़ (d) नहीं मिली', missE + 'birth date (d) missing');
    if (c === 't') return L(miss + 'जन्म-समय (t) नहीं मिला', missE + 'birth time (t) missing');
    if (c === 'lat') return L(miss + 'अक्षांश (lat) नहीं मिला', missE + 'latitude (lat) missing');
    if (c === 'lon') return L(miss + 'देशांतर (lon) नहीं मिला', missE + 'longitude (lon) missing');
    if (c === 'tz') return L(miss + 'टाइम-ज़ोन (tz) नहीं मिला', missE + 'time zone (tz) missing');
    var bad = 'यह link ग़लत है — ', badE = 'This link is wrong — ';
    if (c === 'd-bad') return L(bad + 'तारीख़ सही YYYY-MM-DD में होनी चाहिए (जैसे 1980-01-22)', badE + 'the date must be a real YYYY-MM-DD date (e.g. 1980-01-22)');
    if (c === 't-bad') return L(bad + 'समय HH:MM या HH:MM:SS में होना चाहिए (जैसे 20:30)', badE + 'the time must be HH:MM or HH:MM:SS (e.g. 20:30)');
    if (c === 'lat-bad') return L(bad + 'अक्षांश −90 से +90 के बीच होना चाहिए', badE + 'latitude must be between −90 and +90');
    if (c === 'lon-bad') return L(bad + 'देशांतर −180 से +180 के बीच होना चाहिए', badE + 'longitude must be between −180 and +180');
    if (c === 'tz-bad') return L(bad + 'टाइम-ज़ोन −12 से +14 घंटे के बीच होना चाहिए', badE + 'the time zone must be between −12 and +14 hours');
    if (c === 'dst-bad') return L(bad + 'DST −3 से +3 घंटे के बीच होना चाहिए', badE + 'DST must be between −3 and +3 hours');
    if (c === 'gd-bad') return L(bad + 'गोचर तारीख़ (gd) YYYY-MM-DD में नहीं है', badE + 'the transit date (gd) is not YYYY-MM-DD');
    if (c === 'gt-bad') return L(bad + 'गोचर समय (gt) HH:MM में नहीं है', badE + 'the transit time (gt) is not HH:MM');
    return L(miss + 'इसे फिर से पूरा copy करें', missE + 'copy the full link again');
  }
  function klinkNum(v) {
    var s = String(v == null ? '' : v).trim().replace(',', '.');
    if (!s) return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }
  function klinkDateOK(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim()); if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1800 || y > 2400) return null;
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return { y: y, m: mo, d: d };
  }
  function klinkTimeOK(s) {
    var m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(s || '').trim()); if (!m) return null;
    var h = +m[1], mi = +m[2], se = +(m[3] || 0);
    if (h > 23 || mi > 59 || se > 59) return null;
    return { h: h, mi: mi, s: se };
  }
  function klinkGender(v) {
    var s = String(v || '').trim().toLowerCase();
    if (s === 'm' || s === 'male' || s === 'पुरुष' || s === 'purush') return 'पुरुष';
    if (s === 'f' || s === 'female' || s === 'स्त्री' || s === 'stri') return 'स्त्री';
    return null;
  }
  function parseKundliLink(text) {
    var s = String(text == null ? '' : text).trim();
    if (!s) return klinkFail('no-k', 'k');
    var frag = '';
    var i = s.indexOf('#');
    if (i >= 0) frag = s.slice(i + 1);
    else if (/^(\?)?k=/.test(s)) frag = s.replace(/^\?/, '');         // सिर्फ़ “k=1&…” भी चले (desktop में चिपकाने के लिए)
    if (!frag) return klinkFail('no-k', 'k');
    var q; try { q = new URLSearchParams(frag); } catch (e) { return klinkFail('no-k', 'k'); }
    var k = q.get('k');
    if (k == null || String(k).trim() === '') return klinkFail('no-k', 'k');
    if (String(k).trim() !== KLINK_VER) return klinkFail('ver', 'k');
    var g = klinkGender(q.get('g'));
    if (!g) return klinkFail('g', 'g');
    var dRaw = String(q.get('d') || '').trim();
    if (!dRaw) return klinkFail('d', 'd');
    if (!klinkDateOK(dRaw)) return klinkFail('d-bad', 'd');
    var tRaw = String(q.get('t') || '').trim();
    if (!tRaw) return klinkFail('t', 't');
    var t = klinkTimeOK(tRaw);
    if (!t) return klinkFail('t-bad', 't');
    var latRaw = q.get('lat'), lonRaw = q.get('lon'), tzRaw = q.get('tz');
    if (latRaw == null || String(latRaw).trim() === '') return klinkFail('lat', 'lat');
    if (lonRaw == null || String(lonRaw).trim() === '') return klinkFail('lon', 'lon');
    if (tzRaw == null || String(tzRaw).trim() === '') return klinkFail('tz', 'tz');
    var lat = klinkNum(latRaw), lon = klinkNum(lonRaw), tzv = klinkNum(tzRaw);
    if (lat === null || lat < -90 || lat > 90) return klinkFail('lat-bad', 'lat');
    if (lon === null || lon < -180 || lon > 180) return klinkFail('lon-bad', 'lon');
    if (tzv === null || tzv < -12 || tzv > 14) return klinkFail('tz-bad', 'tz');
    var dst = 0;
    if (q.get('dst') != null && String(q.get('dst')).trim() !== '') {
      dst = klinkNum(q.get('dst'));
      if (dst === null || dst < -3 || dst > 3) return klinkFail('dst-bad', 'dst');
    }
    var gd = '';
    var gdRaw = String(q.get('gd') || '').trim();
    if (gdRaw) { if (!klinkDateOK(gdRaw)) return klinkFail('gd-bad', 'gd'); gd = gdRaw; }
    var gt = '';
    var gtRaw = String(q.get('gt') || '').trim();
    if (gtRaw) {
      var gtq = klinkTimeOK(gtRaw);
      if (!gtq) return klinkFail('gt-bad', 'gt');
      gt = pad2(gtq.h) + ':' + pad2(gtq.mi) + (gtq.s ? ':' + pad2(gtq.s) : '');
    }
    return {
      ok: true,
      link: {
        ver: KLINK_VER,
        name: String(q.get('n') || '').trim().slice(0, 80),
        gender: g,
        date: dRaw,
        time: pad2(t.h) + ':' + pad2(t.mi) + ':' + pad2(t.s),
        lat: lat, lon: lon, tz: tzv, dst: Math.round(dst * 3600) / 3600,
        place: String(q.get('pl') || '').trim().slice(0, 80),
        gd: gd, gt: gt
      }
    };
  }
  // link के मान → app का अपना record (वही ढाँचा जो सहेजी कुंडली का होता है)
  function recFromLink(p) {
    var d = p.date.split('-');
    var gmt = Math.round(p.tz * 3600) / 3600;
    return {
      ref: '—', name: p.name || L('उदाहरण कुंडली', 'Sample Kundli'),
      group: (state.groups && state.groups[0]) || '', gender: p.gender, mobile: '',
      date: d[2] + '-' + d[1] + '-' + d[0], time: p.time,
      country: '', countryEN: '', state: '', stateEN: '',
      place: p.place || '', placeEN: p.place || '',
      lat: p.lat, lon: p.lon, gmt: gmt, gmtText: fmtOffsetHours(gmt), dst: p.dst || 0
    };
  }

  // ---------- link की पट्टी + खोलना/सहेजना (सिर्फ़ browser में चलता है) ----------
  var LINK = null, LINK_PARSED = null, LINK_BUSY = false;
  function linkBarHost() {
    var res = $('viewResult');
    if (res && !res.hidden) return res;
    // form में: .shell नहीं (उसमें बाईं सूची भी है) — सीधे मुख्य खाना
    return document.querySelector('.main') || document.querySelector('.shell');
  }
  // पट्टी जुड़ने/हटने से ऊपरी ढाँचा खिसकता है — तारीख़/समय के धुंधले ढाँचे फिर से जगह पर बैठें
  function refreshMaskFields() {
    var ids = ['fDate', 'fTime', 'gocharTime', 'stStart', 'stEnd'];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el && el.__dtRefresh) { try { el.__dtRefresh(); } catch (e) {} }
    }
  }
  function linkBarEl() {
    var b = document.getElementById('kLinkBar');
    if (!b) {
      b = document.createElement('div');
      b.id = 'kLinkBar';
      b.setAttribute('role', 'status');
      b.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px;padding:9px 12px;' +
        'background:#fff8e6;border:1px solid #e8cfa6;border-radius:10px;font-size:13.5px;line-height:1.35;color:#6b4a12';
    }
    var host = linkBarHost();
    if (host && b.parentNode !== host) {
      host.insertBefore(b, host.firstChild);
      setTimeout(refreshMaskFields, 0);
    }
    return b;
  }
  function linkBtn(box, label, fn, amber) {
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'btn small' + (amber ? ' amber' : '');
    x.textContent = label;
    x.style.flex = '0 0 auto';
    x.addEventListener('click', fn);
    box.appendChild(x);
    return x;
  }
  function dropLinkHash() {
    try {
      if (location.hash && /^#k=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    } catch (e) { try { location.hash = ''; } catch (e2) {} }
  }
  function clearLinkBar() {
    var b = document.getElementById('kLinkBar');
    if (b && b.parentNode) b.parentNode.removeChild(b);
    setTimeout(refreshMaskFields, 0);
    LINK = null; LINK_PARSED = null; LINK_BUSY = false;
    dropLinkHash();
  }
  // केवल संदेश की पट्टी हटे — सामने वाले tab की अपनी link-पहचान बनी रहे
  function dismissLinkBar() {
    var keep = TAB ? LINK : null;
    clearLinkBar();
    LINK = keep;
    syncLinkBar();
  }
  // tab बदलने पर पट्टी भी उसी कुंडली की
  function syncLinkBar() {
    if (LINK_BUSY) return;
    if (LINK) { showLinkBar($('viewResult').hidden ? 'form' : 'result'); return; }
    var b = document.getElementById('kLinkBar');
    if (b && b.parentNode) { b.parentNode.removeChild(b); setTimeout(refreshMaskFields, 0); }
  }
  function showLinkBar(mode, err) {
    var b = linkBarEl();
    b.innerHTML = '';
    var msg = document.createElement('span');
    msg.style.cssText = 'flex:1 1 220px;min-width:0';
    if (mode === 'busy') msg.innerHTML = '🔗 ' + L('link से कुंडली तैयार हो रही है — गणना-इंजन का इंतज़ार…', 'Preparing the kundli from the link — waiting for the engine…');
    else if (mode === 'engine-fail') msg.innerHTML = '⚠️ ' + L('गणना-इंजन नहीं आया — “फिर कोशिश” दबाएँ; link वाली कुंडली फिर खुलेगी।', 'The engine did not load — press “Try again”; the linked kundli will open again.');
    else if (mode === 'fail') msg.innerHTML = '⚠️ ' + L('कुंडली नहीं बन सकी — “फिर कोशिश” दबाएँ। जन्म-विवरण ठीक है तो यह क्षणिक गड़बड़ी है।', 'The kundli could not be calculated — press “Try again”. If the birth details are fine, this is a passing glitch.');
    else if (mode === 'err') msg.innerHTML = '⚠️ ' + esc(err ? klinkErrText(err) : '');
    else msg.innerHTML = '🔗 ' + L('link से खुली कुंडली — केवल देखने/अभ्यास के लिए', 'Kundli opened from a link — for viewing/practice only');
    b.appendChild(msg);
    if (mode === 'busy') {
      linkBtn(b, L('रद्द करें', 'Cancel'), dismissLinkBar);
    } else if (mode === 'engine-fail' || mode === 'fail') {
      linkBtn(b, L('फिर कोशिश', 'Try again'), function () {
        if (window.__bnnEngineRetry) { try { window.__bnnEngineRetry(); } catch (e) {} }
        else if (window.__bnnEngineStart) { try { window.__bnnEngineStart(); } catch (e) {} }
        openLinkKundli();
      }, true);
      linkBtn(b, '✕', dismissLinkBar).setAttribute('aria-label', L('बंद करें', 'Close'));
    } else if (mode === 'err') {
      linkBtn(b, '✕', dismissLinkBar).setAttribute('aria-label', L('बंद करें', 'Close'));
    } else if (mode === 'form') {
      linkBtn(b, L('फिर खोलें', 'Open again'), function () { openLinkAgain(); }, true);
      linkBtn(b, '✕', clearLinkBar).setAttribute('aria-label', L('बंद करें', 'Close'));
    } else {
      if (LINK && LINK.savedRef) {
        var done = document.createElement('span');
        done.style.cssText = 'font-weight:700;color:#15803d';
        done.textContent = '✅ ' + L('सहेजी — संदर्भ ', 'saved — Ref ') + LINK.savedRef;
        b.appendChild(done);
      } else {
        linkBtn(b, L('💾 सहेजें', '💾 Save'), saveLinkNow, true);
      }
      linkBtn(b, '✕', function () { if (TAB) tabClose(TAB); else clearLinkBar(); showView('form'); syncLinkBar(); }).setAttribute('aria-label', L('बंद करें', 'Close'));
    }
  }
  function backFromLink() {
    dropLinkHash();
    showView('form');
    if (LINK) showLinkBar('form'); else clearLinkBar();
  }
  function saveLinkNow() {
    if (!LINK) return;
    if (LINK.savedRef) { toast(L('यह कुंडली पहले ही सहेजी जा चुकी है — संदर्भ ', 'This kundli is already saved — Ref ') + LINK.savedRef); return; }
    var rec = {}, k;
    for (k in LINK.rec) if (Object.prototype.hasOwnProperty.call(LINK.rec, k)) rec[k] = LINK.rec[k];
    rec.id = Date.now();
    rec.ref = state.nextRef; state.nextRef++;
    state.records.push(rec);
    saveState(); renderList();
    LINK.savedId = rec.id; LINK.savedRef = rec.ref;
    if (TAB) { TAB.rec = rec; RESULT_REC = rec; renderTabs(); }   // tab अब इसी सहेजी कुंडली का है
    dropLinkHash();   // सहेजा → पता साफ़ (refresh पर दूसरी copy न बने)
    try { $('fRef').value = state.nextRef; } catch (e) {}
    toast(L('✅ सहेज दिया — संदर्भ क्रमांक ', '✅ Saved — Ref No. ') + rec.ref);
    showLinkBar('result');
  }
  async function applyLinkTransit() {
    if (!LINK || !LINK.gd || !RESULT) return;
    var gd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(LINK.gd);
    if (!gd) return;
    var gt = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(LINK.gt || '12:00');
    var w = { d: +gd[3], m: +gd[2], y: +gd[1], h: gt ? +gt[1] : 12, mi: gt ? +gt[2] : 0, s: gt ? +(gt[3] || 0) : 0 };
    var el = $('gocharTime');
    if (el) { el.value = fmtWall(w); if (el.__dtRefresh) el.__dtRefresh(); }
    if ($('rGocharWhen')) $('rGocharWhen').textContent = fmtWall(w);
    setTransitMode(true);
  }
  async function openLinkAgain() {
    if (!LINK || LINK_BUSY) return;
    if (TAB) { tabGo(TAB); return; }             // कुंडली tab में ज्यों की त्यों खुली है
    LINK_BUSY = true;
    showLinkBar('busy');
    var ok = await openResult(LINK.rec, { fromLink: true, patient: true });
    LINK_BUSY = false;
    if (!ok) { showLinkBar(window.BNNEngine ? 'fail' : 'engine-fail'); return; }
    if (LINK.gd) await applyLinkTransit();
    showLinkBar('result');
  }
  async function openLinkKundli() {
    if (LINK_BUSY) return false;
    var p = LINK_PARSED || parseKundliLink(location.hash);
    if (!p.ok) { showLinkBar('err', p.err); toast(klinkErrText(p.err)); dropLinkHash(); return false; }
    LINK_PARSED = p;
    // kl-02 का फ़ैसला (क): पता रहने दो — refresh पर वही कुंडली फिर खुले; ✕/वापस/सहेजने पर हटेगा
    var rec = recFromLink(p.link);
    if (!tabRoom(rec)) { LINK_PARSED = null; return false; }
    LINK_BUSY = true;
    showLinkBar('busy');
    var ok = await openResult(rec, { fromLink: true, patient: true });
    LINK_BUSY = false;
    if (!ok) { showLinkBar(window.BNNEngine ? 'fail' : 'engine-fail'); return false; }
    LINK = { rec: rec, gd: p.link.gd, gt: p.link.gt, savedId: 0, savedRef: 0 };
    if (LINK.gd) await applyLinkTransit();
    showLinkBar('result');
    return true;
  }
  // ---------- kl-03: link बनाना (🔗 link) + link से खोलना ----------
  // • link हमेशा website वाला बनता है — desktop app से बना link भी mybapuji.com पर खुलेगा।
  // • dst सदा लिखा जाता है (0 हो तो भी) — पढ़ने वाला अनुमान नहीं लगाता (kl-02 का फ़ैसला ख)।
  // • नाम हटाने का विकल्प; मोबाइल/ग्रुप/नोट कभी link में नहीं जाते।
  var KLINK_BASE = 'https://mybapuji.com/bnn-shakti/';
  function klinkTrimNum(v) {
    var n = Math.round(Number(v) * 1e6) / 1e6;
    if (!isFinite(n)) return '';
    return String(n).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  }
  // record का पक्का DST — सहेजा हुआ मान पहले; न हो तो टाइम-ज़ोन + तारीख़ से; वरना 0
  function klinkDstOfRec(r) {
    if (typeof r.dst === 'number' && isFinite(r.dst)) return Math.round(r.dst * 3600) / 3600;
    try {
      var T = window.BNNTz;
      var m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(r.date || '').trim());
      var t = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(r.time || '').trim());
      if (T && r.tz && T.valid(r.tz) && m && t) {
        var std = T.stdOffsetOfYear(r.tz, +m[3]);
        var wi = T.wallInfo(+m[3], +m[2], +m[1], +t[1], +t[2], +(t[3] || 0), r.tz);
        if (wi && wi.off != null && std != null) {
          var d = (wi.off - std) / 60;
          if (d > 0 && d <= 3) return Math.round(d * 3600) / 3600;
        }
      }
    } catch (e) {}
    return 0;
  }
  function klinkForRec(rec, opts) {
    opts = opts || {};
    if (!rec) return '';
    var m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(String(rec.date || '').trim());
    var t = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(rec.time || '').trim());
    var lat = Number(rec.lat), lon = Number(rec.lon), gmt = Number(rec.gmt);
    if (!m || !t || !isFinite(lat) || !isFinite(lon) || !isFinite(gmt)) return '';
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180 || gmt < -12 || gmt > 14) return '';
    var p = [];
    function add(k, v) { p.push(k + '=' + encodeURIComponent(String(v))); }
    add('k', KLINK_VER);
    if (!opts.dropName) add('n', rec.name || L('उदाहरण कुंडली', 'Sample Kundli'));
    add('g', (rec.gender === 'स्त्री' || rec.gender === 'F' || rec.gender === 'female') ? 'F' : 'M');
    add('d', m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2));
    add('t', pad2(+t[1]) + ':' + t[2] + ':' + (t[3] || '00'));
    add('lat', klinkTrimNum(lat));
    add('lon', klinkTrimNum(lon));
    add('tz', klinkTrimNum(gmt));
    add('dst', klinkTrimNum(klinkDstOfRec(rec)));     // सदा — 0 हो तो भी
    var pl = rec.placeEN || rec.place || '';
    if (pl) add('pl', pl);
    if (opts.gd) { add('gd', opts.gd); if (opts.gt) add('gt', opts.gt); }
    return KLINK_BASE + '#' + p.join('&');
  }
  // गोचर "अभी" का पल → gd/gt (YYYY-MM-DD / HH:MM)
  function klinkTransitWall() {
    if (!RTRANSIT || !RESULT || !RESULT.transitWall) return null;
    var w = RESULT.transitWall;
    return { gd: w.y + '-' + ('0' + w.m).slice(-2) + '-' + ('0' + w.d).slice(-2), gt: pad2(w.h) + ':' + pad2(w.mi) };
  }
  function klinkIsPhone() {
    try { return !!(window.matchMedia && window.matchMedia('(max-width: 820px)').matches); } catch (e) { return false; }
  }
  function currentRec() {
    for (var i = 0; i < state.records.length; i++) if (state.records[i].id === currentId) return state.records[i];
    return null;
  }
  async function copyToClipboard(text) {
    try {
      if (window.desktop && window.desktop.copyText) {
        var r = await window.desktop.copyText(text);
        if (r !== false) return true;
      }
    } catch (e) {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', 'readonly');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  async function readClipboardText() {
    try {
      if (window.desktop && window.desktop.readClipboard) return String(await window.desktop.readClipboard() || '');
    } catch (e) {}
    try { if (navigator.clipboard && navigator.clipboard.readText) return String(await navigator.clipboard.readText() || ''); } catch (e) {}
    return '';
  }
  // खिड़की की मददगार परतें (index.html/style.css अछूते — मौजूदा modal ढाँचा)
  function klinkModal(id, titleHi, titleEn) {
    var w = document.getElementById(id);
    if (w) return w;
    w = document.createElement('div');
    w.id = id; w.className = 'modalWrap'; w.hidden = true;
    w.innerHTML = '<div class="modal mini">' +
      '<div class="mtb" data-l="' + esc(titleHi) + '||' + esc(titleEn) + '">' + esc(L(titleHi, titleEn)) + '</div>' +
      '<div class="mbody" style="display:block"></div>' +
      '<div class="mfoot"></div></div>';
    document.body.appendChild(w);
    w.addEventListener('mousedown', function (ev) { if (ev.target === w) w.hidden = true; });
    return w;
  }
  function klinkEl(tag, css, txt) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function klinkBtn(parent, label, fn, amber) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn' + (amber ? ' amber' : '');
    b.textContent = label;
    b.addEventListener('click', fn);
    parent.appendChild(b);
    return b;
  }

  // ---------- 🔗 link बनाएँ ----------
  function openMakeLinkModal(rec) {
    if (!rec) { toast(L('पहले कोई कुंडली खोलें', 'Open a kundli first')); return; }
    var link = klinkForRec(rec);
    if (!link) { toast(L('इस कुंडली का विवरण अधूरा है — link नहीं बन सकता', "This kundli's details are incomplete — the link cannot be made")); return; }
    var w = klinkModal('makeLinkModal', '🔗 link बनाएँ', '🔗 Make a link');
    var body = w.querySelector('.mbody'), foot = w.querySelector('.mfoot');
    body.innerHTML = ''; foot.innerHTML = '';
    var note = klinkEl('div', 'font-size:12.5px;color:#6b6152;margin:0 0 8px;line-height:1.4',
      L('यह link किसी को भेजें — खोलते ही कुंडली तैयार मिलेगी, कुछ भरना नहीं पड़ेगा। इसमें जन्म-विवरण (नाम, तारीख़, समय, स्थान) खुला रहता है — सोच-समझकर भेजें। मोबाइल नंबर, ग्रुप और नोट इसमें कभी नहीं जाते।',
        'Send this link to anyone — the kundli opens ready-made, with nothing to fill in. It carries the birth details (name, date, time, place) in plain form — share thoughtfully. Mobile number, group and notes are never included.'));
    body.appendChild(note);
    var ta = klinkEl('textarea', 'width:100%;box-sizing:border-box;height:88px;padding:8px;border:1px solid #b9b0a0;border-radius:8px;background:#fff;font:12.5px/1.45 ui-monospace,Menlo,Consolas,monospace;color:#2a2620;resize:vertical;word-break:break-all', link);
    ta.readOnly = true; ta.id = 'makeLinkText';
    ta.addEventListener('focus', function () { try { ta.select(); } catch (e) {} });
    body.appendChild(ta);
    var opts = klinkEl('div', 'display:flex;flex-direction:column;gap:6px;margin:10px 0 2px;font-size:13px;color:#3b342a');
    var lab1 = klinkEl('label', 'display:flex;align-items:center;gap:7px;cursor:pointer');
    var cb1 = document.createElement('input'); cb1.type = 'checkbox'; cb1.id = 'mkDropName';
    lab1.appendChild(cb1); lab1.appendChild(document.createTextNode(L('नाम हटाएँ (link में "उदाहरण कुंडली" लिखा जाएगा)', 'Remove the name (the link will say "Sample Kundli")')));
    opts.appendChild(lab1);
    var tw = klinkTransitWall();
    var lab2 = klinkEl('label', 'display:flex;align-items:center;gap:7px;cursor:pointer' + (tw ? '' : ';opacity:.55'));
    var cb2 = document.createElement('input'); cb2.type = 'checkbox'; cb2.id = 'mkGochar'; cb2.disabled = !tw;
    lab2.appendChild(cb2); lab2.appendChild(document.createTextNode(L('अभी का गोचर साथ भेजें', 'Include the current transit') + (tw ? ' (' + tw.gd + ' ' + tw.gt + ')' : L(' — गोचर मोड खुला हो तभी', ' — only when transit mode is open'))));
    opts.appendChild(lab2);
    body.appendChild(opts);
    var hint = klinkEl('div', 'font-size:12px;color:#15803d;min-height:17px;margin-top:6px;font-weight:600');
    body.appendChild(hint);
    function rebuild() {
      var t2 = cb2.checked && tw ? tw : null;
      ta.value = klinkForRec(rec, { dropName: cb1.checked, gd: t2 ? t2.gd : '', gt: t2 ? t2.gt : '' });
      hint.textContent = '';
    }
    cb1.addEventListener('change', rebuild); cb2.addEventListener('change', rebuild);
    klinkBtn(foot, L('📋 copy', '📋 Copy'), async function () {
      var ok = await copyToClipboard(ta.value);
      hint.style.color = ok ? '#15803d' : '#b91c1c';
      hint.textContent = ok ? L('✓ copy हुआ', '✓ Copied') : L('copy नहीं हो सका — link चुनकर हाथ से copy करें', 'Could not copy — select the link and copy it by hand');
      if (ok) toast(L('✓ link copy हो गया', '✓ Link copied'));
    }, true);
    if (navigator.share && klinkIsPhone()) {
      klinkBtn(foot, L('📤 भेजें', '📤 Share'), async function () {
        try { await navigator.share({ title: L('BNN Shakti — कुंडली', 'BNN Shakti — Kundli'), text: L('यह link खोलें — कुंडली तैयार मिलेगी: ', 'Open this link — the kundli will be ready: ') + ta.value }); }
        catch (e) {}
      });
    }
    if (window.desktop && window.desktop.openExternal) {
      klinkBtn(foot, L('🌐 ब्राउज़र में खोलें', '🌐 Open in browser'), function () {
        try { window.desktop.openExternal(ta.value); } catch (e) {}
      });
    }
    klinkBtn(foot, L('बंद करें', 'Close'), function () { w.hidden = true; });
    w.hidden = false;
    try { ta.focus(); ta.setSelectionRange(0, ta.value.length); } catch (e) {}
  }

  // ---------- 🔗 link से खोलें (desktop + web) ----------
  function openOpenLinkModal() {
    var w = klinkModal('openLinkModal2', '🔗 link से खोलें', '🔗 Open from a link');
    var body = w.querySelector('.mbody'), foot = w.querySelector('.mfoot');
    body.innerHTML = ''; foot.innerHTML = '';
    body.appendChild(klinkEl('div', 'font-size:12.5px;color:#6b6152;margin:0 0 8px;line-height:1.4',
      L('किसी से मिला link यहाँ चिपकाएँ (Ctrl+V / Cmd+V) और “खोलें” दबाएँ — कुंडली सीधे तैयार खुलेगी।',
        'Paste a link you received (Ctrl+V / Cmd+V) and press “Open” — the kundli opens ready-made.')));
    var ta = klinkEl('textarea', 'width:100%;box-sizing:border-box;height:74px;padding:8px;border:1px solid #b9b0a0;border-radius:8px;background:#fff;font:12.5px/1.45 ui-monospace,Menlo,Consolas,monospace;color:#2a2620;resize:vertical;word-break:break-all', '');
    ta.id = 'openLinkText'; ta.setAttribute('data-lp', 'यहाँ link चिपकाएँ…||Paste the link here…');
    ta.placeholder = L('यहाँ link चिपकाएँ…', 'Paste the link here…');
    body.appendChild(ta);
    var err = klinkEl('div', 'font-size:12.5px;color:#b91c1c;min-height:18px;margin-top:8px;font-weight:600');
    body.appendChild(err);
    w.hidden = false;
    setTimeout(function () { try { ta.focus(); } catch (e) {} }, 30);
    // खिड़की खुलते समय clipboard में website वाला link हो तो पहले से भरा मिले (केवल अभी, लगातार नहीं)
    readClipboardText().then(function (clip) {
      if (!w.hidden && ta && !ta.value.trim() && /mybapuji\.com\/bnn-shakti\/?#?k=/.test(String(clip || '').replace(/\s+/g, ''))) {
        ta.value = String(clip).trim();
        try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {}
      }
    });
    function doOpen() {
      var txt = String(ta.value || '').trim();
      var p = parseKundliLink(txt);
      if (!p.ok) { err.textContent = klinkErrText(p.err); return; }
      err.textContent = '';
      w.hidden = true;
      openKundliFromLink(p, txt);
    }
    klinkBtn(foot, L('खोलें', 'Open'), doOpen, true);
    klinkBtn(foot, L('रद्द करें', 'Cancel'), function () { w.hidden = true; });
    ta.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); doOpen(); } });
    return w;
  }
  // चिपकाए link से कुंडली — kl-02 का ही रास्ता (openLinkKundli), इसलिए result/पट्टी/त्रुटि हूबहू
  async function openKundliFromLink(p, rawText) {
    LINK_PARSED = p;
    if (await openLinkKundli()) setLinkHash(rawText);
  }
  // web पर पता (#k=…) — refresh पर वही कुंडली फिर खुले (desktop में नहीं)
  function setLinkHash(text) {
    if (window.desktop && window.desktop.isDesktop) return;
    try {
      var s = String(text || '');
      var i = s.indexOf('#');
      var frag = i >= 0 ? s.slice(i + 1) : s.replace(/^\?/, '');
      if (!/^k=1(&|$)/.test(frag)) return;
      history.replaceState(null, '', location.pathname + location.search + '#' + frag);
    } catch (e) {}
  }

  // ---------- सूची की पंक्ति पर “link बनाएँ” (लंबा दबाव / छोटा मेन्यू) ----------
  var REC_MENU = null;
  function closeRecMenu() {
    if (REC_MENU && REC_MENU.parentNode) REC_MENU.parentNode.removeChild(REC_MENU);
    REC_MENU = null;
  }
  function openRecMenu(id, x, y, fromHold) {
    var rec = null;
    for (var i = 0; i < state.records.length; i++) if (state.records[i].id === id) rec = state.records[i];
    if (!rec) return;
    closeRecMenu();
    var m = document.createElement('div');
    m.id = 'recMenu';
    m.style.cssText = 'position:fixed;z-index:70;background:#faf6ee;border:1px solid #b9b0a0;border-radius:8px;box-shadow:0 10px 26px rgba(30,20,5,.32);padding:4px;min-width:172px';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn small';
    b.style.cssText = 'width:100%;justify-content:flex-start;text-align:left';
    b.textContent = L('🔗 link बनाएँ', '🔗 Make a link');
    b.addEventListener('click', function () { closeRecMenu(); openMakeLinkModal(rec); });
    m.appendChild(b);
    document.body.appendChild(m);
    var vw = window.innerWidth || 360, vh = window.innerHeight || 640;
    var r = m.getBoundingClientRect();
    var left = Math.min(Math.max(6, x - 20), vw - r.width - 6);
    var top = Math.min(Math.max(6, y + 6), vh - r.height - 6);
    m.style.left = left + 'px'; m.style.top = top + 'px';
    REC_MENU = m;
    if (fromHold) {
      // लंबा दबाव के बाद browser एक click भी भेजता है — वह कुंडली खोल देता, उसे रोको
      var swallow = function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest('#list')) { ev.stopPropagation(); ev.preventDefault(); }
        document.removeEventListener('click', swallow, true);
      };
      document.addEventListener('click', swallow, true);
      setTimeout(function () { document.removeEventListener('click', swallow, true); }, 800);
    }
    function onDocDown(ev) {
      if (REC_MENU && !REC_MENU.contains(ev.target)) {
        closeRecMenu();
        document.removeEventListener('mousedown', onDocDown, true);
        document.removeEventListener('touchstart', onDocDown, true);
      }
    }
    setTimeout(function () {
      document.addEventListener('mousedown', onDocDown, true);
      document.addEventListener('touchstart', onDocDown, true);
    }, 0);
  }
  function bindListLinkMenu() {
    var list = $('list');
    if (!list || list.__klinkBound) return;
    list.__klinkBound = true;
    var t = null, sx = 0, sy = 0, moved = false;
    function rowOf(ev) { return ev.target && ev.target.closest ? ev.target.closest('.li[data-id]') : null; }
    list.addEventListener('pointerdown', function (ev) {
      var li = rowOf(ev); if (!li) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      var id = +li.dataset.id; sx = ev.clientX; sy = ev.clientY; moved = false;
      clearTimeout(t);
      t = setTimeout(function () {
        if (moved) return;
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
        openRecMenu(id, sx, sy, true);
      }, 550);
    });
    list.addEventListener('pointermove', function (ev) {
      if (!t) return;
      if (Math.abs(ev.clientX - sx) > 9 || Math.abs(ev.clientY - sy) > 9) { moved = true; clearTimeout(t); t = null; }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (evn) {
      list.addEventListener(evn, function () { clearTimeout(t); t = null; });
    });
    list.addEventListener('contextmenu', function (ev) {
      var li = rowOf(ev); if (!li) return;
      ev.preventDefault();
      openRecMenu(+li.dataset.id, ev.clientX, ev.clientY);
    });
  }

  // ---------- result की पट्टी में “🔗 link” + सूची के पास “🔗 link से खोलें” ----------
  function initLinkEntry() {
    var bar = document.querySelector('#viewResult .rbar');
    if (bar && !document.getElementById('btnRMakeLink')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn'; b.id = 'btnRMakeLink';
      b.setAttribute('data-l', '🔗 link||🔗 link');
      b.textContent = L('🔗 link', '🔗 link');
      // फ़ोन पर web build की .rbar दो-खाने की grid है — यह बटन पूरी पंक्ति ले,
      // वरना पाँचवें बटन के साथ आधा खाना ख़ाली दिखता है (desktop के flex पर असर नहीं)
      b.style.gridColumn = '1 / -1';
      b.addEventListener('click', function () { openMakeLinkModal(RESULT_REC || currentRec()); });
      bar.appendChild(b);
    }
    var side = document.querySelector('.side');
    if (side && !document.getElementById('btnKLinkOpen')) {
      var row = document.createElement('div');
      row.className = 'row';
      var o = document.createElement('button');
      o.type = 'button'; o.className = 'btn small grow'; o.id = 'btnKLinkOpen';
      o.setAttribute('data-l', '🔗 link से खोलें||🔗 Open from a link');
      o.textContent = L('🔗 link से खोलें', '🔗 Open from a link');
      o.addEventListener('click', function () {
        if (window.BNNTerms && window.BNNTerms.isOpen && window.BNNTerms.isOpen()) { toast(L('पहले उपयोग की शर्तें स्वीकार करें', 'Please accept the terms first')); return; }
        openOpenLinkModal();
      });
      row.appendChild(o);
      var anchor = document.getElementById('btnDelList');
      var arow = anchor ? anchor.closest('.row') : null;
      if (arow && arow.parentNode) arow.parentNode.insertBefore(row, arow.nextSibling);
      else side.insertBefore(row, side.firstChild ? side.firstChild.nextSibling : null);
    }
    bindListLinkMenu();
  }

  // kl-03 (desktop) के लिए साझा API — कुछ भी अपने-आप नहीं खोलता
  window.BNNKundliLink = {
    version: KLINK_VER,
    base: KLINK_BASE,
    parse: parseKundliLink,
    errText: klinkErrText,
    recFromParams: recFromLink,
    make: klinkForRec,                 // record → link (dst सदा सहित)
    dstOf: klinkDstOfRec,
    openText: function (t) {           // चिपकाया text → कुंडली (ग़लत हो तो वही संदेश)
      var p = parseKundliLink(t);
      if (!p.ok) return p;
      openKundliFromLink(p, t);
      return p;
    },
    makeModal: openMakeLinkModal,
    state: function () { return LINK ? { rec: LINK.rec, gd: LINK.gd, gt: LINK.gt, savedId: LINK.savedId, savedRef: LINK.savedRef } : null; }
  };

  // ---------- गोचर + स्पेशल ट्रांज़िट ----------
  function setTabsAttr(id, attr, val) { var el = $(id); if (!el) return; var t = el.querySelectorAll('.tab'); for (var i = 0; i < t.length; i++) { t[i].classList.toggle('on', t[i].dataset[attr] === val); } }
  function fmtWall(w) { return pad2(w.d) + '-' + pad2(w.m) + '-' + w.y + ' ' + pad2(w.h) + ':' + pad2(w.mi) + ':' + pad2(w.s); }
  function parseWallInput(s) { var m = /^(\d{1,2})-(\d{1,2})-(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(s || '').trim()); if (!m) return null; return { d: +m[1], m: +m[2], y: +m[3], h: +m[4], mi: +m[5], s: +(m[6] || 0) }; }
  function parseLocalVal(v) { var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(v || '')); if (!m) return null; return { y: +m[1], m: +m[2], d: +m[3], h: +m[4], mi: +m[5], s: +(m[6] || 0) }; }
  function localValStr(w) { return w.y + '-' + pad2(w.m) + '-' + pad2(w.d) + 'T' + pad2(w.h) + ':' + pad2(w.mi) + ':' + pad2(w.s); }
  function stDateRange() {
    var gmt = Number(RESULT_REC.gmt); if (!isFinite(gmt)) gmt = 5.5;
    var now = new Date(Date.now() + gmt * 3600 * 1000);
    var y = now.getUTCFullYear(), m = now.getUTCMonth(), d = now.getUTCDate();
    var e = new Date(Date.UTC(y, m + 24, d));
    return {
      s: y + '-' + pad2(m + 1) + '-' + pad2(d),
      e: e.getUTCFullYear() + '-' + pad2(e.getUTCMonth() + 1) + '-' + pad2(e.getUTCDate())
    };
  }
  function stYMD(s2) { var m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(String(s2 || '').trim()); if (!m) return null; return { y: +m[3], m: +m[2], d: +m[1] }; } // राउंड 12: dd-mm-yyyy
  function stDateMs(ms, clipped) {
    var gmt = Number(RESULT_REC.gmt); if (!isFinite(gmt)) gmt = 5.5;
    var t = ms + (clipped ? 0 : 12 * 3600 * 1000) + gmt * 3600 * 1000;
    var d = new Date(t);
    return pad2(d.getUTCDate()) + '-' + pad2(d.getUTCMonth() + 1) + '-' + d.getUTCFullYear();
  }
  // 1.0.4 / टास्क 02: टाइम-ज़ोन वाली कुंडली में गोचर "अभी" उस पल के offset से
  // (न्यूयॉर्क में जन्मा, सर्दी में देखा — पहले जन्म का +1 घंटा DST लग जाता था।)
  function recForNow(rec) {
    if (!rec || !rec.tz || !window.BNNTz) return rec;
    var T = window.BNNTz, now = Date.now();
    var off = T.offsetAt(now, rec.tz);
    if (off === null) return rec;
    var y = new Date(now + off * 60000).getUTCFullYear();
    var std = T.stdOffsetOfYear(rec.tz, y);
    if (std === null || off < std) std = off;
    var c = {};
    for (var k in rec) if (Object.prototype.hasOwnProperty.call(rec, k)) c[k] = rec[k];
    c.gmt = std / 60; c.dst = (off - std) / 60;
    return c;
  }
  // tabs: इंतज़ार (await) के बीच दूसरी कुंडली सामने आ सकती है — इसलिए उत्तर सदा उसी कुंडली (res) में
  // लिखा जाता है जिसके लिए पूछा था, और screen तभी बदलती है जब वही सामने हो।
  async function computeTransitAt(when, opts) {
    if (!RESULT || !RESULT_REC) return;
    var res = RESULT, rec = RESULT_REC, keep = !!(opts && opts.keepField);
    var job = res.transitJob = {};               // बाद में माँगा समय ही मान्य — पहले वाला देर से आकर उसे न बदले
    try {
      var t = await window.BNNEngine.transitNow(recForNow(rec), when);
      if (res.transitJob !== job) return;
      res.transit = t.snapshot; res.transitWall = t.wall;
      if (RESULT === res) {
        if (!keep) { $('gocharTime').value = fmtWall(t.wall); $('gocharTime').dispatchEvent(new Event('dtsetgood')); } // राउंड 36: लिखते समय न छेड़ें · 64-ख: आख़िरी सही मान
        $('rGocharWhen').textContent = fmtWall(t.wall);
        renderChart();
      } else if (!keep) { var bt = tabOfResult(res); if (bt) bt.gochar = fmtWall(t.wall); }
      if (transitOnFor(res)) {
        // गोचर मोड: वही debounce — तालिकाएँ भी नई गोचर तिथि से बनें
        var tt = await window.BNNEngine.transitTables(recForNow(rec), t.wall);
        if (res.transitJob !== job) return;
        res.trTables = tt;
        if (RESULT === res) { renderBhava(); renderPlanet(); }
      }
    } catch (e) { console.error(e); if (RESULT === res) toast(L('गोचर नहीं हो सका: ', 'Transit failed: ') + e.message); }
  }
  async function runSpecial() {
    if (!RESULT || !RESULT_REC || !RST) return;
    // टास्क 09-घ: अधूरी Start/End कभी Find तक न पहुँचे — पिछला सही मान लौटकर संदेश
    if ($('stStart').__mask && !$('stStart').__mask.commit({ requireFull: true })) return;
    if ($('stEnd').__mask && !$('stEnd').__mask.commit({ requireFull: true })) return;
    var birth = null;
    RESULT.bnn.planets.forEach(function (p) { if (p.key === RST.birth) birth = p; });
    if (!birth) { toast(L('जन्म का ग्रह नहीं मिला', 'Birth planet not found')); return; }
    var s = stYMD($('stStart').value), e = stYMD($('stEnd').value);
    if (!s || !e) { toast(L('शुरू और अंत तारीख़ें भरें', 'Fill start and end dates')); return; }
    var rst = RST, job = rst.job = {};           // इसी कुंडली का, और इसमें भी सबसे नया, उत्तर ही मान्य
    rst.busy = true; rst.err = '';
    paintSt();
    try {
      var nat = {}; (RESULT.bnn.planets || []).forEach(function (p) { nat[p.key] = p.longitude; });
      var st = await window.BNNEngine.specialTransit(RESULT_REC, { zSign: birth.rashi, zDeg: birth.degInSign, birthKey: RST.birth, group: RST.group, mode: RST.mode, startYMD: s, endYMD: e, natalLons: nat });
      if (rst.job !== job) return;
      rst.result = st; rst.busy = false;
    } catch (err) {
      console.error(err);
      if (rst.job !== job) return;
      rst.err = err.message || String(err); rst.busy = false;
    }
    if (RST === rst) paintSt();
  }
  function paintSt() {
    if (!RST) return;
    var note = RST.busy ? L('⏳ गणना हो रही है…', '⏳ Calculating…') : (RST.err ? L('गणना नहीं हो सकी — ', 'Calculation failed — ') + esc(RST.err) : '');
    if (note) $('rStResults').innerHTML = '<div class="note" style="margin:4px 2px">' + note + '</div>';
    else if (RST.result) renderStResults();
    else $('rStResults').innerHTML = '';
  }
  // सुधार-राउंड 13: पारंपरिक तालिका-शैली जैसा — सारे गोचर-ग्रहों की एक ही तालिका, तारीख़-क्रम में
  var ST_CODE = { sun: 'SUN', moon: 'MOO', mars: 'MAR', mercury: 'MER', jupiter: 'JUP', venus: 'VEN', saturn: 'SAT', rahu: 'RAH', ketu: 'KET' };
  function stDateMsT(ms, clipped, preShifted) {
    var gmt = Number(RESULT_REC.gmt); if (!isFinite(gmt)) gmt = 5.5;
    var t = ms + ((clipped || preShifted) ? 0 : 12 * 3600 * 1000) + gmt * 3600 * 1000;
    var d = new Date(t);
    return pad2(d.getUTCDate()) + '-' + pad2(d.getUTCMonth() + 1) + '-' + d.getUTCFullYear() + ' ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
  }
  function stAllRows() {
    var st = RST && RST.result; if (!st) return [];
    var lbl = ST_CODE[RST.birth] || RST.birth, rows = [];
    st.forEach(function (p) {
      (p.segments || []).forEach(function (seg) {
        var code = (RST.group === 'all') ? (lbl + '-' + pCode(p.key)) : (lbl + '-' + seg.k);
        rows.push({ ms: seg.startMs, dt: stDateMsT(seg.startMs, seg.clippedStart, seg.preShifted), asp: 's', dir: (seg.flags && seg.flags[0] === 'R') ? 'R' : 'F', code: code });
        rows.push({ ms: seg.endMs, dt: stDateMsT(seg.endMs, seg.clippedEnd, seg.preShifted), asp: 'e', dir: (seg.flags && seg.flags[1] === 'R') ? 'R' : 'F', code: code });
      });
    });
    rows.sort(function (a, b) { if (a.ms !== b.ms) return a.ms - b.ms; return a.asp === 'e' ? -1 : (b.asp === 'e' ? 1 : 0); });
    return rows;
  }
  function stTblRows(p) {
    var lbl = ST_CODE[RST.birth] || RST.birth, rows = [];
    (p.segments || []).forEach(function (seg) {
      rows.push({ ms: seg.startMs, dt: stDateMsT(seg.startMs, seg.clippedStart, seg.preShifted), asp: 's', dir: (seg.flags && seg.flags[0] === 'R') ? 'R' : 'F', code: lbl + '-' + seg.k });
      rows.push({ ms: seg.endMs, dt: stDateMsT(seg.endMs, seg.clippedEnd, seg.preShifted), asp: 'e', dir: (seg.flags && seg.flags[1] === 'R') ? 'R' : 'F', code: lbl + '-' + seg.k });
    });
    rows.sort(function (a, b) { if (a.ms !== b.ms) return a.ms - b.ms; return a.asp === 'e' ? -1 : (b.asp === 'e' ? 1 : 0); });
    return rows;
  }
  function renderStResults() {
    var box = $('rStResults');
    // राहु-केतु / शनि-गुरु (सुधार-राउंड 19): पारंपरिक शैली की तरह हर गोचर-ग्रह की अपनी तालिका, आजू-बाजू
    if (RST.group !== 'all') {
      var groups = (RST.result || []).filter(function (p) { return (p.segments || []).length; });
      if (!groups.length) { box.innerHTML = '<div class="note" style="margin:4px 2px">' + L('इस अवधि में कोई पंक्ति नहीं मिली।', 'No rows found in this period.') + '</div>'; return; }
      var ph = '<div class="stpair' + (groups.length === 2 ? ' two' : '') + '">';
      groups.forEach(function (p) {
        var fullName = { rahu: 'RAHU', ketu: 'KETU', jupiter: 'JUPITER', saturn: 'SATURN' }[p.key] || (ST_CODE[p.key] || p.key);
        ph += '<div class="stbox"><div class="sttitle">TRANSIT ' + fullName + ' (' + planetName(p.key) + ')</div>';
        ph += '<div class="stscroll"><table class="stt"><tr><th>' + L('ग्रह', 'PLANET') + '</th><th>' + L('तारीख़', 'DATE') + '</th><th>' + L('चरण', 'ASPECT') + '</th><th>' + L('वक्री', 'RETRO') + '</th></tr>';
        stTblRows(p).forEach(function (r) {
          ph += '<tr class="' + (r.asp === 's' ? 'pair-a' : 'pair-b') + '"><td class="stl2">' + esc(r.code) + '</td><td>' + r.dt + '</td><td>' + (r.asp === 's' ? L('शुरू', 'Start') : L('अंत', 'End')) + '</td><td>' + r.dir + '</td></tr>';
        });
        ph += '</table></div></div>';
      });
      ph += '</div>';
      box.innerHTML = ph;
      return;
    }
    var rows = stAllRows();
    if (!rows.length) { box.innerHTML = '<div class="note" style="margin:4px 2px">' + L('इस अवधि में कोई पंक्ति नहीं मिली।', 'No rows found in this period.') + '</div>'; return; }
    var html = '<div class="stbox"><div class="sttitle">' + L('ट्रांज़िट — जन्म-ग्रह: ', 'TRANSIT — birth: ') + esc(ST_CODE[RST.birth] || '') + ' (' + planetName(RST.birth) + ')</div>';
    html += '<div class="stscroll"><table class="stt"><tr><th>' + L('ग्रह', 'PLANET') + '</th><th>' + L('तारीख़', 'DATE') + '</th><th>' + L('चरण', 'ASPECT') + '</th><th>' + L('वक्री', 'RETRO') + '</th></tr>';
    rows.forEach(function (r) {
      html += '<tr class="' + (r.asp === 's' ? 'pair-a' : 'pair-b') + '"><td class="stl2">' + esc(r.code) + '</td><td>' + r.dt + '</td><td>' + (r.asp === 's' ? L('शुरू', 'Start') : L('अंत', 'End')) + '</td><td>' + r.dir + '</td></tr>';
    });
    html += '</table></div></div>';
    box.innerHTML = html;
  }
  function northTransitLines(asc) {
    if (!RESULT || !RESULT.transit) return [];
    var t = RESULT.transit;
    var pos = { 1: [170, 52], 2: [84, 52], 3: [46, 98], 4: [60, 170], 5: [46, 235], 6: [84, 292], 7: [170, 288], 8: [262, 292], 9: [292, 238], 10: [282, 160], 11: [292, 106], 12: [262, 48] };
    var by = {};
    t.planets.forEach(function (p) { (by[p.rashi] = by[p.rashi] || []).push(p); });
    (by[t.ascendant.rashi] = by[t.ascendant.rashi] || []).push({ key: 'asc', degInSign: t.ascendant.degInSign, retro: false, isAsc: true });
    var out = [];
    Object.keys(by).forEach(function (rs) {
      var grp = by[rs].slice().sort(function (a, b) { return a.degInSign - b.degInSign; });
      var xy = pos[((+rs - asc + 12) % 12) + 1];
      var side, u;
      if (xy[0] < 85) { side = 'left'; u = xy[1]; }
      else if (xy[0] > 255) { side = 'right'; u = xy[1]; }
      else { side = xy[1] < 95 ? 'top' : 'bottom'; u = xy[0]; }
      for (var i = 0; i < grp.length; i++) {
        var p = grp[i];
        var off = (i - (grp.length - 1) / 2) * 12.5;
        var x, y, anchor = 'middle';
        if (side === 'left') { x = -8; y = u + off; anchor = 'end'; }
        else if (side === 'right') { x = 348; y = u + off; anchor = 'start'; }
        else if (side === 'top') { x = u; y = -12 - (grp.length - 1 - i) * 12.5; }
        else { x = u; y = 352 + i * 12.5; }
        out.push({ t: (p.isAsc ? 'ASC' : (SHORT[p.key] || p.key)) + ((!p.isAsc && p.retro && p.key !== 'rahu' && p.key !== 'ketu') ? '#' : '') + ' ' + fmtDeg(p.degInSign), x: x, y: y, anchor: anchor, c: p.isAsc ? '#1565c0' : '#700000' });
      }
    });
    return out;
  }
  function southTransitLines(asc) {
    if (!RESULT || !RESULT.transit) return [];
    var t = RESULT.transit;
    var grid = [[11, 0, 1, 2], [10, -1, -1, 3], [9, -1, -1, 4], [8, 7, 6, 5]];
    var cellPos = {};
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (grid[r][c] !== -1) cellPos[grid[r][c]] = [c, r];
    var by = {};
    t.planets.forEach(function (p) { (by[p.rashi] = by[p.rashi] || []).push(p); });
    (by[t.ascendant.rashi] = by[t.ascendant.rashi] || []).push({ key: 'asc', degInSign: t.ascendant.degInSign, retro: false, isAsc: true });
    var out = [];
    Object.keys(by).forEach(function (rs) {
      var cr = cellPos[+rs]; if (!cr) return;
      var grp = by[rs].slice().sort(function (a, b) { return a.degInSign - b.degInSign; });
      var side = cr[0] === 0 ? 'left' : cr[0] === 3 ? 'right' : (cr[1] === 0 ? 'top' : 'bottom');
      var u = (side === 'left' || side === 'right') ? (cr[1] + 0.5) * 135 : (cr[0] + 0.5) * 135;
      for (var i = 0; i < grp.length; i++) {
        var p = grp[i];
        var off = (i - (grp.length - 1) / 2) * 17;
        var x, y, anchor = 'middle';
        if (side === 'left') { x = -12; y = u + off; anchor = 'end'; }
        else if (side === 'right') { x = 552; y = u + off; anchor = 'start'; }
        else if (side === 'top') { x = u; y = -18 - (grp.length - 1 - i) * 17; }
        else { x = u; y = 556 + i * 17; }
        out.push({ t: (p.isAsc ? 'ASC' : (SHORT[p.key] || p.key)) + ((!p.isAsc && p.retro && p.key !== 'rahu' && p.key !== 'ketu') ? '#' : '') + ' ' + fmtDeg(p.degInSign), x: x, y: y, anchor: anchor, c: p.isAsc ? '#1565c0' : '#700000' });
      }
    });
    return out;
  }

  // ---------- प्रिंट / PDF + ऑल चार्ट PNG (चरण 5) ----------
  function todayStamp() {
    var d = new Date();
    return pad2(d.getDate()) + '-' + pad2(d.getMonth() + 1) + '-' + d.getFullYear() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function comboPlain(e) {
    if (e.type === 'aspect') return (e.label || '') + ' ' + Math.round(e.percent);
    return (SHORT[e.key] || e.key) + (e.natalRetro ? '#' : '') + ' ' + Math.round(e.percent);
  }
  function bhavaCellText(bn, mode, tab) {
    mode = mode || RMODE; tab = tab || RBHAVA_TAB;
    var bc = RESULT.tables.bhava[mode], sp = RESULT.tables.special[mode];
    if (tab === '159') return (bc[String(bn)].list159 || []).map(comboPlain).join(' · ');
    if (tab === '1579') return (bc[String(bn)].list1579 || []).map(comboPlain).join(' · ');
    if (tab === 'special') {
      var lord = planetName(sp.lords[bn]);
      var inb = (sp.inBhava[bn] || []).map(function (x) { return (SHORT[x.key] || x.key) + (x.natalRetro ? '#' : ''); }).join(' ');
      return L('स्वामी: ', 'Lord: ') + lord + L(' · बैठे: ', ' · Sitting: ') + (inb || '—');
    }
    return chainText(RESULT.brsss && RESULT.brsss[bn - 1]);
  }
  function bhavaRowsPlain() {
    var rows = [];
    for (var bn = 1; bn <= 12; bn++) rows.push(['B' + pad2(bn), bhavaCellText(bn) || '—']);
    return rows;
  }
  function planetCellText(key, mode, tab) {
    mode = mode || RMODE; tab = tab || RPLANET_TAB;
    var pc = RESULT.tables.planet[mode], sp = RESULT.tables.special[mode];
    if (tab === '1579') return ((pc[key] || {}).list1579 || []).map(comboPlain).join(' · ');
    if (tab === '159') return ((pc[key] || {}).list159 || []).map(comboPlain).join(' · ');
    if (tab === 'special') {
      var s = sp.rows[key] || {};
      return L('स्वामी: ', 'Lord: ') + ((s.owns && s.owns.length) ? s.owns.join('-') : '—') + L(' · देता: ', ' · Gives: ') + ((s.gives && s.gives.length) ? s.gives.join('-') : '—') + L(' · तारा: ', ' · Star: ') + (s.starLord ? (SHORT[s.starLord] || s.starLord) + '@' + s.starAt : '—');
    }
    return chainText(RESULT.prsss[key]);
  }
  function planetRowsPlain() {
    var rows = [];
    RESULT.order.forEach(function (key) {
      var np = null;
      RESULT.bnn.planets.forEach(function (p) { if (p.key === key) np = p; });
      rows.push([(SHORT[key] || key) + ((np && np.retro) ? '#' : ''), planetCellText(key) || '—']);
    });
    return rows;
  }
  function drawSimpleTable(ctx, x, y, w, title, headers, rows, widths) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8a6a2f'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText(title, x, y);
    ctx.strokeStyle = '#e8cfa6'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y + 7); ctx.lineTo(x + w, y + 7); ctx.stroke();
    y += 24;
    var rowH = 26;
    var topY = y;
    ctx.fillStyle = '#f7f1e5'; ctx.fillRect(x, y, w, rowH);
    ctx.fillStyle = '#7a5a22'; ctx.font = 'bold 13px sans-serif';
    var cx = x + 6;
    for (var i = 0; i < headers.length; i++) { ctx.fillText(headers[i], cx, y + 18); cx += widths[i]; }
    y += rowH;
    for (var r = 0; r < rows.length; r++) {
      if (r % 2 === 1) { ctx.fillStyle = '#fffdf8'; ctx.fillRect(x, y, w, rowH); }
      ctx.fillStyle = '#222'; ctx.font = '13px sans-serif';
      cx = x + 6;
      for (var c = 0; c < rows[r].length; c++) {
        ctx.fillText(String(rows[r][c] == null ? '' : rows[r][c]), cx, y + 18, Math.max(20, widths[c] - 10));
        cx += widths[c];
      }
      y += rowH;
    }
    ctx.strokeStyle = '#e2d5ba'; ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, topY + 0.5, w - 1, (y - topY) - 1);
    return y + 16;
  }
  function pEnt(e, idx, pmode) {
    if (!e) return null;
    var cls = idx === 0 ? 'ceb' : (((e.type === 'planet' && e.key === 'saturn') || vakriMember(e, pmode)) ? 'ceg' : (e.percent >= 20 ? 'ceg' : 'ceo'));
    var t = e.type === 'aspect' ? (e.label || '') + ' · ' + Math.round(e.percent)
          : (SHORT[e.key] || e.key) + ((e.natalRetro && e.key !== 'rahu' && e.key !== 'ketu') ? '#' : '') + ' · ' + Math.round(e.percent);
    return { t: t, c: cls };
  }
  function printBhavaBlock(mode, tab) {
    mode = mode || RMODE; tab = tab || RBHAVA_TAB;
    var bc = RESULT.tables.bhava[mode];
    var n, i, html = '', B = bdkOn() ? bdkCalc(mode) : null, bt = B ? ' bdkP' : '';
    if (tab === 'brsss') {
      var maxB = 0;
      for (n = 1; n <= 12; n++) { var lb0 = (RESULT.brsss && RESULT.brsss[n - 1]) || []; if (lb0.length > maxB) maxB = lb0.length; }
      for (n = 1; n <= 12; n++) {
        var lb = (RESULT.brsss && RESULT.brsss[n - 1]) || [];
        html += '<tr><td class="rlab" data-lord="' + n + '">B' + pad2(n) + '</td>';
        for (i = 0; i < maxB; i++) html += '<td class="entc"' + (lb[i] ? ' data-pl="' + lb[i] + '"' : '') + '>' + (lb[i] ? esc(SHORT[lb[i]] || lb[i]) : '') + '</td>';
        html += '</tr>';
      }
      return '<div class="pBlock"><div class="pTitle">BHAVA COMBINATION — NATAL — BRSSS</div><table class="pcols">' + html + '</table></div>';
    }
    var key = tab === '1579' ? 'list1579' : 'list159';
    var max = 0;
    for (n = 1; n <= 12; n++) { var l = (bc[String(n)][key] || []).length; if (l > max) max = l; }
    var hb = function (n) { return B && B.bhava === n ? bdkB(false) : ''; };
    var ms = mode + ' · ' + (mode === 'AP' ? L('परिवर्तन के बाद', 'After Parivartan') : L('परिवर्तन से पहले', 'Before Parivartan'));
    for (n = 1; n <= 12; n++) {
      html += '<tr><td class="rlab" data-lord="' + n + '">B' + pad2(n) + hb(n) + '</td>';
      var list = bc[String(n)][key] || [];
      for (i = 0; i < max; i++) { var e = pEnt(list[i], i); html += '<td class="entc ' + (e ? e.c : '') + '">' + (e ? esc(e.t) : '') + (e && i === 0 && B && B.hit(list[0]) ? bdkB(true) : '') + '</td>'; }
      html += '</tr>';
    }
    return '<div class="pBlock"><div class="pTitle">' + L('भाव Combination', 'BHAVA Combination') + ' — NATAL — ' + ms + '</div><table class="pcols' + bt + '">' + html + '</table></div>';
  }
  function printPlanetBlock(mode, tab) {
    mode = mode || RMODE; tab = tab || RPLANET_TAB;
    var pc = RESULT.tables.planet[mode];
    var n, i, html = '', B = bdkOn() ? bdkCalc(mode) : null, bt = B ? ' bdkP' : '';
    if (tab === 'prsss') {
      var maxP = 0;
      RESULT.order.forEach(function (k) { var l = (RESULT.prsss[k] || []).length; if (l > maxP) maxP = l; });
      RESULT.order.forEach(function (k) {
        var lb = RESULT.prsss[k] || [];
        html += '<tr><td class="rlab">' + esc(pLabNat(k)) + '</td>';
        for (i = 0; i < maxP; i++) html += '<td class="entc"' + (lb[i] ? ' data-pl="' + lb[i] + '"' : '') + '>' + (lb[i] ? esc(SHORT[lb[i]] || lb[i]) : '') + '</td>';
        html += '</tr>';
      });
      return '<div class="pBlock"><div class="pTitle">PLANET COMBINATION — NATAL — PRSSS</div><table class="pcols">' + html + '</table></div>';
    }
    var key = tab === '159' ? 'list159' : 'list1579';
    var max = 0;
    RESULT.order.forEach(function (k) { var l = ((pc[k] || {})[key] || []).length; if (l > max) max = l; });
    var astro = (RESULT.astro && RESULT.astro[mode]) || {};
    var cols = Math.max(7, max);
    var ms = mode + ' · ' + (mode === 'AP' ? L('परिवर्तन के बाद', 'After Parivartan') : L('परिवर्तन से पहले', 'Before Parivartan'));
    RESULT.order.forEach(function (k) {
      var list = (pc[k] || {})[key] || [];
      html += '<tr><td class="rlab">' + esc(pLabNat(k)) + '</td>';
      for (i = 0; i < cols; i++) { var e = pEnt(list[i], i, mode); html += '<td class="entc ' + (e ? e.c : '') + '">' + (e ? esc(e.t) : '') + (e && i === 0 && B && B.hit(list[0], k) ? bdkB(true) : '') + '</td>'; }
      var partner = astro[k];
      html += '<td class="entc cep">' + (partner ? esc(SHORT[partner] || partner) : '') + '</td>';
      html += '</tr>';
    });
    return '<div class="pBlock"><div class="pTitle">' + L('ग्रह Combination', 'PLANET Combination') + ' — NATAL — ' + ms + '</div><table class="pcols' + bt + '">' + html + '</table></div>';
  }
  // राउंड 66 / टास्क 10-ख: 3-11 तालिका — बिलकुल वही जो screen पर (सदा NATAL का mode)
  function printPlanetBlock311(mode) {
    mode = mode || RMODE;
    var tg = (RESULT.tables.r311 && RESULT.tables.r311[mode]) || {};
    var max = 0;
    RESULT.order.forEach(function (k) { var l = (tg[k] || []).length; if (l > max) max = l; });
    var cols = Math.max(3, max);
    var html = '';
    RESULT.order.forEach(function (k) {
      var list = tg[k] || [];
      html += '<tr><td class="rlab">' + esc(pLabNat(k)) + '</td>';
      for (var i = 0; i < cols; i++) {
        var e = list[i];
        html += '<td class="entc tgc">' + (e ? esc(pCode(e.key)) : '') + '</td>';
      }
      html += '</tr>';
    });
    var ms = mode + ' · ' + (mode === 'AP' ? L('परिवर्तन के बाद', 'After Parivartan') : L('परिवर्तन से पहले', 'Before Parivartan'));
    return '<div class="pBlock p311"><div class="pTitle">' + L('ग्रह 3-11 संबंध (60° ±3°)', 'PLANET COMBINATION') +
      ' — NATAL — 3-11 — ' + ms + '</div><table class="pcols">' + html + '</table></div>';
  }
  function printBhavaSpecial(mode) {
    mode = mode || RMODE;
    var sp = RESULT.tables.special[mode];
    var B = bdkOn() ? bdkCalc(mode) : null;
    var html = '<tr><th></th><th>' + L('स्वामी', 'LORD') + '</th><th>' + L('बैठे ग्रह (A)', 'PLANETS(A)') + '</th><th>' + L('तारा (A) में', 'IN STAR OF A') + '</th><th>' + L('फलदाता', 'LORDSHIP') + '</th></tr>';
    for (var n = 1; n <= 12; n++) {
      var inb = (sp.inBhava[n] || []).map(function (x) { return pCode(x.key); }).join(', ') || '—';
      var instar = (sp.inStarOf[n] || []).map(function (k) { return pCode(k); }).join(', ') || '—';
      html += '<tr><td class="rlab" data-lord="' + n + '">B' + pad2(n) + (B && B.bhava === n ? bdkB(false) : '') + '</td><td class="entc plbtn" data-pl="' + sp.lords[n] + '">' + pNoHash(sp.lords[n]) + '</td><td class="entc">' + inb + '</td><td class="entc">' + instar + '</td><td class="entc">' + pNoHash(sp.directors[n]) + '</td></tr>';
    }
    return '<div class="pBlock"><div class="pTitle">BHAVA COMBINATION — NATAL — SPECIAL — ' + mode + '</div>' + (B ? bdkLine(B) : '') + '<table>' + html + '</table></div>';
  }
  function printPlanetSpecial(mode) {
    mode = mode || RMODE;
    var sp = RESULT.tables.special[mode];
    var B = bdkOn() ? bdkCalc(mode) : null;
    var html = '<tr><th></th><th>' + L('स्वामी', 'LORD') + '</th><th>' + L('बैठा → देता', 'sits → gives') + '</th><th>' + L('तारा', 'STAR') + '</th><th>' + L('फलदाता', 'LORDSHIP') + '</th>' + (B ? '<th>' + L('बाधक', 'BADHAKA') + '</th>' : '') + '</tr>';
    RESULT.order.forEach(function (k) {
      var r = sp.rows[k] || {};
      var owns = (r.owns && r.owns.length) ? r.owns.join(',') : '—';
      var gives = (r.gives && r.gives.length) ? r.gives.join(',') : '—';
      var sits = (r.sitsAt != null) ? pad2(r.sitsAt) + ' → ' + gives : gives;
      var star = r.starLord ? pNoHash(r.starLord) + ' - ' + r.starAt : '—';
      var sg = (r.starGives && r.starGives.length) ? r.starGives.join(',') : '—';
      html += '<tr><td class="rlab plbtn" data-pl="' + k + '">' + pSpecLabNat(k) + '</td><td class="entc">' + owns + '</td><td class="entc">' + sits + '</td><td class="entc">' + star + '</td><td class="entc">' + sg + '</td>' + (B ? '<td class="entc bdkC">' + bdkCell(B, k) + '</td>' : '') + '</tr>';
    });
    return '<div class="pBlock"><div class="pTitle">PLANET COMBINATION — NATAL — SPECIAL — ' + mode + '</div>' + (B ? bdkLine(B) : '') + '<table>' + html + '</table></div>';
  }
  function printDashaBlock(only) {
    var d = RESULT.dasha;
    var rows = '';
    d.mahadashas.forEach(function (r, i) {
      rows += '<tr' + (i === d.running.mahaIndex ? ' class="cur"' : '') + '><td>' + planetName(r.lord) + '</td><td>' + fmtISO(r.endISO) + '</td><td>' + (r.age ? (r.age.y + 'Y-' + r.age.m + 'M-' + r.age.d + 'D') : '—') + '</td></tr>';
    });
    var html = (only === 'bhukthi' || only === 'andhiram') ? '' : '<div class="pBlock"><div class="pTitle">' + L('VIMSHOTTARI — DHASA (चल रही: पीली पंक्ति)', 'VIMSHOTTARI — DHASA (current: yellow row)') + '</div><table><tr><th>' + L('महादशा', 'Mahadasha') + '</th><th>' + L('अंत तिथि', 'End Date') + '</th><th>' + L('आयु', 'Age') + '</th></tr>' + rows + '</table></div>';
    if ((only !== 'dhasa' && only !== 'andhiram') && d.running.bhukthis && d.running.bhukthis.length) {
      var rows2 = '';
      d.running.bhukthis.forEach(function (r, i) {
        rows2 += '<tr' + (i === d.running.bhukthiIndex ? ' class="cur"' : '') + '><td>' + (r.blank ? '—' : planetName(r.lord)) + '</td><td>' + fmtISO(r.endISO) + '</td><td>' + (r.age ? (r.age.y + 'Y-' + r.age.m + 'M-' + r.age.d + 'D') : '—') + '</td></tr>';
      });
      html += '<div class="pBlock"><div class="pTitle">' + L('BHUKTHI (चल रही महादशा की)', 'BHUKTHI (of current mahadasha)') + '</div><table><tr><th>' + L('भुक्ति', 'Bhukti') + '</th><th>' + L('अंत तिथि', 'End Date') + '</th><th>' + L('आयु', 'Age') + '</th></tr>' + rows2 + '</table></div>';
    }
    if ((only !== 'dhasa' && only !== 'bhukthi') && d.running.andhirams && d.running.andhirams.length) {
      var rows3 = '';
      d.running.andhirams.forEach(function (r, i) {
        rows3 += '<tr' + (i === d.running.andhiramIndex ? ' class="cur"' : '') + '><td>' + (r.blank ? '—' : planetName(r.lord)) + '</td><td>' + fmtISO(r.endISO) + '</td><td>' + (r.age ? (r.age.y + 'Y-' + r.age.m + 'M-' + r.age.d + 'D') : '—') + '</td></tr>';
      });
      html += '<div class="pBlock"><div class="pTitle">' + L('ANDHIRAM (चल रही भुक्ति का)', 'ANDHIRAM (of current bhukti)') + '</div><table><tr><th>' + L('अंतर', 'Andhiram') + '</th><th>' + L('अंत तिथि', 'End Date') + '</th><th>' + L('आयु', 'Age') + '</th></tr>' + rows3 + '</table></div>';
    }
    return html;
  }
  function printSpecialTransitBlock() {
    var rowsAll = stAllRows();
    if (!rowsAll.length) return '';
    var rows = '';
    rowsAll.forEach(function (r) {
      rows += '<tr><td>' + esc(r.code) + '</td><td>' + r.dt + '</td><td>' + (r.asp === 's' ? L('शुरू', 'Start') : L('अंत', 'End')) + '</td><td>' + r.dir + '</td></tr>';
    });
    return '<div class="pBlock"><div class="pTitle">' + L('स्पेशल ट्रांज़िट — ', 'Special Transit — ') + planetName(RST.birth) + ' · ' + RST.mode + '</div><table><tr><th>' + L('ग्रह', 'PLANET') + '</th><th>' + L('तारीख़', 'DATE') + '</th><th>' + L('चरण', 'ASPECT') + '</th><th>' + L('वक्री', 'RETRO') + '</th></tr>' + rows + '</table></div>';
  }
  function printRunBox() {
    var d = RESULT.dasha, lines = [];
    var mi = d.running && d.running.mahaIndex;
    if (mi != null && d.mahadashas[mi] && d.mahadashas[mi].lord) lines.push(planetName(d.mahadashas[mi].lord) + L(' दशा: ', ' DHASA: ') + fmtISO(d.mahadashas[mi].startISO) + ' → ' + fmtISO(d.mahadashas[mi].endISO));
    var bhs = (d.running && d.running.bhukthis) || [];
    var bi = d.running && d.running.bhukthiIndex;
    if (bi != null && bhs[bi] && bhs[bi].lord) lines.push(planetName(bhs[bi].lord) + L(' भुक्ति: ', ' BHUKTHI: ') + fmtISO(bhs[bi].startISO) + ' → ' + fmtISO(bhs[bi].endISO));
    var ahs = (d.running && d.running.andhirams) || [];
    var ai = d.running && d.running.andhiramIndex;
    if (ai != null && ahs[ai] && ahs[ai].lord) lines.push(planetName(ahs[ai].lord) + L(' अंतर: ', ' ANDHIRAM: ') + fmtISO(ahs[ai].startISO) + ' → ' + fmtISO(ahs[ai].endISO));
    if (!lines.length) return '';
    var h = '<div class="pRunBox"><div class="pRunTitle">' + L('चल रही दशा / RUNNING', 'चल रही दशा / RUNNING') + '</div>';
    lines.forEach(function (t) { h += '<div class="pRunLine">' + esc(t) + '</div>'; });
    return h + '</div>';
  }
  // 1.0.4 / टास्क 02: जो offset लगा वही छपे — साथ में टाइम-ज़ोन और DST/युद्ध-काल की बात
  function offsetLineText(rec) {
    var T = window.BNNTz;
    var gmt = Number(rec.gmt), dst = Number(rec.dst) || 0;
    if (!isFinite(gmt)) gmt = 5.5;
    var off = Math.round((gmt + dst) * 60);
    var out = T ? T.fmt(off) : fmtOffsetHours(gmt + dst);
    if (rec.tz) out += ' · ' + rec.tz;
    if (dst) out += L(' (मानक ' + (T ? T.fmt(Math.round(gmt * 60)) : fmtOffsetHours(gmt)) + ' + ' + dstText(dst) + ' DST)',
      ' (standard ' + (T ? T.fmt(Math.round(gmt * 60)) : fmtOffsetHours(gmt)) + ' + ' + dstText(dst) + ' DST)');
    return out;
  }

  var BRAND_SMALL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwMDAgQDAwMEBAQFBgoGBgUFBgwICQcKDgwPDg4MDQ0PERYTDxAVEQ0NExoTFRcYGRkZDxIbHRsYHRYYGRj/2wBDAQQEBAYFBgsGBgsYEA0QGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBj/wAARCABwAHADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD4i0vTNR1rWbbSdJs5ry9upBFDbwqWeRicAADqa9Cu/DPw68CObPxdf6h4q19OJtK8PzJFa2jd45btlbe46ERqQDkbqr6HdTeBfgrdeLrJjFrviC4l0jT7kcPa20aKbmVD2ZvMSMMOQC+K29Y8YTS61D4Tu/EV/wCHDbWNmun6pZzyRxR7rWJvLuY0PKEk4kUblzyGHAwxuNxFbEezpL92r3s7N8tk9k3ZN20966fbXWhh6cafNN+9p0vve3Va6ddDJi8b+AIvlj+BunyKOAZ9ZvWb8SrKP0FOk8b+BZPu/AzSE+mrX/8A8crO1DXvihoPiJdF1Xxb4itLhihVl1KV0kR/uyRsrEOhHIZSQR0rU8U6n8RvC6W/2r4geJJjNPcwAG6uIwfJk2b1JbDKxzjvweOhPfTwkJcq/m2/eTd/mcsqsld9v7qK58XeCT0+Cmlj/uK33/xdKvizwUD/AMkT0s/9xS//APjlM0fUviRrFnJqb+NdY07Som2TapfalNHAp/uqckyP/sIGb271pf8AC19a8PxPb+EvEniC8u2G19b1S6kZx6+RAWKxf7zbn9NnSplhHzOnSi5S/wCvtSy9X09N/IFV05pOy/wo7Hwl4f8ADfiC9gTUvgnpekxzpvhik1W+a6nX+9HCZQQn/TRyqf7RPBq+K9G0Dw7fXIsvgno+pW9uPMlEeqX4uIE/vSwiUkL/ANNFLRn+9ngee+D9L8QeJ/Gj6pFftPPA63N9cXV4Uklj3fOC7EFiQCMZ5pPFdjr3hfxumpnU3hupXe5srm1vTJJHGJGVfnUkqRtxjPb0rKOVVFi+X22lvh5p7+vNfbr87dC3ioOjzcmt97Lb7jQ/4S/wWQCPgho//gz1D/47Tl8Z+DUOT8DtE/HUtQ/+O1dX4sax4gQQ+K/EviLTr7G1Nb0i7kUn/r4twwWT/fTY3c7zWbrep/EvSrJNSPjjWdT0mRtkWqWWqTSwMf7rEkGN/wDYcK3tXRHCK/s6sXGT2/ezs/R9fTfyMvau3NF3X+FFw+PvBYj2j4FaBn1Oo6h/8dqW2+IvgGKQC7+AmhPH/Fs1O/VvwJkP8qyvDviDx/4h1Geyj8d+JohDay3LPHdTzBQi5+YB8gHgZ55I4NZ+k+IviZ4i1ZNN0nxV4huLhlLtnUpFSNByzu5bCIo5LEgClVwEYqSatbV/vJ6fgVTxEnZ33/uo6++034R/EeQWvgy0v/AniNxiDTtWuvtFhev2jS5IVoXPQCQFSeNwryXUNPvtI1a50vU7Sa0vLaRoZoJlKvG4OCCPWvWNG8XTDVrjwlbeIr/xF9o06+GoapezySRSbbSVhHbRuflQMoJkI3NjgKODzuvTyeNPg/YeMrkmTWdHuE0bUpzy1zEyFraVz3YBHjJ7hFrgwWNr4fEezqr927Wu7tOV7bpOzatZ6ptdHZdeIoU6lPni/e16W2tfq9db/eaHxGsWtf2f/hW2MLJa6nJ9SbvGfyA/KsbxVpFzrXxLuLW0aFXj0q1uCZWIG1LGJm6A84BrU+Il60/wK+F0RbPl2mpDH/b4ayvFFvrF78WU0/QUupb+6srGGKK1JDybrKHK8dsZz2xnPFVgJWlF3t/G3/6+K5FdJpq3WP5MfY6qdPupvh74xtJtV022u5LaE2fz3Wnz79pe1J+8pYcxH5X/ANlsMNnXvBmn/DUxXnidl8S3M7uNPtbcutmNpwftUnDCQcbrdSGH8TLwDl3Or2vgpp7bQr9NT8VT7hfeIEfzFtC33o7V+78kNP1PITA+Zsnwv4kudGmk0q6t4dS0XUXVb3TLtyscp6CRX6xSrniQcjocgkHuVOtNOtS0h1Wzl3a/l/Dm623eF43VOWsunW3ZPv8Ap57Et0fGPjeR9SNjf6nFaARBLG1Jgs1OSsaRxjbEvBwABnB6nNejfBf4feHtY0vX9d+IdheHSYiumwW9ufKu/tLsuGiDcbl3LwwwQW9K3PBl7N8INC8Yvour3UNzLdWEsctvdoJ0tNzB1ZoiV3BiFJHHQ4HSuh19PGvjfXrSJ9aGq6NI8d155nzcRlGIaPeIwHYBnBO04wDyMA/F5zxVWnGeFwVqVNNWnezslGTsrW621ffQ+4ynhGNJwxeZN72lC3vdr/dt5+SK/hX4UeBvCHi2LxBLqlx4pS5mX+wtPltmh537N11EOZGEgKrEvDlSSQobFjxb8HfAHivxbL4hsdVn8K29tKx1zTILVpsMX2FrSI8xsZflaFuELAglSubEzXdn8RdAh8F65orX+nTg28aaiLySGEby7TIDkFfNlwQSTuVcZxWpaQ3V78QNctfGniLw/wD2jq0vmTxvqos5ZoW8soYEPJLiGLJZhjawxnNfKvPc1jP6x9YfO1vpflva3Jbl215v5uh1vJ8rv7H2fuXv529e/wA7Hlfxt+G+gaHpnh3xB8PLG9/se43abPbXJ8y8W6RmyZQvG5trcKMAKPWvNbf/AITPwNJHqX2DUNLhvAYjHfWpEF4owWR45BtlXkZBBxkdDX07oum+PvAWq3tuNYGl6JE8t6boTgXUu9sLHvMZEbEKgBwN2ScgZAxPFGjav8d/Dfgma4v7m8vIJ7+WZ7i+iW4ltDIojVDMygsSpUHoACcHGD9Jk/GNSlGGFzDlqUnJp1G9bNSkrq1ult+2hw5xwnTtPHZfKyurQ+1ba/pbf/gnkOh+CtO+JgkvfDAXw7dQOq39nPvktDu6fZX5ZpDg4tjlj/Czcgc3rniG3jsJPCnhm1uNL0YSBbprkbbq/dT9+5I6AHkRD5V/2m+Yx+KPEN1qt0ml20MGm6RpsjJZadZyFooiDgyF+skjYBMh5PGMAADXi1C0+ISx2mtXcNh4vQBbTWJWEcep4+7Fct0WboFnP3uA/Zx92oVadq2Iu6e6V7uPZt/a9deXz+JfE3hK8Kekvuv6dv18tiDwvo1zoXxYl0q6eKSWPTL198JJR1fT5XUgkA4KsD0rZ8DaW1x+zT8S7kjKxyaS49j50gz+RrC8IQ6pbfFm6ttbjuotRistSS4S7z5quLKYENnnNangnUJIv2fPiPahyFf+y8j/ALbvXm5m25N3v/A2/wCvj/U6sKla1v5//SV+hm+NG3fBz4dD0tdQ/wDStq6T4hT3eg6PBdeHrUJFq9haW+qaxG4eVW+yxf6HxzCpUBiOsmepUbRy/jI/8Wi+Ho9LW+/9Kmq1r/iG88PfEm5aOGK8sbrT7CG9064yYbuP7JCdrAcgg8qw+ZTyDWVGlKpOm4q9nWdu/wC8Wn6q+l181rOShGSel1DXt7ph3fhLXdL8ORa5d2apYy+WUkWVWyJE3ocA5wR+oI613PgLw/8ADTXfhpqOq67YavLrGn3KQTCDUlghjjk+5cFfKZsBvlIzjoe9c54pjvp/DNvqejaxf6j4WZ0iSG4k3Pp0oTasEwHAIUYRx8rqOMEMo0rGOTw6Zo7K5trK0jHkXk0ke9rnKAsHOCNp3fKpBBwe9aZ5jqlTBxhTqOM2+l1omrp9U9beup7PCmRrFYqdepBSpU7XTe7d2rNW00bbvsu7SNWyWW++2T6/aNNZsrJBdpclVBU4kAwc7XwMhh0DkcisCbxrN4k1KOwur/8As/wzEQn2aNjCs6r0345I9EGQPTOSadxqNteeFJE0LT7i2eeBlnj3M6rJvwTuY/KpRjgduareEtAtJ5UuL6K6ubcHBW0gaXPrkgdPYda8LCUaFByxOIjdxdort5pXav5/M+pxkMbnVeNHDyt7S7lJvS3a9tkt0l2R1fg3RfEHiH43WLfDKzSGKeb7IGaItbtE/DowYDcu3Oc4wATkYzW78S/h34z8E/F+41b4l6emp6SZRBHqFvCfsghUYSPCA+UAuMAjpyCc5r6J+GUvg3xB8M10j4aSRS69aw3Eer2jR7ZzBJsAdYyVYoFRo3UYbbM5Ga9Oh1bw54N+Hz6T8WbyBZtSihttL0cwG4u7qONWBZbdN7lSGVFBydsS7uTXJjMzxFKf1+nTXMl8LWrW/Kpbqfya6W6nDmWVYPC0Pq8JtxT+K+sne11G9uW2qV7vdvovhbSviKnhbWzost7/AGr4JuyYmtZHM4s1fgmPPIXn5ozgEdgQCPSo0bwr4usLvRbCWOziQW322a83QmVlZELsckLGrNtCqQQYycZNc98ZPg5oSNP4h8LWureHbB8lrXXtPls40JPG12GAp/ut068DOGaiNO0X4b6ReeP9MvLlra0tbe2s4ZWUXM+NrOXUlWiEcSZIyG3AA142NqYLM1DE4OLXtLxnC2t/S6V+7vbZs0yXE1cFJ06srxWqd94vRq/p09Tnvid4Y+GPhz4eaPqfhvT9Zg1fVZ5FhS61NbiIwRnDT48pG+ZuFyfU15Wml3t5pl7qFvbM9rZKjXEo6RhmCLn6kgYFe5+P7VvEK2Uc/wDYl/pt4skemXNhbNHJa7E3KEkY5dAMBhjaCSByOPMvC9pNb+E73WNf1K8sfCs7CGW0t5NsmryoQ4hiB44IUtIRhB6khT95wvmsp5d++m5TT63bs27JdW0k16q+x8xxNk6oYmNejBRpVL8tunLa97+qd+z73S6vwDcT+I9FuNU8S25E2l6be2umay7BZLs/Y5R9jYHmYIhLBxzGAATgqByPhKQj4M+Pk/vLp36TtVzw94ivfEfxMjmuI4ra1t9K1CGzsLYFYbSL7HMQiD9SxyWJJJJNUPCZ/wCLQeOx6pYf+jzTrUJUpz5la7ou3RfvNv100u9DzqU1NRtrZT17+4L4xP8AxaX4f/8AXrff+lTUeKLD+1PixBpv2mG3NxbafEJpjhFzaQjJpvi//kk/gD/r2vv/AEqNO8T6XqWt/FVNM0e2kubyWzsdiIcYxZwksSeFUAEljgAAkmunAzUJqTdre217fvEZ4mN42Sv/AA//AEgg00634Y+IF3oOlwxazLJM+m3GnxAzQ6iu7BjwOSCRkEcqQCCCM10F3Z3Wm6jPqP8Aa8tnEmUT7LcLIZNnDb5MbSEbKFxkMQcCqMd5p+ht/wAIn4S1GKTUb1TbX/iFQQGyMG3tj1WIn5Wk+8/svDQmxvbrToPD18ptFgtSLp1wwSKNi+5SODnOMepFcGbuNWcZtJX3utWv5rfLRb97aH2vBFGrTjVqK7itknZOenLFyW3xX3S33XMng6rd654nDSvqN/exGQRRLIxIkY9Ao7n0wPyr0L4Z+FNJ1U79YbWIgLZoXi06WNZYJ14WXy5AVkUEYZMqSOQcjBp/D7w9BruuaVf+F7W5k1HT9Rid44SXeKEMwbcXwhYgDaFwc544yNy+vJ/D/wAVL+O8NxY3V7eTyrbzrtdcN1JHy5YHOATyG9RXj47HpP6thopOKvZ7+d12trc9vh/CU62OkswrX9rZKUZO0W9Y2k9U0/daa62Z1PgzRk8L/Hnw1f2utXGoi5uxY3rS2C2bQxSuqADY3z5DEngDIHXPHvXjr4Z+OdY+IV/q3g6T+zYoI49PS8tbSG6uriONmUg+a42AdgAeWPTHPzqmtTaNrumavCIp57a8iulinSRlm2MH2koCRnHXB4r7V8BeN4PEug3Orw38UszzPLKkNrNDHbFufLzKAWI6575BwARXwfEuc4jC0aNflTim7pptbJLTb0vp5Hu8XZNDLuShhpSlprJtN3fmlf8AWx86fFD4XX3hjwDrniDWtS16/vJdPXTtM0vUbpJ5GuZsRtMY4QEViXwka7to5JJOF+avDniPxl4CtI1t/Emt6ZYNKYp7aCdlWFweQyc7W9Rtz9a+q/iZ8Qn8S/HPR/Dvh6SfUJ9F1CG5vbe1Xc25gwGGPy7kGTjIO51P8Brw3xfpXhDw3f8AiKf4maBq7eIdT1Z5bVRIyebZkqP3bxN5aypliwkDZIQYGc17HDWPnUoSWPo39raSjFK6W0Uo7WS95u/W76nwmJhUoSpVqMveg7NvZ97u99/dt5aEix6nrOot4jj1m+1oSIttcPqt2qy26yghFjlwE2yH5FkIUKzDIzg15vqkms+KviBBpGrxJo8sUg0+GxeNo4tNRTjywnVQvJPcnJJJJNeo/wDCM+IbLSdS+F/hezOty6np9vHYXQURrNZyyC4WeRicJ/CuCeCrD0rkNZWyuPE134E8V63bDW9HlNjY+KUY+W7R/L5Fw3VowQVSb7yYGcr9363hnEUoTnKKTstLfEoWVpcva7tayenXU5uMnKtOk4tqDSaTd1frG781/wAMrGB4LtZLD4n3NjNjzLez1OF8Y6raTg9PpTfCZ/4tH45H+xYf+jzU3hPStS0P4qT6Tq1pJaXkFhqCyRP2/wBCmIII4KkYII4III4qLwmM/CPx0f8AYsP/AEea+gx81Oo5Rd0/Y6/9xGfK4RNKzXSp/wCkDvGS4+Evw/Pra33/AKVGup8brdf8I/N/wiIjYNp9mfEJiJ+2BRbRbQw/59cbTlcjd9/HyisDx1D5fwY+GsmPv2mofpdmnXtp4kvfjTCnhGSSPV0sbSWJopAhAWyiLcngjAOQeCMg8VxUqfPKErr3XWeuztUW/wCafRpOztY3lUtGStuoLTf4en9baHBnBjBVtpByGBxj3rt0vLSPU7qwXU5LyRrU2tzcSQhQC2CHDDqu4DJPY5pn2LSPHiGTRoLbSfExGZNLXEdtqB7tb54jkP8AzyPyt/ARwlZ8erPo/hGHRooI7aSW7kTUWuIiWjKkAKy/eHHb2NdWbNYpR5Vaa0cdLq+t766aO1tG/NWPoODcXHAzqqpJKFlK+utnblSulduSu38MU+jPWf2e/EFloltrXh26jaO7MhuJG2EgxkIjAsOmCPUH5wR3rE/aC12wvJtIsrNJPtit50cwQqRGNyjDHk88dSfl5rz0Sy2kEHijTmEiWN0oiMoOJiGGFcZyU2jBHcHFPsrZtW8YpqmsywxG+mkdGZvLiD7h8oJPyjk7fTAr5WOVUoY+WZyk+t1/eSt+Wv4HqYmFanR+o017rSal/cctH9+ifXc6Pwp43t9Lv9O/4Trw/ca1o8c6G5ht5TBJMgPzJuH3SfUYr6n8QeOvFWufCjUbj4b+EpfBnhi3idYLm7cNOcg7VjUZAOf4iT+fNeaeFfC2htAo1ewt9QSNfMa1k2xStgfKpVgCASAAysV+bO1QK9b8W6vBq+ix2CkxxeXvGnRSJL5fy/MojQYODwXdtvGdrA18Pn+Mw+LqUoQor3Zczvqumy9O+i3sz6LEVq9dQVepKaira/5rV+Tevmz53/Z08Q2Fvb63Y6n5pv5ZjJcTurMzo+Fbc4wQchs8g85HetL476t/wmeteHfBmkWr3OpNL58R2kYQhkX5j26knPAjya4PW9DvNI8S3njvw3HbXVppeowRyS58y2lnZj8gIP7xchQ3Zsmuq0rQNF034U6Z8ap7l7K31a6OkanbcyGJ/NPmPDzny2RACueAWA4r6TEUcPDGRzWDbcnaMd7VHHRNLXbXz20PmqUn7NZfWaUV9rvFPddOlvx1OyudW8PP4lsfDEPje/8AD+o/2LFpel6jBYKyOII2zM0jgFY3ffgqeFAOa+WiSyFnfezElmJyWPrmvbPE/wAS5viN8ALnw9r1rY3ep6brUEGgXNhamJ7hHDCRET72NoXI9WTIzXHW2kWHg68t7a8s4Ne8YTOsdto4Alt7GRjhfPxxLNkjEQ+VT98k5SvpeEKDy+lV9rF+0bUeXTXlV+ZSsnytSV+b4Wmt3Y+c4jxTx1WCg/citHrs+611unturdEdH4G+0nw7GPGKxrImlXx8ONISLwobWXcuO9rjcQXxhsbMgsK5Lwchb4PePyP4YtPP/kwak8Oya1N8Zb1/Ec882q/YtRFw87ZbcLKYfljGMcYxjjFW/h9b+d8EPiY//PODTT+dya78RSdJ1JN7ui7LZXqdPz83d2V7Hn06ikoq2ymvP4epe+JNoYfgH8KpSOGs9S/9LDWZquneL3+JAvvDttfWzNYWmL4AwxIgtItzNK2FVRjOSeMetbfiHT9T8XfC74QeH9IiM9zcJqNsg7K32vJLHsFU7iew5rq9B8KeJ9W0HU18Balp2naBplm80d7qMIuLjURG6p5rearBI3yzIIxgKAME81zzxqw8FJOKadRPm2V57vrq4uytrr2OjD4WWJk4Ri38L93fRf8ABWvp3PNbWFPD8Il8I6VdeIdWBwdd+xvJbW7Dr9lQr8zA/wDLVx/uqPvVdittW8WxLZ+OPDuvfbgNsHiOHT5ZJl9FuVC5nT/a/wBYvqw+Wux+E3hmPxv+0XqXhL4nte6pFBpt1JEyXUlmqtCuYjGF2hY2xwMAYORiuil8DfCzRfiN4DPiTTtZt9H1jw7c6nrtpbapLPDZyRRNIHtblTiXhTuXc+PXJFTis2w2Hq+yqyvVtzXWrtZvR6aWT05VFvda65RoVJL3VaN7Wei7a+fne/meLv4U8beHJr3QrvwnqWp6fPhm+zW8jxv3WSNwvB6dRnsQDTbDRfFDWr6PdeBfEV9p8jBl3adL5kTf3gQvX9D6V67dfDDQPB3jjRNB8R2NzrWm6h4nWCDV4b+dPt2lyQiRGQK4UOM8kd1x0OTj/Ez4f6D4P8L694g8Om51Xw/qcljeeGdZa7lzHbzeZ5sLqG2tIhRV+YZwc9+OeObYHGThGM1zVLWaTSbva697R+W9k+x62HzPH4OCSd4wTVnZ+69XF3WsXfZ6JvS1zM0fX/ixpGt23hzVNE1O+0uS5iG/UdMlaUR9gshXK8H8CP8Aezt2nif4j+I/GZ8P3el6xZ+Ereed5P7F0uaOW4gGcR7woZt+AOcE7u3GL/hj4ceHNY/Zs0vxjoWkP4y1AC7/AOEkhh1aWG/0sqSITbwBgrqAA7BgxYHC47dj4N+DPgLXfGnw0S60vbpOt+EW1XVY/wC3ZEuDeeWzAxRmXfsyo6KQNxyeOPLxc8oi6kZ8qnHmi3ZaSSbbtzaSsrrTzQljsXJqSb5G+blu7Wvte23zPN/GGveL/E1rZeF7b4V+KPD/AIR09y8Njp2mv5rvjb5jsy4L7SQDjC54UnmsTxBF8QPHdvo3gqw8EX/hjwvo6MbWzuIZdkfUvPPKUBdzk9BnkgAk82vA3gOy8XfA/wCIHiKa4votesYjeaJbRzSeWYbd0N2OT82EmQLnJ+U+9dVbfDnw437N3g74oJ4cvNRSGw1C98Qwx6nOr3Jil8i3WMB8xqS292AOFRvYHtpwy3LXFRa5oS5Ve7tOSbvrLWT1V3d3ur734qlfEYq/Nez1fpf02/4B51LBrnhSM2fgbwz4hiu8bZvEU+nyx3MnqLddv7hPcfO3cgfLUMu/WHjv/EmnXnhXxBFIrxeIBaSQ2s8gOVNwoX92+cfvUHX7ynlq7zwjB8MNR/Z08T+PNU8FX0t14fu9NtXjXWblDc+e2J2A34Xb0QewLZyar+MPDyaEPhVJ8Oze6XfeKNAS+1GV7iW5jLPIUYvG5ZfKCjcQQRyfQV6yxdN1HTWlRNpyejuo8zTeultbWaXRHKqbaXVO1kvPRW/zvfzOK8P6L4tt/ibcXuv6ffSP/Z18z3uwyQupsZQrLKuUKEYwQcYxirvwyKj4D/Fbcf8Al20vH/gUa7TxH4V8VaVpGn2fjzVLC/0fU7KKZ72wiEE+nGVmUSDylUPEuFLhxyGOADzXEaBYaj4Z+FvxV0bVYGt7qBtNtZUP94XLEY9QQCQe45rGOMWKpyk5RbbpJcu2lRaq+ujeqtppvdG9fByw0oxcWvieu+3/AAPnr2K/hC5u/EfgRfCml3DQeJdFvjrOgMpw0zEL51uv+2fLjdR3KsO9btl8S99o1tY67pujGRnEml6zaz7LWR33OkckQOYS+4hHAK5x0FeQRSy29xHcW8rxSxsHSRG2spHIII6Gu4l8b+HPE4DfELwu97f4w2taTOLS7l95VKtHKf8AaKhj3JrtzPJYzm5OHNBu+lrpvfSWjTev8ybdrqTSxwOZSpRXLLlktOtmvVap9OzVr6o6Hwfr/jTwr8UNR8aXWn6X4h1G8t5LbzRrVtFEVfAJUhum1QAOMCtVtd8X3Wl6TokXgnSI9B0jTryws7FPENtvU3SFJZXlZyWbDNgYABP4Vx1rYfA2RwZ9Q8dRg9vItGx+O4ZrSudK/Z8WEGHVvHrP3za2g/8AZq8uvgcPVq+1nSfNZL+HNJJJpWSnZWUmtF1ZssTNR5Yy0vf4ovdp78t90jU0zX/iDp3h/wAJ6NrGjabqlv4XvXu7IvrlsjFWXCxMQ5+VTkj2wOgFY8c3xAn+El18NYNKhvNJ/tBdStkj1KCeWzA3blwr8p82SxAC4Y8ZNZM9n8GFYiC98bMP9qC1H/s1QrbfCIHP2vxoDgjKx2w69R1rphgaUXzwpa3Uv4c9JJuV/i0d5Pbu+hHtXJWlLpb4o7WS7dkj0vwLbeMdA1vTm0/whpmj+ITpZsYNYfU8wXMLMkfnPFHlJWXzkwdwXgZyQK2Y/EHjrQPHfh7VNO8GWGoy+F9DbS43XVhHH9nJkj8yVnVQp/dS9Djn2rznRPGPg7wtBNHoupeKrqCd0kmsdTigeGUqMDlWDIdvy7lPTGQQMUa94y8IeKoYI9b1TxXDDAzPDZafFBHDEWGCcsxZ224XcxzjjgcV4tfJ6uIxMp1aKcZJpu0+qatbmvbVpK9le6fQ9GGKoQw6jGfvp33ja2nlvotTc8PeLPGvgnWNIa08LfZbCysbi1fRrzXokivfOZ2M0iHG7O84IGCAmDgc6OgfEPxdoOneHdO0rwdpf2DRoLy0+yzeIbdku4bk7njlBIyAwUjHp715kbf4Sk5a48ZscAZK2x4HA71LFbfBs/6648bD/djtf8a9GtkeFrXlWpXb39yevxK/x7+/LXfX0OSOMnTVoSWn96Pl/d8l/VzqLH/hJbT4WeKPA2neENNjsNeu47vzD4itS1t5bAxoAX+YAg5zyQe1Sa9rXjXUZ/BbW1jpHh2bwrYDToL2XXLaWNoh1Mg3d8tkAHIbGKzrCw/Z6ODe3nj/AN8R2f8AjVbULX4BJLmzm8fuo7FbNc/jzWqw1N1HP2bbbbd4Td24qDveet4pLUxVVpL3lp2kls7727mtf/FBvJjS41mw1qWMoIdP0u0nWO4kRsxiR5sHylbDeWg+YgA4BNYXiua48M+AV8IX9w03iHVb0axrpZtzQsFIhgc/3xvd2HYuB2qIeN/DfhtWPw88LPYXxG0a1q9wLu7j94gFWOI/7QUsOxFcNJJLPO888jyyyMWd3OWYnkkk9TXo5Zk0YTTjDlgneztdtbaR0ST17tpXslZxjsylVj70uaT062S9Xq307JX6s//Z';
  function buildPrintSheet() {
    var sheet = $('printSheet');
    if (!sheet) { sheet = document.createElement('div'); sheet.id = 'printSheet'; document.body.appendChild(sheet); }
    var rec = RESULT_REC, b = RESULT.bnn, a = SETTINGS.astro;
    var age = ageFrom(rec.date);
    var meta = L('संदर्भ क्रमांक: ', 'Ref No.: ') + rec.ref + L(' · नाम: ', ' · Name: ') + esc(rec.name || '—') + ' · ' + esc(genderName(rec.gender)) + (age !== '' ? L(' · आयु ', ' · Age ') + age + L(' वर्ष', ' yrs') : '') + '<br>'
      + L('जन्म: ', 'Birth: ') + esc(rec.date) + ' ' + esc(rec.time) + ' (' + esc(offsetLineText(rec)) + ')' + L(' · स्थान: ', ' · Place: ') + esc(recPlace(rec)) + (recState(rec) ? ', ' + esc(recState(rec)) : '') + L(' · लग्न: ', ' · Lagna: ') + rashiName(b.ascendant.rashi)
;   // user 2026-10-20: page-1 par dasha/bhukti nahi
    var isSouth = (typeof RCHART !== 'undefined' && RCHART === 'south');
    var chartSvg = isSouth ? southSvgString() : northSvgString();   // राउंड 66-ग: पेटी अलग HTML में (नीचे)
    var cap = isSouth ? L('दक्षिण भारतीय चार्ट (गोचर सहित)', 'South Indian Chart (with transit)') : L('उत्तर भारतीय चार्ट (गोचर सहित)', 'North Indian Chart (with transit)');
    var slog = a.slogan || '॥ श्री गणेशाय नमः ॥';
    // पहला पन्ना: बाएँ BNN Shakti और mybapuji.com, बीच में स्लोगन, दाएँ अपना लोगो और नाम
    var brand = '<div class="pBrand pBrand3"><div class="pbL"><img class="pBrandIcon" src="' + BRAND_SMALL + '"><div><div class="pBrandName">BNN Shakti</div><div class="pBrandSite"><a href="https://mybapuji.com" target="_blank">mybapuji.com</a></div></div></div>'
      + '<div class="pbC">' + esc(slog) + '</div><div class="pbR"><div><div class="pbName">' + esc(a.name || '') + '</div><div class="pbTitle">' + esc(a.title || '') + '</div></div>' + (SETTINGS.logo ? '<img class="pbLogo" src="' + SETTINGS.logo + '">' : '') + '</div></div>';
    // बीच के पन्ने: ऊपर केवल जातक का नाम, नीचे website का नाम हल्के रंग में; गाढ़ा नाम और लोगो अंतिम पन्ने पर
    var strip = '<div class="pStrip">' + esc(rec.name || '—') + ' · ' + esc(rec.date) + '</div>';
    var pageNo = 0;
    var astr = [a.name, a.title].filter(Boolean).join(' — ');
    var astr2 = [a.addr1, a.addr2, a.city, (a.pin ? L('पिन ', 'PIN ') + a.pin : ''), (a.phone ? '📞 ' + a.phone : ''), a.email, a.website].filter(Boolean).join(' · ');
    var foot = '<div class="pFoot">' + (astr || astr2 ? '<div class="pFootAstro">' + esc(astr || '') + (astr && astr2 ? '<span class="pFootSep"> · </span>' : '') + esc(astr2) + '</div>' : '')
      + '<div class="pLast"><img src="' + BRAND_SMALL + '"><div><a class="plSite" href="https://mybapuji.com" target="_blank">mybapuji.com</a><div class="plSub">' + APP_LABEL + ' · <a href="mailto:info@mybapuji.com">info@mybapuji.com</a></div></div></div></div>';
    var page = function (inner, last) { pageNo++; return '<div class="pPage">' + (pageNo > 1 ? strip : '') + inner + '<div class="pEnd">' + (last ? foot : '') + '<div class="pNo"><span>' + (last ? L('प्रिंट: ', 'Printed: ') + todayStamp() : '') + '</span><span>' + (last ? '' : 'mybapuji.com') + '</span><span>' + L('पन्ना ', 'Page ') + pageNo + '/6</span></div></div></div>'; };
    var two = function (l, r) { return '<div class="pTwoCol"><div class="pSide">' + l + '</div><div class="pSide">' + r + '</div></div>'; };
    var m1 = RMODE;                       // 30+ → AP, 30− → BP (openResult में तय)
    var p1 = page(brand + '<div class="pMetaBox">' + meta + '</div>' + '<div class="ppChartBox pChartSingle' + (isSouth ? ' pSouth' : '') + '">' + chartSvg + parivHtml() + bdkHtml(m1) + midBandHtml(m1) + '<div class="pCap">' + cap + '</div></div>');
    var topLab = function (txt) { return '<div class="pComboTop">' + txt + '</div>'; };
    var p2 = page(two(topLab(L('भाव Combination 159', 'BHAVA Combination 159')) + printBhavaBlock(m1, '159'),
                      topLab(L('ग्रह Combination 1579', 'PLANET Combination 1579')) + printPlanetBlock(m1, '1579') + printPlanetBlock311(m1)));
    var p3 = page('<div class="pPageTitle">' + L('भाव BRSSS · भाव SPECIAL', 'Bhava BRSSS · Bhava SPECIAL') + '</div>' + two(printBhavaBlock(m1, 'brsss'), printBhavaSpecial(m1)));
    var p4 = page('<div class="pPageTitle">' + L('ग्रह PRSSS · ग्रह SPECIAL', 'Planet PRSSS · Planet SPECIAL') + '</div>' + two(printPlanetBlock(m1, 'prsss'), printPlanetSpecial(m1)));
    var p5 = page(two(printDashaBlock('dhasa'), printDashaBlock('bhukthi')));
    var p6 = page(printDashaBlock('andhiram'), true);
    sheet.innerHTML = p1 + p2 + p3 + p4 + p5 + p6;
  }
  function doPrint() {
    if (!RESULT || !RESULT_REC) { toast(L('पहले "कुंडली देखें" से कुंडली खोलें', 'First open a kundli via "View Kundli"')); return; }
    buildPrintSheet();
    document.body.classList.add('printing');
    var cleanup = function () { document.body.classList.remove('printing'); };
    window.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(function () {
      try {
        if (window.desktop && window.desktop.printPage) { window.desktop.printPage().then(cleanup); }
        else { window.print(); }
      } catch (e) { cleanup(); toast(L('प्रिंट नहीं खुल सका', 'Could not open print')); }
    }, 60);
  }
  function doPdf() {
    if (!RESULT || !RESULT_REC) { toast(L('पहले "कुंडली देखें" से कुंडली खोलें', 'First open a kundli via "View Kundli"')); return; }
    buildPrintSheet();
    document.body.classList.add('printing');
    var cleanup = function () { document.body.classList.remove('printing'); };
    if (window.desktop && window.desktop.pdfSave) {
      toast(L('⏳ PDF बन रही है…', '⏳ Creating PDF…'));
      var fname = 'BNN-Shakti-' + (RESULT_REC.name ? RESULT_REC.name.replace(/[\\/:*?"<>|]/g, '') + '-' : '') + RESULT_REC.ref + '.pdf';
      window.desktop.pdfSave(fname).then(function (res) {
        cleanup();
        if (res && res.ok) { toast(L('✅ PDF सेव हो गई: ', '✅ PDF saved: ') + res.path); }
        else if (!res || !res.canceled) { toast(L('PDF नहीं बन सकी', 'Could not create PDF')); }
      }).catch(function () { cleanup(); toast(L('PDF नहीं बन सकी', 'Could not create PDF')); });
    } else {
      toast(L('प्रिंट विंडो में “Save as PDF” चुनें', 'In the print window choose “Save as PDF”'));
      window.addEventListener('afterprint', cleanup, { once: true });
      setTimeout(function () { try { window.print(); } catch (e) { cleanup(); } }, 80);
    }
  }
  function loadImg(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('logo')); }; i.src = src; }); }
  function svgToImg(svgStr) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('svg')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    });
  }
  function roundRectC(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  // 1.0.4 / टास्क 04: दोनों तालिकाओं का लेबल-खाना — सबसे चौड़ा लेबल + 16px.
  // measure(t) = उस पाठ की चौड़ाई देने वाला फंक्शन (canvas या जाँच में नक़ली)।
  var PNG_LAB_PAD = 16;
  function pngLabelPlan(measure) {
    var widest = '', wmax = 0, n, t;
    for (n = 1; n <= 12; n++) {
      t = 'B' + pad2(n);
      var w1 = measure(t);
      if (w1 > wmax) { wmax = w1; widest = t; }
    }
    var order = (RESULT && RESULT.order) || [];
    var labs = (RESULT && RESULT.labels && RESULT.labels[RMODE]) || {};
    order.forEach(function (k) {
      var np = null;
      (RESULT.bnn.planets || []).forEach(function (pp) { if (pp.key === k) np = pp; });
      var lb = labs[k];
      var t2 = (SHORT[k] || k) + ((np && np.retro && k !== 'rahu' && k !== 'ketu') ? '#' : '') + (lb != null ? '-' + lb : '');
      var w2 = measure(t2);
      if (w2 > wmax) { wmax = w2; widest = t2; }
    });
    return { labW: Math.ceil(wmax) + PNG_LAB_PAD, widest: widest, widestW: wmax };
  }
  window.BNN_pngLabelPlan = pngLabelPlan;      // जाँच के लिए (नुक़सान नहीं)
  window.BNN_svgStr = { north: northSvgString, south: southSvgString };   // जाँच के लिए

  async function exportAllChartPng(test) {
    if (!RESULT || !RESULT_REC) { toast(L('पहले "कुंडली देखें" से कुंडली खोलें', 'First open a kundli via "View Kundli"')); return; }
    try {
      toast(L('⏳ PNG बन रहा है…', '⏳ Making PNG…'));
      var res0 = RESULT;
      var isSouthPng = (typeof RCHART !== 'undefined' && RCHART === 'south');
      // ---------- 1.0.4 / टास्क 04: PNG का नया ढाँचा ----------
      //   • चार्ट में गोचर-ग्रह नहीं (जो स्क्रीन पर हैं वही natal), और header में “गोचर” पंक्ति भी नहीं
      //   • चार्ट बड़ा (900px) और दाईं तालिकाओं के सामने लंबवत बीच में
      //   • दोनों पेटियाँ canvas में (चार्ट के ठीक ऊपर, बाएँ-दाएँ, बराबर), 3-11 तालिका PNG में नहीं
      var nImg = await svgToImg(isSouthPng ? southSvgString(null, { noTransit: true }) : northSvgString(null, { noTransit: true }));
      if (RESULT !== res0) { toast(L('PNG रुकी — बीच में दूसरी कुंडली खुल गई। फिर दबाएँ।', 'PNG stopped — another kundli was opened. Press again.')); return; }
      var W = 2000, M = 40;
      var CH = 900;                                            // चार्ट की चौड़ाई (पहले 730)
      var chH = isSouthPng ? Math.round(CH * 736 / 804) : CH;  // दक्षिणी का अनुपात वही
      var rec = RESULT_REC;
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = 2800;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fffdf6'; ctx.fillRect(0, 0, W, canvas.height);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8f1d14'; ctx.font = 'bold 30px sans-serif';
      ctx.fillText((rec.name || '—') + ' — BNN ALL CHART', M, 54);
      ctx.fillStyle = '#5c4a24'; ctx.font = '16px sans-serif';
      var exPairs = RESULT.exchanges.map(function (p) { return planetName(p[0]) + '<>' + planetName(p[1]); }).join('  ·  ');
      var exLine = (exPairs || L('परिवर्तन: कोई नहीं', 'Parivartan: None')) + ' — ' + (RMODE === 'AP' ? 'AFTER PARIVARDHANAI (AP)' : 'BEFORE PARIVARDHANAI (BP)');
      ctx.fillText(exLine, M, 84);
      // 1.0.4 / टास्क 02: जन्म-विवरण + जो offset लगा — PNG में भी
      ctx.fillStyle = '#5c4a24'; ctx.font = '15px sans-serif';
      ctx.fillText(rec.date + ' ' + rec.time + ' · ' + (recPlace(rec) || '') + (recState(rec) ? ', ' + recState(rec) : '') + ' · GMT ' + offsetLineText(rec), M, 110);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#8f1d14'; ctx.font = 'bold 20px sans-serif';
      ctx.font = 'bold 28px sans-serif'; ctx.fillText('mybapuji.com', W - M, 62);
      ctx.fillStyle = '#5c4a24'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('BNN Shakti', W - M, 90);
      ctx.drawImage(await loadImg(BRAND_SMALL), W - M - 292, 26, 78, 78);
      var A0 = SETTINGS.astro;
      { ctx.textAlign = 'center'; ctx.fillStyle = '#7a4a12'; ctx.font = 'bold 30px sans-serif'; ctx.fillText(A0.slogan || '॥ श्री गणेशाय नमः ॥', W / 2, 62, 620); }
      ctx.textAlign = 'left';

      var topY = 150;
      var BOXH = 66, BOXGAP = 18;                              // पेटी की ऊँचाई + चार्ट से अंतर
      var BD = bdkOn() ? bdkCalc(RMODE) : null, BX = BD ? 26 : 0;   // पहले खाने में गोल B की जगह
      var boxW = Math.round((CH - (BD ? 36 : 18)) / (BD ? 3 : 2));                    // दोनों बराबर, चार्ट के किनारों पर
      var x0 = M + CH + 52, cw = W - x0 - M;
      var RH = 36, F = 19, FT = 22;                            // पंक्ति 30→36, अक्षर 16→19, शीर्षक 20→22
      function entP(e, idx, pmode) {
        if (!e) return null;
        var cls = idx === 0 ? 'b' : (((e.type === 'planet' && e.key === 'saturn') || vakriMember(e, pmode)) ? 'g' : (e.percent >= 20 ? 'g' : 'o'));
        var col = cls === 'b' ? '#1565c0' : cls === 'g' ? '#2e7d32' : '#ef6c00';
        var t = e.type === 'aspect' ? (e.label || '') + '-' + Math.round(e.percent)
              : (SHORT[e.key] || e.key) + ((e.natalRetro && e.key !== 'rahu' && e.key !== 'ketu') ? '#' : '') + '-' + Math.round(e.percent);
        return { t: t, c: col };
      }
      function titleBar(txt, y) {
        ctx.fillStyle = '#8f1d14'; ctx.font = 'bold ' + FT + 'px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(txt, x0, y);
        return y + 14;
      }
      var bc = RESULT.tables.bhava[RMODE], pc = RESULT.tables.planet[RMODE];
      var astro = (RESULT.astro && RESULT.astro[RMODE]) || {};
      var d = RESULT.dasha;
      var runLines = [];
      var mi = d.running && d.running.mahaIndex;
      if (mi != null && d.mahadashas[mi] && d.mahadashas[mi].lord) runLines.push(planetName(d.mahadashas[mi].lord) + L(' दशा: ', ' DHASA: ') + fmtISO(d.mahadashas[mi].startISO) + ' → ' + fmtISO(d.mahadashas[mi].endISO));
      var bhs = (d.running && d.running.bhukthis) || [];
      var bi = d.running && d.running.bhukthiIndex;
      if (bi != null && bhs[bi] && bhs[bi].lord) runLines.push(planetName(bhs[bi].lord) + L(' भुक्ति: ', ' BHUKTHI: ') + fmtISO(bhs[bi].startISO) + ' → ' + fmtISO(bhs[bi].endISO));
      var ahs = (d.running && d.running.andhirams) || [];
      var ai = d.running && d.running.andhiramIndex;
      if (ai != null && ahs[ai] && ahs[ai].lord) runLines.push(planetName(ahs[ai].lord) + L(' अंतर: ', ' ANDHIRAM: ') + fmtISO(ahs[ai].startISO) + ' → ' + fmtISO(ahs[ai].endISO));

      // ---- (क) दोनों तालिकाओं का लेबल-खाना नापकर ----
      // 1.0.4 / टास्क 04 का bug: labW 64 पर जमा था, इसलिए “JUP#-20” जैसे लेबल पहले सदस्य से
      // टकराते थे। अब दोनों तालिकाओं का सबसे चौड़ा लेबल नापकर उसमें 16px जोड़ते हैं — दोनों
      // तालिकाओं का पहला सदस्य एक ही खड़ी रेखा से शुरू होता है।
      var n, i;
      ctx.font = 'bold ' + F + 'px sans-serif';
      var labPlan = pngLabelPlan(function (t) { return ctx.measureText(t).width; });
      var labW = labPlan.labW;                                 // = सबसे चौड़ा लेबल + 16

      // ---- (ख) स्तंभों की चौड़ाई ----
      var maxB = 0;
      for (n = 1; n <= 12; n++) { var l1 = (bc[String(n)].list159 || []).length; if (l1 > maxB) maxB = l1; }
      var bwMax = 0;
      for (n = 1; n <= 12; n++) {
        var lv0 = bc[String(n)].list159 || [];
        for (i = 0; i < lv0.length; i++) { var ev0 = entP(lv0[i], i); if (ev0) bwMax = Math.max(bwMax, ctx.measureText(ev0.t).width); }
      }
      maxB = Math.max(1, maxB);
      var cellW = Math.min((cw - labW - BX) / maxB, Math.max(84, Math.ceil(bwMax) + 18));
      var maxP = 0;
      RESULT.order.forEach(function (k) { var l = ((pc[k] || {}).list1579 || []).length; if (l > maxP) maxP = l; });
      var cols = Math.max(7, maxP);
      var pwMax = 0;
      RESULT.order.forEach(function (k0) {
        ((pc[k0] || {}).list1579 || []).forEach(function (e0, i0) { var ep0 = entP(e0, i0); if (ep0) pwMax = Math.max(pwMax, ctx.measureText(ep0.t).width); });
      });
      var partW = 78;
      var pW = Math.min(Math.round((cw - labW - partW - BX) / cols), Math.max(72, Math.ceil(pwMax) + 16));

      // ---- (ग) दाईं तरफ़ की कुल ऊँचाई → चार्ट को बीच में बैठाने के लिए ----
      var rightH = 34 + 12 * RH + 40 + 34 + RESULT.order.length * RH + 12 + (34 + Math.max(1, runLines.length) * 26);
      var leftH = BOXH + BOXGAP + chH + 34;
      var leftTop = topY + Math.max(0, Math.round((rightH - leftH) / 2));

      // ---- (घ) दोनों पेटियाँ (चार्ट के ऊपर, किनारों से सटी, बराबर) ----
      function pngBox(x, y, w, bg, bd, titleTxt, valTxt, noteTxt, tcol, vcol, noteCol) {
        ctx.fillStyle = bg; ctx.strokeStyle = bd; ctx.lineWidth = 2;
        roundRectC(ctx, x, y, w, BOXH, 8); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = tcol; ctx.font = 'bold 15px sans-serif';
        ctx.fillText(titleTxt, x + w / 2, y + 22);
        ctx.fillStyle = vcol; ctx.font = 'bold 18px sans-serif';
        ctx.fillText(valTxt, x + w / 2, y + 45, w - 14);
        if (noteTxt) { ctx.fillStyle = noteCol || '#8a5a3a'; ctx.font = '600 13px sans-serif'; ctx.fillText(noteTxt, x + w / 2, y + 60); }
        ctx.textAlign = 'left';
      }
      var mpd = midBandData(RMODE);
      pngBox(M, leftTop, boxW, '#fff7e6', '#d9a95f', L('परिवर्तन', 'Parivartan'), parivText(), '', '#8a5a12', '#7a3d0e');
      pngBox(M + CH - boxW, leftTop, boxW, '#fcd9c4', '#b4643a', L('राहु-केतु मध्य बिंदु', 'Rahu-Ketu Midpoint'),
        (mpd && mpd.codes) ? mpd.codes : '—', (mpd && mpd.more) ? L('एक से अधिक — प्रभाव नहीं', 'More than one — no effect') : '', '#7a4a2c', '#5b2b10');

      function pngB(x, y, full) {                              // x = गोले का बायाँ किनारा, y = बीच
        ctx.save(); ctx.beginPath(); ctx.arc(x + 9, y, 9, 0, Math.PI * 2);
        ctx.fillStyle = full ? '#A7E8E0' : '#ffffff'; ctx.fill(); ctx.strokeStyle = '#14A098'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#0B5F59'; ctx.font = 'bold 12.5px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('B', x + 9, y + 4.5); ctx.restore();
      }
      if (BD) pngBox(M + boxW + 18, leftTop, boxW, '#F0FDFA', '#14A098', L('बाधक', 'Badhaka'), bdkWho(BD) + ' · ' + bdkHouse(BD), bdkMain(BD), '#0B5F59', '#0B5F59', '#0B5F59');

      // ---- (च) चार्ट ----
      var cy = leftTop + BOXH + BOXGAP;
      ctx.drawImage(nImg, M, cy, CH, chH);
      ctx.fillStyle = '#6b5b3a'; ctx.font = '15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(isSouthPng ? 'SOUTH INDIAN STYLE' : 'NORTH INDIAN STYLE', M + CH / 2, cy + chH + 28);
      ctx.textAlign = 'left';

      // ---- (छ) भाव तालिका ----
      var yy = titleBar('BHAVA COMBINATION — NATAL — 1-5-9 — ' + RMODE, topY + 18) + 18;
      var bStart = yy, bW = labW + BX + maxB * cellW;
      for (n = 1; n <= 12; n++) {
        ctx.fillStyle = '#b3261e'; ctx.font = 'bold ' + F + 'px sans-serif';
        ctx.fillText('B' + pad2(n), x0 + 4, yy + 24);
        if (BD && BD.bhava === n) pngB(x0 + 8 + ctx.measureText('B' + pad2(n)).width, yy + 17, false);
        var list = bc[String(n)].list159 || [];
        for (i = 0; i < maxB; i++) {
          var en = entP(list[i], i);
          if (en) { ctx.fillStyle = en.c; ctx.font = 'bold ' + F + 'px sans-serif'; ctx.fillText(en.t, x0 + labW + (i ? BX : 0) + i * cellW + 8, yy + 24); if (!i && BD && BD.hit(list[0])) pngB(x0 + labW + 13 + ctx.measureText(en.t).width, yy + 17, true); }
        }
        ctx.strokeStyle = '#f0e7d2'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, yy + RH - 6); ctx.lineTo(x0 + bW, yy + RH - 6); ctx.stroke();
        yy += RH;
      }
      (function () {
        var top = bStart - 8, bot = yy - 6;
        ctx.strokeStyle = '#e6d9bd'; ctx.lineWidth = 1;
        for (var c2 = 0; c2 <= maxB; c2++) {
          var vx = Math.min(x0 + labW + (c2 ? BX : 0) + c2 * cellW, x0 + bW);
          ctx.beginPath(); ctx.moveTo(vx, top); ctx.lineTo(vx, bot); ctx.stroke();
        }
      })();

      // ---- (ज) ग्रह तालिका ----
      yy = titleBar('PLANET COMBINATION — NATAL — 1-5-7-9 — ' + RMODE, yy + 44) + 18;
      var pStart = yy;
      RESULT.order.forEach(function (k) {
        var np = null;
        RESULT.bnn.planets.forEach(function (p) { if (p.key === k) np = p; });
        ctx.fillStyle = '#b3261e'; ctx.font = 'bold ' + F + 'px sans-serif';
        var lbK = (RESULT.labels && RESULT.labels[RMODE]) ? RESULT.labels[RMODE][k] : null;
        ctx.fillText((SHORT[k] || k) + ((np && np.retro && k !== 'rahu' && k !== 'ketu') ? '#' : '') + (lbK != null ? '-' + lbK : ''), x0 + 4, yy + 24);
        var lst = (pc[k] || {}).list1579 || [];
        for (var j = 0; j < cols; j++) {
          var ep = entP(lst[j], j, RMODE);
          if (ep) { ctx.fillStyle = ep.c; ctx.font = 'bold ' + F + 'px sans-serif'; ctx.fillText(ep.t, x0 + labW + (j ? BX : 0) + j * pW + 8, yy + 24); if (!j && BD && BD.hit(lst[0], k)) pngB(x0 + labW + 13 + ctx.measureText(ep.t).width, yy + 17, true); }
        }
        var partner = astro[k];
        if (partner) {
          ctx.fillStyle = '#8e24aa'; ctx.font = 'bold ' + F + 'px sans-serif';
          ctx.fillText((SHORT[partner] || partner), x0 + labW + BX + cols * pW + 16, yy + 24);
        }
        ctx.strokeStyle = '#f0e7d2'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, yy + RH - 6); ctx.lineTo(x0 + labW + BX + cols * pW + partW, yy + RH - 6); ctx.stroke();
        yy += RH;
      });
      (function () {
        var top = pStart - 8, bot = yy - 6;
        ctx.strokeStyle = '#e6d9bd'; ctx.lineWidth = 1;
        for (var c3 = 0; c3 <= cols; c3++) {
          var vx = Math.min(x0 + labW + (c3 ? BX : 0) + c3 * pW, x0 + cw);
          ctx.beginPath(); ctx.moveTo(vx, top); ctx.lineTo(vx, bot); ctx.stroke();
        }
        var px = x0 + labW + BX + cols * pW;
        ctx.beginPath(); ctx.moveTo(px, top); ctx.lineTo(px, bot); ctx.stroke();
        var px2 = px + partW;
        ctx.beginPath(); ctx.moveTo(px2, top); ctx.lineTo(px2, bot); ctx.stroke();
      })();
      // 1.0.4 / टास्क 04: PNG में 3-11 तालिका नहीं (स्क्रीन व print/PDF में बनी रहती है)

      var boxY = yy + 12, boxH = 46 + Math.max(1, runLines.length) * 26;
      ctx.fillStyle = '#fff8e6'; ctx.strokeStyle = '#d9a95f'; ctx.lineWidth = 1.5;
      roundRectC(ctx, x0, boxY, cw, boxH, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7a2e00'; ctx.font = 'bold 19px sans-serif';
      ctx.fillText(L('चल रही दशा / RUNNING', 'चल रही दशा / RUNNING'), x0 + 14, boxY + 26);
      ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = '#5c4a24';
      runLines.forEach(function (t, i2) { ctx.fillText(t, x0 + 14, boxY + 54 + i2 * 26); });
      var yEnd = Math.max(cy + chH + 54, boxY + boxH + 20);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8f1d14'; ctx.font = 'bold 15px sans-serif';
      ctx.fillText('mybapuji.com - निशुल्क ज्योतिष सामग्री: कुंडली · कुंडली मिलान · पंचांग · BNN चार्ट', W / 2, yEnd + 8);
      ctx.fillStyle = '#6b5b3a'; ctx.font = '13px sans-serif';
      ctx.fillText(APP_LABEL + ' · info@mybapuji.com', W / 2, yEnd + 30);
      ctx.textAlign = 'left';
      var ax = M;
      if (SETTINGS.logo) { var li = await loadImg(SETTINGS.logo), lk = Math.min(150 / li.width, 60 / li.height); ctx.drawImage(li, ax, yEnd - 24, li.width * lk, li.height * lk); ax += li.width * lk + 14; }
      ctx.fillStyle = '#7a4a12'; ctx.font = 'bold 19px sans-serif'; ctx.fillText([A0.name, A0.title].filter(Boolean).join(' — '), ax, yEnd + 2, 560);
      ctx.fillStyle = '#5c4a24'; ctx.font = '15px sans-serif'; ctx.fillText([A0.city, A0.phone].filter(Boolean).join(' · '), ax, yEnd + 26, 560);
      var outH = Math.round(yEnd + 52);
      var out = document.createElement('canvas');
      out.width = W; out.height = outH;
      out.getContext('2d').drawImage(canvas, 0, 0);
      var dataUrl = out.toDataURL('image/png');
      if (test) {
        var tImg = document.createElement('img');
        tImg.src = dataUrl; tImg.style.width = '900px'; tImg.style.display = 'block'; tImg.style.margin = '10px auto';
        document.body.appendChild(tImg);
        document.querySelector('.shell').hidden = true;
        $('viewResult').hidden = true;
        $('status').textContent = L('PNG झलक — ', 'PNG preview — ') + Math.round(dataUrl.length / 1024) + ' KB';
        return;
      }
      var dl = document.createElement('a');
      dl.href = dataUrl;
      dl.download = 'BNN-All-Chart-' + (rec.name ? rec.name.replace(/[\\/:*?"<>|]/g, '') : rec.ref) + '.png';
      dl.click();
      toast(L('✅ ऑल चार्ट PNG बन गया', '✅ All Charts PNG created'));
    } catch (e) { console.error(e); toast(L('PNG नहीं बन सका — ', 'PNG failed — ') + e.message); }
  }

  // ---------- भरने की सुविधाएँ + सेटिंग्स ----------
  // ---------- सुधार-राउंड 36 (user 18-10-2026): तारीख़/समय का खाना हिस्सा-दर-हिस्सा ----------
  //  दिक़्क़त थी: हर अंक डालने पर पूरी तारीख़ फिर से जोड़ी जाती थी — बीच में सुधारते ही अंक
  //  खिसक जाते (18-11-0202 70:42:34) और cursor कूद जाता। अब हर हिस्सा (दिन/महीना/साल/घंटा/
  //  मिनट/सेकंड) अपनी जगह पर बदलता है; हिस्सा भरते ही cursor अपने-आप अगले हिस्से में चला जाता है।
  // ---------- सुधार-राउंड 12: तारीख़ dd-mm-yyyy (दिन पहले) + 📅 चयनकर्ता ----------
  function isoToDMY(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : ''; }
  function isoToDMYT(v) { var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(v || '')); return m ? m[3] + '-' + m[2] + '-' + m[1] + ' ' + m[4] + ':' + m[5] + ':' + (m[6] || '00') : ''; }
  function dtWidths(mode) { return mode === 'dt' ? [2, 2, 4, 2, 2, 2] : (mode === 'time' ? [2, 2, 2] : [2, 2, 4]); }
  function dtSeps(mode) { return mode === 'dt' ? ['-', '-', ' ', ':', ':'] : (mode === 'time' ? [':', ':'] : ['-', '-']); }
  // ---------- राउंड 65 / टास्क 09-घ (4-11-2026): तारीख़-समय के खानों में टाइप करने का ढंग ----------
  //  नियम (जन्म-तारीख़, जन्म-समय, गोचर dt, स्पेशल-ट्रांज़िट Start/End — सब में एक जैसा):
  //   • cursor जिस हिस्से (दिन/महीना/वर्ष/घंटा/मिनट/सेकंड) में है, वहाँ पहला अंक दबाते ही
  //     वह हिस्सा ख़ाली होकर ढाँचा बन जाता है (2D), फिर अंक बाएँ से भरते हैं (25);
  //     हिस्सा पूरा होते ही cursor अपने-आप अगले हिस्से में। बाक़ी हिस्से अपने पुराने मान पर।
  //   • अंक-रोक उपसर्ग पर है, पूरे मान पर नहीं — वर्ष: पहला 1 या 2; 1 के बाद 8/9;
  //     2 के बाद 0–4; 24 के बाद 00. इसलिए 2000 को 1980 करते समय 1 दबाने पर कोई
  //     "Year must be between…" नहीं आती (पुराना ढंग पहले अंक को बदलकर 1000 बना देता था)।
  //   • दिन-महीना-वर्ष का आपसी जोड़ (31-04, 29-02 ग़ैर-लीप) तभी जाँचा जाता है जब वे हिस्से
  //     पूरे हों — और तब अंक रुकता नहीं, पुराना हिस्सा लाल होकर नीचे संदेश देता है
  //     ("अप्रैल में 30 दिन होते हैं")। पहले महीने का अंक रोक दिया जाता था → user अटकता था।
  //   • अधूरा मान (जैसे 04-11-1YYY) कभी बचता नहीं: खाने से बाहर जाते ही (blur/Enter/Find/
  //     कुंडली देखें) गोचर dt व स्पेशल-ट्रांज़िट पिछले सही मान पर लौट आते हैं, और
  //     जन्म-तारीख़/समय लाल होकर संदेश देते हैं (कुंडली नहीं बनती)।
  //  पहले टाइप करते समय पूरा मान जैसा-का-तैसा दिखता था और अंक उसी में "ओवरराइट" होते थे —
  //  इसीलिए 1M की जगह दिखती ही नहीं थी और साल 1000 बन जाता था।
  var DT_UNITS = { dt: ['day', 'month', 'year', 'hour', 'minute', 'second'], date: ['day', 'month', 'year'], time: ['hour', 'minute', 'second'] };
  function maskTyped(el, mode) {
    var W = dtWidths(mode), SP = dtSeps(mode), segs = [], lastOut = null;
    var U = DT_UNITS[mode] || [];
    var typing = -1;                 // अभी जिस हिस्से में अंक भरे जा रहे हैं (अधूरा), वरना -1
    var badSeg = -1;                 // पूरा मान ग़लत (31-04 / 29-02) → वह हिस्सा लाल
    // गोचर dt + स्पेशल-ट्रांज़िट: अधूरा छोड़ा तो पिछला सही मान लौटता है
    var restoreOnLeave = (mode === 'dt' || el.id === 'stStart' || el.id === 'stEnd');
    var lastGood = '';
    var Y_MIN = 1800, Y_MAX = 2400;  // app की असली सीमा (vDate + ephemeris sepl_18)
    var MONTH_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
    var MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var MSG = {
      dayMax: function () { return L('दिन 31 से अधिक नहीं हो सकता', 'Day cannot be more than 31'); },
      dayZero: function () { return L('दिन 00 नहीं हो सकता', 'Day cannot be 00'); },
      monthMax: function () { return L('महीना 12 से अधिक नहीं हो सकता', 'Month cannot be more than 12'); },
      monthZero: function () { return L('महीना 00 नहीं हो सकता', 'Month cannot be 00'); },
      monthFirst: function () { return L('महीना 01 से 12 के बीच होता है (जैसे 09)', 'Month is between 01 and 12 (e.g. 09)'); },
      monthDays: function (m) {
        var n = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
        return L((MONTH_HI[m - 1] || '') + ' में ' + (m === 2 ? '28 या 29' : n) + ' दिन होते हैं', (MONTH_EN[m - 1] || '') + ' has ' + (m === 2 ? '28 or 29' : n) + ' days');
      },
      yearRange: function () { return L('वर्ष ' + Y_MIN + ' से ' + Y_MAX + ' के बीच होना चाहिए', 'Year must be between ' + Y_MIN + ' and ' + Y_MAX); },
      leap: function () { return L('यह लीप-वर्ष नहीं है — 29 फ़रवरी नहीं होती', 'Not a leap year — 29 February does not exist'); },
      hourFirst: function () { return L('घंटा 00 से 23 के बीच होता है', 'Hour is between 00 and 23'); },
      hourMax: function () { return L('घंटा 23 से अधिक नहीं हो सकता', 'Hour cannot be more than 23'); },
      minMax: function () { return L('मिनट 59 से अधिक नहीं हो सकता', 'Minute cannot be more than 59'); },
      secMax: function () { return L('सेकंड 59 से अधिक नहीं हो सकता', 'Second cannot be more than 59'); },
      paste: function () { return L('चिपकाया गया मान ठीक नहीं — अंक जाँचें', 'The pasted value is not valid — please check it'); },
      datePartial: function () { return L('तारीख़ अधूरी है — दिन-महीना-वर्ष पूरे भरें (जैसे 18-06-1995)', 'The date is incomplete — fill DD-MM-YYYY (e.g. 18-06-1995)'); },
      timePartial: function () { return L('समय अधूरा है — घंटा:मिनट पूरे भरें (जैसे 14:47)', 'The time is incomplete — fill HH:MM (e.g. 14:47)'); },
      restored: function () { return L('अधूरा मान छोड़ा गया — पिछली सही तारीख़ लौटा दी', 'Incomplete value left — the last valid date was restored'); },
      restoredTime: function () { return L('अधूरा मान छोड़ा गया — पिछला सही समय लौटा दिया', 'Incomplete value left — the last valid time was restored'); }
    };
    function dimOf(m, y) {
      if (!(m >= 1 && m <= 12)) return 31;
      if (m === 2) return (y >= Y_MIN) ? (leap(y) ? 29 : 28) : 29;   // साल न हो तो 29 तक की छूट
      return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    }
    function leap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
    function load() {
      var d = String(el.value || '').replace(/\D/g, ''), k = 0;
      segs = [];
      for (var i = 0; i < W.length; i++) { segs.push(d.slice(k, k + W[i])); k += W[i]; }
    }
    function segLen(i) { return (segs[i] || '').length; }
    function anyDigits() { for (var i = 0; i < W.length; i++) if (segLen(i)) return true; return false; }
    function hasPartial() { for (var i = 0; i < W.length; i++) if (segLen(i) !== W[i]) return true; return false; }
    function segStart(i) { var p = 0; for (var k = 0; k < i; k++) p += segLen(k) + 1; return p; }
    function posAfter(i) { return segStart(i) + segLen(i); }
    function render() {
      var last = -1, i, out = '';
      for (i = 0; i < W.length; i++) if (segs[i]) last = i;
      if (last < 0) return '';
      for (i = 0; i <= last; i++) { if (i) out += SP[i - 1]; out += segs[i]; }
      // आख़िरी हिस्सा भरा हो और आगे का ख़ाली → उसकी जगह दिखाने के लिए सेपरेटर
      if (segs[last].length >= W[last] && last < W.length - 1) out += SP[last];
      return out;
    }
    // खाने में अभी क्या दिख रहा है: टाइप करते समय सिर्फ़ अंक (बाक़ी ढाँचा ऊपर की परत में),
    // वरना पूरा मान — इसी से "0M" जैसी जगह ठीक जगह दिखती है।
    function displayValue() {
      if (typing < 0) return render();
      var out = '';
      for (var i = 0; i <= typing; i++) { if (i) out += SP[i - 1]; out += (segs[i] || ''); }
      return out;
    }
    function segAt(caret) {
      var p = 0;
      for (var i = 0; i < W.length; i++) {
        var L2 = segLen(i);
        if (caret <= p + L2) return i;
        p += L2 + 1;
      }
      return W.length - 1;
    }
    function pickSeg() {
      var a = el.selectionStart, b = el.selectionEnd;
      if (a != null && b != null && b > a) {
        for (var s = 0; s < W.length; s++) {
          var st = segStart(s), en = st + segLen(s);
          if (segLen(s) && a <= st && b >= en) return s;
        }
      }
      if (typing >= 0) return typing;
      return segAt(a == null ? String(el.value || '').length : a);
    }
    function sync() {
      if (String(el.value || '') !== lastOut) {
        load(); typing = -1; badSeg = -1;
        // बाहर से (📅 / अभी / कुंडली खुलने पर) भरा पूरा मान ही "आख़िरी सही" बने (टास्क 09-घ)
        if (restoreOnLeave && validValue()) lastGood = render();
      }
    }
    // ---------- अंक-रोक: सिर्फ़ उपसर्ग पर ----------
    function ruleViolation(unit, next) {
      if (unit === 'day') {
        if (next.length === 1) return null;               // पहला अंक 0–9 (5 → 5D)
        if (next.length === 2) {
          if (+next === 0) return MSG.dayZero();
          if (+next > 31) return MSG.dayMax();
        }
      }
      if (unit === 'month') {
        if (next.length === 1 && !(next === '0' || next === '1')) return MSG.monthFirst();
        if (next.length === 2) {
          if (+next === 0) return MSG.monthZero();
          if (+next > 12) return MSG.monthMax();
        }
      }
      if (unit === 'year') {
        var first = next.charAt(0);
        if (next.length === 1 && first !== '1' && first !== '2') return MSG.yearRange();
        if (next.length === 2) {
          if (first === '1' && next.charAt(1) !== '8' && next.charAt(1) !== '9') return MSG.yearRange();
          if (first === '2' && !(next.charAt(1) >= '0' && next.charAt(1) <= '4')) return MSG.yearRange();
        }
        if (next.length === 3 && next.slice(0, 2) === '24' && next.charAt(2) !== '0') return MSG.yearRange();
        if (next.length === 4 && (+next < Y_MIN || +next > Y_MAX)) return MSG.yearRange();
      }
      if (unit === 'hour') {
        if (next.length === 1 && !(next === '0' || next === '1' || next === '2')) return MSG.hourFirst();
        if (next.length === 2 && +next > 23) return MSG.hourMax();
      }
      if (unit === 'minute') {
        if (next.length === 1 && +next > 5) return MSG.minMax();
        if (next.length === 2 && +next > 59) return MSG.minMax();
      }
      if (unit === 'second') {
        if (next.length === 1 && +next > 5) return MSG.secMax();
        if (next.length === 2 && +next > 59) return MSG.secMax();
      }
      return null;
    }
    // ---------- पूरे हिस्सों पर आपसी जाँच (31-04 / 29-02) — अंक रोकता नहीं ----------
    function crossProblem() {
      if (U.indexOf('day') < 0) return null;
      if (segLen(0) !== W[0] || segLen(1) !== W[1]) return null;
      var d = +segs[0], m = +segs[1];
      if (!(m >= 1 && m <= 12)) { badSeg = 1; return null; }
      if (!(d >= 1 && d <= 31)) { badSeg = 0; return null; }
      var yDone = (segLen(2) === W[2]);
      if (m === 2 && !yDone) {
        if (d > 29) { badSeg = 0; return MSG.monthDays(2); }
        return null;
      }
      var y = yDone ? +segs[2] : 2000;
      if (d > dimOf(m, y)) {
        badSeg = 0;
        return (m === 2 && d === 29) ? MSG.leap() : MSG.monthDays(m);
      }
      return null;
    }
    function validValue() {
      if (hasPartial()) return false;
      if (crossProblem()) return false;
      var iY = U.indexOf('year'); if (iY >= 0 && (+segs[iY] < Y_MIN || +segs[iY] > Y_MAX)) return false;
      var iH = U.indexOf('hour'); if (iH >= 0 && +segs[iH] > 23) return false;
      var iMi = U.indexOf('minute'); if (iMi >= 0 && +segs[iMi] > 59) return false;
      var iS = U.indexOf('second'); if (iS >= 0 && +segs[iS] > 59) return false;
      return true;
    }
    function noteGood() { if (validValue()) lastGood = render(); }
    // ---------- संदेश: जिन खानों की अपनी सहायता-पंक्ति है वहाँ वही, बाक़ी में खाने के नीचे ----------
    //  (टास्क 09-ग में तय हुआ था कि गोचर/स्पेशल-ट्रांज़िट की तंग पंक्ति में कोई DOM तत्व न जुड़े —
    //   इसलिए वहाँ संदेश position:fixed की छोटी पट्टी में खाने के ठीक नीचे दिखता है; layout में
    //   कुछ नहीं जुड़ता। यह toast नहीं है — पट्टी खाने से बँधी रहती है।)
    var HELP_ID = el.id === 'fDate' ? 'hDate' : (el.id === 'fTime' ? 'hTime' : '');
    var msgEl = null, flashT = null, floatEl = null, floatT = null;
    function msgBox() {
      if (!HELP_ID) return null;
      if (msgEl && document.body.contains(msgEl)) return msgEl;
      msgEl = document.getElementById(HELP_ID);
      return msgEl;
    }
    function setHint(err) {
      var m = msgBox();
      if (!m) return;
      m.textContent = err || maskHelp(mode);
      m.className = 'hint' + (err ? ' err' : '');
      if (!err) {
        var hh = m.offsetHeight, cur = parseFloat(m.style.minHeight) || 0;
        if (hh > cur) m.style.minHeight = hh + 'px';
      }
    }
    function placeFloat() {
      if (!floatEl || floatEl.style.display === 'none') return;
      var r = el.getBoundingClientRect();
      floatEl.style.left = Math.round(r.left) + 'px';
      floatEl.style.top = Math.round(r.bottom + 3) + 'px';
      var w = floatEl.offsetWidth || 0;
      if (w && r.left + w > window.innerWidth - 6) floatEl.style.left = Math.max(6, window.innerWidth - 6 - w) + 'px';
    }
    function showMsg(text) {
      if (HELP_ID) { setHint(text); return; }
      if (!floatEl) {
        floatEl = document.createElement('span');
        floatEl.className = 'fmsg';
        floatEl.setAttribute('aria-hidden', 'true');
        document.body.appendChild(floatEl);
      }
      floatEl.textContent = text;
      floatEl.style.display = 'block';
      placeFloat();
      clearTimeout(floatT);
      floatT = setTimeout(function () { if (floatEl) floatEl.style.display = 'none'; }, 4600);
    }
    function hideFloat() { if (floatEl) floatEl.style.display = 'none'; }
    function clearMsg() { if (HELP_ID) setHint(''); else hideFloat(); }
    function reject(msg) {
      el.classList.add('nope');
      clearTimeout(flashT);
      flashT = setTimeout(function () { el.classList.remove('nope'); }, 520);
      showMsg(msg);
      setTimeout(function () { try { paintSkel(); } catch (e) { } }, 0);
      return null;
    }
    // ---------- ढाँचा (खाने के अपने फ़ॉन्ट में, बस आगे की ख़ाली जगह पर) ----------
    var TMPL = mode === 'dt' ? ['DD', 'MM', 'YYYY', 'HH', 'MM', 'SS']
      : mode === 'time' ? ['HH', 'MM', 'SS'] : ['DD', 'MM', 'YYYY'];
    var skelEl = document.createElement('span');
    skelEl.className = 'mskel';
    skelEl.setAttribute('aria-hidden', 'true');
    skelEl.style.display = 'none';
    document.body.appendChild(skelEl);
    var markEl = document.createElement('span');        // अधूरा (केसरिया) / ग़लत (लाल) हिस्सा
    markEl.className = 'mskseg';
    markEl.setAttribute('aria-hidden', 'true');
    markEl.style.display = 'none';
    document.body.appendChild(markEl);
    var measEl = null;
    function measWidth(txt) {
      if (!measEl) { measEl = document.createElement('span'); measEl.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;white-space:pre'; document.body.appendChild(measEl); }
      var cs = window.getComputedStyle(el);
      measEl.style.fontFamily = cs.fontFamily; measEl.style.fontSize = cs.fontSize;
      measEl.style.fontWeight = cs.fontWeight; measEl.style.fontStyle = cs.fontStyle;
      measEl.style.letterSpacing = cs.letterSpacing; measEl.style.fontVariantNumeric = cs.fontVariantNumeric;
      measEl.textContent = txt || '';
      return measEl.getBoundingClientRect().width;
    }
    function esc2(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
    // खाने के अंदर जो अभी दिख रहा है उसके बाद कौन-सा ढाँचा बाक़ी है
    function showSeconds() { return mode !== 'time' || !!segs[2] || segLen(1) >= 2; }
    function tailHTML() {
      var i, h = '';
      if (typing >= 0) {
        var rest = (TMPL[typing] || '').slice(segLen(typing));
        if (rest) h += '<i>' + esc2(rest) + '</i>';
        for (i = typing + 1; i < W.length; i++) {
          if (mode === 'time' && i === 2 && !showSeconds()) break;
          if (segs[i]) h += '<b>' + esc2(SP[i - 1] + segs[i]) + '</b>';
          else h += '<i>' + esc2(SP[i - 1] + (TMPL[i] || '')) + '</i>';
        }
        return h;
      }
      var last = -1;
      for (i = 0; i < W.length; i++) if (segLen(i)) last = i;
      if (last < 0) {
        for (i = 0; i < W.length; i++) {
          if (mode === 'time' && i === 2 && !showSeconds()) break;
          if (i) h += SP[i - 1]; h += TMPL[i];
        }
        return '<i>' + esc2(h) + '</i>';
      }
      var val = render(), t = TMPL[last].slice(segLen(last));
      for (i = last + 1; i < W.length; i++) {
        if (mode === 'time' && i === 2 && !showSeconds()) break;
        var sep = SP[i - 1];
        if (!(i === last + 1 && val.slice(-sep.length) === sep)) t += sep;
        t += TMPL[i];
      }
      return t ? '<i>' + esc2(t) + '</i>' : '';
    }
    function placeSkel() {
      if (!document.body.contains(el)) { skelEl.style.display = 'none'; markEl.style.display = 'none'; return; }
      sync();
      el.setAttribute('data-badseg', String(badSeg));   // जाँच/स्क्रीनशॉट के लिए हालत
      var tail = tailHTML();
      if (skelEl.__html !== tail) { skelEl.innerHTML = tail; skelEl.__html = tail; }
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) { skelEl.style.display = 'none'; markEl.style.display = 'none'; return; }
      var cs = window.getComputedStyle(el);
      var pad = (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.paddingLeft) || 0);
      if (!tail) skelEl.style.display = 'none';
      else {
        var x = r.left + pad + measWidth(el.value) - (el.scrollLeft || 0);
        skelEl.style.display = 'block';
        skelEl.style.left = x + 'px';
        skelEl.style.top = r.top + 'px';
        skelEl.style.height = r.height + 'px';
        skelEl.style.lineHeight = r.height + 'px';
        skelEl.style.fontFamily = cs.fontFamily;
        skelEl.style.fontSize = cs.fontSize;
        skelEl.style.fontWeight = cs.fontWeight;
        skelEl.style.fontStyle = cs.fontStyle;
        skelEl.style.letterSpacing = cs.letterSpacing;
        skelEl.style.fontVariantNumeric = cs.fontVariantNumeric;
        skelEl.style.color = cs.color;
        var want = x, got = skelEl.getBoundingClientRect().left;
        if (Math.abs(want - got) > 0.05) skelEl.style.left = (parseFloat(skelEl.style.left) + (want - got)) + 'px';
      }
      // अधूरा / ग़लत हिस्सा — उसके नीचे रेखा
      var mi = (badSeg >= 0) ? badSeg : -1;
      if (mi < 0 && typing < 0) {
        for (var q = 0; q < W.length; q++) if (segLen(q) && segLen(q) < W[q]) { mi = q; break; }
      }
      if (mi < 0 || typing >= 0) { markEl.style.display = 'none'; return; }
      var a = segStart(mi), b = a + segLen(mi);
      var v = String(el.value || '');
      var mx = r.left + pad + measWidth(v.slice(0, a)) - (el.scrollLeft || 0);
      var mw = measWidth(v.slice(a, b)) || measWidth('0');
      var bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
      markEl.style.display = 'block';
      markEl.style.left = Math.round(mx) + 'px';
      markEl.style.top = Math.round(r.top + bt) + 'px';
      markEl.style.width = Math.max(3, Math.round(mw)) + 'px';
      markEl.style.height = Math.round(Math.max(6, r.height - bt - bb - 4)) + 'px';   // रेखा खाने की निचली सीमा से ऊपर दिखे
      markEl.className = 'mskseg' + (badSeg === mi ? ' bad' : '');
    }
    function paintSkel() { placeSkel(); }
    function arLabel() {
      var fmt = mode === 'date' ? L('दिन-महीना-वर्ष (DD-MM-YYYY), जैसे 18-06-1995', 'Day-Month-Year (DD-MM-YYYY), e.g. 18-06-1995')
        : mode === 'time' ? L('घंटा:मिनट (HH:MM), सेकंड वैकल्पिक — जैसे 14:47 या 14:47:32', 'HH:MM with optional seconds — e.g. 14:47 or 14:47:32')
          : L('दिन-महीना-वर्ष घंटा:मिनट:सेकंड (DD-MM-YYYY HH:MM:SS)', 'DD-MM-YYYY HH:MM:SS');
      el.setAttribute('aria-label', fmt);
      el.setAttribute('title', fmt);
    }
    function initSkel() {
      arLabel();
      el.removeAttribute('data-lp');
      el.placeholder = '';
      if (HELP_ID) { el.setAttribute('aria-describedby', HELP_ID); setHint(''); }
      paintSkel();
    }
    // ---------- लिखने/मिटाने के मूल काम ----------
    var quiet = false;
    function fire() {
      quiet = true;
      try { el.dispatchEvent(new Event('input', { bubbles: true })); } finally { quiet = false; }
      el.dispatchEvent(new Event('dtedit', { bubbles: true }));
    }
    function setCaret(p) { try { el.setSelectionRange(p, p); } catch (e) { } }
    function settle() {
      if (typing < 0) return;
      var c = el.selectionStart;
      typing = -1;
      el.value = displayValue(); lastOut = el.value;
      if (c != null) { var p = Math.min(c, el.value.length); setCaret(p); }
      paintSkel();
    }
    function digit(ch) {
      sync();
      var i = pickSeg();
      var atEnd = (el.selectionStart == null) || (el.selectionStart === posAfter(i) && el.selectionEnd === posAfter(i));
      var cur = (typing === i && atEnd) ? (segs[i] || '') : '';
      var cand = cur + ch;
      if (cand.length > W[i]) return;                       // हिस्सा भरा — कुछ नहीं
      var bad = ruleViolation(U[i], cand);
      if (bad) { reject(bad); return; }                     // अंक नहीं जुड़ा
      badSeg = -1;
      el.classList.remove('err');
      segs[i] = cand;
      typing = (cand.length >= W[i]) ? -1 : i;
      el.value = displayValue(); lastOut = el.value;
      if (typing >= 0) setCaret(el.value.length);
      else if (i < W.length - 1) selectSeg(i + 1);        // अगला हिस्सा चुनकर दिखे
      else setCaret(el.value.length);
      var cm = crossProblem();
      if (cm) showMsg(cm); else clearMsg();
      noteGood();
      fire();
      paintSkel();
    }
    function backspace(forward) {
      sync();
      var i = pickSeg();
      if (forward) {
        if (!segLen(i)) return;
        segs[i] = '';
      } else {
        if (!segLen(i)) {
          if (i <= 0) return;
          i--;
        }
        segs[i] = segs[i].slice(0, -1);
      }
      typing = i; badSeg = -1;
      el.classList.remove('err');
      el.value = displayValue(); lastOut = el.value;
      setCaret(el.value.length);
      clearMsg();
      noteGood();
      fire();
      paintSkel();
    }
    // ---------- पूरा मान जाँच (paste / बाहर से भरा मान) ----------
    function validCombo(arr) {
      var iD = U.indexOf('day'), iM = U.indexOf('month'), iY = U.indexOf('year');
      var iH = U.indexOf('hour'), iMi = U.indexOf('minute'), iS = U.indexOf('second');
      if (iY >= 0 && (arr[iY] || '').length === 4) { var y = +arr[iY]; if (y < Y_MIN || y > Y_MAX) return false }
      if (iM >= 0 && (arr[iM] || '').length === 2) { if (+arr[iM] < 1 || +arr[iM] > 12) return false }
      if (iD >= 0 && (arr[iD] || '').length === 2) {
        if (+arr[iD] < 1 || +arr[iD] > 31) return false
        if (iM >= 0 && (arr[iM] || '').length === 2 && +arr[iD] > dimOf(+arr[iM], iY >= 0 ? +(arr[iY] || 0) : 0)) return false
      }
      if (iH >= 0 && (arr[iH] || '').length === 2 && +arr[iH] > 23) return false
      if (iMi >= 0 && (arr[iMi] || '').length === 2 && +arr[iMi] > 59) return false
      if (iS >= 0 && (arr[iS] || '').length === 2 && +arr[iS] > 59) return false
      return true
    }
    // ---------- हिस्सा-दर-हिस्सा ↑↓ (तारीख़-समय वाले खाने में) ----------
    function selectSeg(i) {
      var a = segStart(i), b = a + segLen(i);
      el.value = displayValue(); lastOut = el.value;
      try { el.setSelectionRange(a, b); } catch (e) { }
    }
    function segAtCaret() {
      var c = (el.selectionStart == null) ? String(el.value || '').length : el.selectionStart;
      return segAt(c);
    }
    function daysIn2(y, m) { return [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }
    function bump(i, dir) {
      sync();
      if (typing >= 0) return false;                       // अधूरा हिस्सा — पहले पूरा हो
      for (var k = 0; k < W.length; k++) if (segLen(k) < W[k]) return false;
      var o = { d: +segs[0], m: +segs[1], y: +segs[2], h: 0, mi: 0, s: 0 };
      if (mode === 'dt') { o.h = +segs[3]; o.mi = +segs[4]; o.s = +segs[5]; }
      else if (mode === 'time') { o.h = +segs[0]; o.mi = +segs[1]; o.s = +segs[2]; o.d = 1; o.m = 1; o.y = 2000; }
      var unit = U[i];
      var t = Date.UTC(o.y, o.m - 1, o.d, o.h, o.mi, o.s);
      if (unit === 'second') t += dir * 1000;
      else if (unit === 'minute') t += dir * 60000;
      else if (unit === 'hour') t += dir * 3600000;
      else if (unit === 'day') t += dir * 86400000;
      else if (unit === 'month' || unit === 'year') {
        var total = o.y * 12 + (o.m - 1) + (unit === 'month' ? dir : dir * 12);
        var ny = Math.floor(total / 12), nm = total - ny * 12 + 1;
        var nd = Math.min(o.d, daysIn2(ny, nm));
        t = Date.UTC(ny, nm - 1, nd, o.h, o.mi, o.s);
      }
      var D = new Date(t);
      var parts = {
        d: pad2(D.getUTCDate()), m: pad2(D.getUTCMonth() + 1), y: String(D.getUTCFullYear()),
        h: pad2(D.getUTCHours()), mi: pad2(D.getUTCMinutes()), s: pad2(D.getUTCSeconds())
      };
      if (mode === 'dt') segs = [parts.d, parts.m, parts.y, parts.h, parts.mi, parts.s];
      else if (mode === 'date') segs = [parts.d, parts.m, parts.y];
      else segs = [parts.h, parts.mi, parts.s];
      badSeg = -1; typing = -1;
      el.value = displayValue(); lastOut = el.value;
      selectSeg(i);
      clearMsg(); noteGood(); fire(); paintSkel();
      return true;
    }
    // ---------- अधूरा मान बचे नहीं (blur / Enter / Find / कुंडली देखें) ----------
    function restore(v) {
      el.value = v; lastOut = null; load(); typing = -1; badSeg = -1; lastOut = String(el.value || '');
      el.classList.remove('err');
      clearMsg(); paintSkel(); fire();
    }
    function commit(opts) {
      opts = opts || {};
      sync();
      settle();
      // घंटा और मिनट पूरे हों तो सेकंड वैकल्पिक है: ख़ाली सेकंड = 00, अधूरा मान नहीं
      if (mode === 'time' && String(segs[0] || '').length === 2 && String(segs[1] || '').length === 2 && !segs[2]) {
        segs[2] = '00'; el.value = displayValue(); lastOut = el.value; paintSkel();
      }
      if (!hasPartial()) {
        var cm = crossProblem();
        if (!cm) { lastGood = render(); el.classList.remove('err'); clearMsg(); return true; }
        showMsg(cm);
        return false;
      }
      if (!anyDigits()) {                                   // बिलकुल ख़ाली
        if (restoreOnLeave && lastGood) { restore(lastGood); showMsg(mode === 'time' ? MSG.restoredTime() : MSG.restored()); return false; }
        if (opts.requireFull) { el.classList.add('err'); showMsg(el.id === 'fTime' ? MSG.timePartial() : MSG.datePartial()); return false; }
        el.classList.remove('err'); clearMsg();
        return false;
      }
      if (restoreOnLeave && lastGood) {                      // गोचर dt / स्पेशल-ट्रांज़िट
        restore(lastGood);
        showMsg(mode === 'time' ? MSG.restoredTime() : MSG.restored());
        return false;
      }
      el.classList.add('err');                               // जन्म-तारीख़ / जन्म-समय
      showMsg(el.id === 'fTime' ? MSG.timePartial() : MSG.datePartial());
      return false;
    }
    el.__mask = {
      commit: commit,
      settle: function () { settle(); },
      refresh: function () { try { sync(); paintSkel(); } catch (e) {} },   // kl-02: बाहर से value भरने के बाद ढाँचा ताज़ा
      incomplete: function () { return hasPartial() && anyDigits(); },
      valid: function () { return validValue(); }
    };
    // kl-02: code से मान भरने पर पुराना ढाँचा (DD-MM-YYYY / HH:MM) भरे अंकों पर न रह जाए
    // (Vas22 जी का 1.0.6 bug — सूची से कुंडली खोलते ही धुंधला ढाँचा चढ़ा दिखता था)
    el.__dtRefresh = el.__mask.refresh;
    document.addEventListener('bnn:lang', function () { arLabel(); paintSkel(); if (HELP_ID) setHint(''); else hideFloat(); });
    document.addEventListener('bnn:skel', function () { paintSkel(); placeFloat(); });
    ['input', 'focus', 'blur', 'keyup', 'click', 'dtedit', 'dtsetgood'].forEach(function (ev) { el.addEventListener(ev, paintSkel); });
    window.addEventListener('resize', function () { placeSkel(); placeFloat(); });
    window.addEventListener('scroll', function () { placeSkel(); placeFloat(); }, true);
    initSkel();

    el.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= '0' && e.key <= '9' && e.key.length === 1) { e.preventDefault(); digit(e.key); return; }
      if (e.key === 'Backspace') { e.preventDefault(); backspace(false); return; }
      if (e.key === 'Delete') { e.preventDefault(); backspace(true); return; }
      if (e.key === 'Enter') { e.preventDefault(); commit({}); return; }
      if (U.length && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        sync();
        e.preventDefault(); bump(segAtCaret(), e.key === 'ArrowUp' ? 1 : -1); return;
      }
      if (U.length && (e.key === 'Tab' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        // हिस्सा बदलने से पहले अधूरा हिस्सा जहाँ का तहाँ (display पूरा) — cursor का हिसाब ठीक रहे
        if (e.key === 'Tab') { settle(); return; }
        if (typing >= 0) { var c0 = el.selectionStart; settle(); if (c0 != null) setCaret(Math.min(c0, el.value.length)); }
        sync();
        var i = segAtCaret(), sel0 = el.selectionStart, sel1 = el.selectionEnd;
        var a = segStart(i), b = a + segLen(i);
        var atEnd = sel0 >= b || (sel0 <= a && sel1 >= b);
        var atStart = sel0 <= a;
        if (e.key === 'ArrowRight' && atEnd && i < W.length - 1) { e.preventDefault(); selectSeg(i + 1); return; }
        if (e.key === 'ArrowLeft' && atStart && i > 0) { e.preventDefault(); selectSeg(i - 1); return; }
        return;
      }
    });
    el.addEventListener('blur', function () { commit({}); });
    el.addEventListener('focus', function () { if (restoreOnLeave && !anyDigits() && lastGood) restore(lastGood); });
    if (U.length) {
      el.addEventListener('mouseup', function () {
        setTimeout(function () {
          if (el.selectionStart !== el.selectionEnd) return;   // drag से चुना हो तो न छेड़ें
          sync();
          // अधूरे हिस्से के बाद की ख़ाली जगह पर click → पहले पूरा मान दिखाओ (फिर दोबारा click काम करे)
          if (typing >= 0 && el.selectionStart >= String(el.value || '').length) {
            var t0 = typing; settle(); selectSeg(t0);
            return;
          }
          var i = segAtCaret();
          if (!segLen(i)) return;
          selectSeg(i);
        }, 0);
      });
      el.addEventListener('wheel', function (e) {
        var dir = e.deltaY < 0 ? 1 : -1;
        sync();
        if (!bump(segAtCaret(), dir)) return;
        e.preventDefault(); e.stopPropagation();
      }, { passive: false });
    }
    el.addEventListener('beforeinput', function (e) {
      if (e.inputType === 'insertText' && e.data && /^[0-9]$/.test(e.data)) { e.preventDefault(); digit(e.data); }
    });
    el.addEventListener('paste', function (e) {
      var t = (e.clipboardData || window.clipboardData).getData('text') || '';
      if (!t) return;
      e.preventDefault();
      var d = t.replace(/\D/g, '');
      if (!d) return;
      load();
      var k = 0, cand = [];
      for (var i = 0; i < W.length; i++) { cand[i] = d.slice(k, k + W[i]); k += W[i]; }
      if (!validCombo(cand)) { reject(MSG.paste()); return; }
      segs = cand; typing = -1; badSeg = -1;
      el.value = displayValue(); lastOut = el.value;
      setCaret(el.value.length);
      var cm = crossProblem(); if (cm) showMsg(cm); else clearMsg();
      noteGood(); fire(); paintSkel();
    });
    el.addEventListener('input', function (e) {
      if (quiet) return;
      if (e.inputType && e.inputType.indexOf('delete') === 0) {
        // cut / खींचकर मिटाना — पिछला रूप वापस
        if (restoreOnLeave && lastGood) { var cp = el.selectionStart; restore(lastGood); if (cp != null) setCaret(Math.min(cp, el.value.length)); }
        else { load(); typing = -1; badSeg = -1; el.value = displayValue(); lastOut = el.value; paintSkel(); }
        return;
      }
      if (e.inputType && e.inputType.indexOf('insert') !== 0) return;
      load(); typing = -1;
      el.value = displayValue(); lastOut = el.value;
      el.dispatchEvent(new Event('dtedit', { bubbles: true }));
    });
  }
  function maskDateField(el) { maskTyped(el, 'date'); }
  function maskTimeField(el) { maskTyped(el, 'time'); }
  function maskDateTimeField(el) { maskTyped(el, 'dt'); }
  function bindDtPicker(visId, pickId) {
    var vis = $(visId), pick = $(pickId);
    if (!vis || !pick) return;
    var btn = document.querySelector('.dtcal[data-for="' + visId + '"]');
    if (btn) btn.addEventListener('click', function () {
      if (pick.showPicker) { try { pick.showPicker(); return; } catch (e) { } }
      pick.click();
    });
    pick.addEventListener('change', function () {
      if (!pick.value) return;
      vis.value = (pick.value.indexOf('T') >= 0) ? isoToDMYT(pick.value) : isoToDMY(pick.value);
      vis.dispatchEvent(new Event('dtsetgood', { bubbles: true }));   // mask: ढाँचा + आख़िरी सही मान (09-घ)
      vis.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  // सुधार-राउंड 12: 1-5-7-9 / 1-5-9 chips सिर्फ़ शनि-गुरु समूह पर दिखें
  function syncStModeRow() {
    var el = $('rStMode'); if (!el) return;
    var show = RST.group === 'sg';
    el.hidden = !show;
    if (!show) RST.mode = (RST.group === 'nodes') ? '159' : '1579';
    setTabsAttr('rStMode', 'm', RST.mode);
  }
  function updateHour12() {
    var el = $('hTime12'); if (!el) return;
    var m = /^(\d{1,2})/.exec($('fTime').value || '');
    var h = m ? +m[1] : NaN;
    if (!(h >= 0 && h <= 23)) { el.textContent = ''; return; }
    var h12 = h % 12 === 0 ? 12 : h % 12;
    var mm = /^\d{1,2}:(\d{2})/.exec($('fTime').value || '');
    el.textContent = '(' + h12 + (mm ? ':' + mm[1] : '') + ' ' + (h < 12 ? 'am' : 'pm') + ')';
  }
  function updateFormOk() {
    var el = $('formOk'); if (!el) return;
    // चरण 3: लिंग भी ज़रूरी है — चुना हुआ न हो तो "✅ जन्म विवरण ठीक है" न दिखे
    var gOk = !!document.querySelector('input[name="gender"]:checked');
    var ok = gOk && !!vDate($('fDate').value) && !!vTime($('fTime').value) && vNum($('fLat').value) !== null && vNum($('fLon').value) !== null && vGmt($('fGmt').value) !== null && !!$('fPlace').value.trim();
    el.hidden = !ok;
  }

  var SETTINGS_KEY = 'bnn_settings_v1';
  var SETTINGS = {
    astro: { slogan: '', name: '', title: '', addr1: '', addr2: '', city: '', pin: '', phone: '', email: '', website: '' },
    defaultPlace: { state: '', place: '', lat: '', lon: '', gmt: '', dst: '' },
    ayanamsa: 'KP_NEW',
    logo: '',
    chartDefault: 'north',
    autoBackupDays: 7,
    showBadhak: true,
    drishtiGlow: true,
    lastAutoBackupMs: 0,
    nextRef: null
  };
  function loadAppSettings() {
    try {
      var t = localStorage.getItem(SETTINGS_KEY);
      if (t) {
        var o = JSON.parse(t);
        if (o) {
          if (o.astro) SETTINGS.astro = o.astro;
          if (o.defaultPlace) SETTINGS.defaultPlace = o.defaultPlace;
          if (o.ayanamsa) SETTINGS.ayanamsa = o.ayanamsa;
          if (o.logo) SETTINGS.logo = o.logo;
          if (o.chartDefault) SETTINGS.chartDefault = o.chartDefault;
          if (typeof o.autoBackupDays === 'number') SETTINGS.autoBackupDays = o.autoBackupDays;
          if (o.showBadhak === false) SETTINGS.showBadhak = false;
          if (o.drishtiGlow === false) SETTINGS.drishtiGlow = false;
          if (o.lastAutoBackupMs) SETTINGS.lastAutoBackupMs = o.lastAutoBackupMs;
          if (o.nextRef) SETTINGS.nextRef = o.nextRef;
        }
      }
    } catch (e) {}
  }
  // बैकअप में "दिखावट" के दोनों चुनाव भी; पूरी सूची बदलने पर लौटते हैं (जोड़ने पर नहीं)
  function backupJson() {
    var o = {}; Object.keys(state).forEach(function (k) { o[k] = state[k]; });
    o.look = { showBadhak: SETTINGS.showBadhak !== false, drishtiGlow: SETTINGS.drishtiGlow !== false };
    return JSON.stringify(o, null, 2);
  }
  function restoreLook(look) {
    if (!look || typeof look !== 'object') return;
    SETTINGS.showBadhak = look.showBadhak !== false; SETTINGS.drishtiGlow = look.drishtiGlow !== false;
    saveAppSettings(); paintLook();
  }
  function paintLook() {
    [['stBdk', SETTINGS.showBadhak], ['stGlow', SETTINGS.drishtiGlow]].forEach(function (p) {
      var on = p[1] !== false;
      [].forEach.call($(p[0]).querySelectorAll('.tab'), function (t) { t.classList.toggle('on', (t.dataset.v === '1') === on); });
    });
    document.body.classList.toggle('noglow', SETTINGS.drishtiGlow === false);
  }
  function saveAppSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS)); } catch (e) { toast(L('सेटिंग्स सहेजी नहीं जा सकीं', 'Could not save settings')); } }
  function applyDefaultPlace() {
    var d = SETTINGS.defaultPlace;
    if (!d || !d.place) return;
    $('fPlace').value = d.place;
    if (d.lat !== '' && d.lat != null) $('fLat').value = d.lat;
    if (d.lon !== '' && d.lon != null) $('fLon').value = d.lon;
    if (d.gmt !== '' && d.gmt != null) { $('fGmt').value = d.gmt; GMT_AUTO_TEXT = String(d.gmt); }
    if (d.tz) setTz(d.tz, true);
    if (d.state) rebuildStates(enOfHiP(STATES, d.state));
    applyTzOffset();
  }
  function renderStLogo() { var img = $('stLogoImg'); if (SETTINGS.logo) { img.src = SETTINGS.logo; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); } }
  function updatePrintPreview() {
    var a = SETTINGS.astro;
    var lines = [];
    if (a.slogan) lines.push(a.slogan);
    var l2 = [a.name, a.title].filter(Boolean).join(' — ');
    if (l2) lines.push(l2);
    var l3 = [a.addr1, a.addr2, a.city, (a.pin ? L('पिन ', 'PIN ') + a.pin : ''), (a.phone ? '📞 ' + a.phone : ''), a.email, a.website].filter(Boolean).join(' · ');
    if (l3) lines.push(l3);
    $('stPreview').innerHTML = lines.length
      ? lines.map(function (x, i) { return '<div class="pl' + (i + 1) + '">' + esc(x) + '</div>'; }).join('')
      : '<div class="pl3">' + L('विवरण भरने पर यहाँ झलक दिखेगी — यही प्रिंट/PDF में छपेगा', 'Preview appears here once details are filled — this prints on the Print/PDF') + '</div>';
  }
  function openSettings() {
    var a = SETTINGS.astro, d = SETTINGS.defaultPlace;
    $('stSlogan').value = a.slogan || ''; $('stName').value = a.name || ''; $('stTitle').value = a.title || '';
    $('stAddr1').value = a.addr1 || ''; $('stAddr2').value = a.addr2 || ''; $('stCity').value = a.city || '';
    $('stPin').value = a.pin || ''; $('stPhone').value = a.phone || ''; $('stEmail').value = a.email || ''; $('stWeb').value = a.website || '';
    $('stPlace').value = d.place || ''; $('stState').value = d.state || '';
    $('stLat').value = d.lat || ''; $('stLon').value = d.lon || ''; $('stGmt').value = d.gmt || '';
    if ($('stTz')) $('stTz').value = d.tz || '';
    $('stAyan').value = SETTINGS.ayanamsa || 'KP_NEW';
    $('stNext').value = state.nextRef;
    renderStLogo();
    updatePrintPreview();
    $('settingsModal').hidden = false;
  }
  function closeSettings() { $('settingsModal').hidden = true; }
  function saveSettingsClient() {
    var a = SETTINGS.astro;
    a.slogan = $('stSlogan').value.trim(); a.name = $('stName').value.trim(); a.title = $('stTitle').value.trim();
    a.addr1 = $('stAddr1').value.trim(); a.addr2 = $('stAddr2').value.trim(); a.city = $('stCity').value.trim();
    a.pin = $('stPin').value.trim(); a.phone = $('stPhone').value.trim(); a.email = $('stEmail').value.trim(); a.website = $('stWeb').value.trim();
    var d = SETTINGS.defaultPlace;
    d.place = $('stPlace').value.trim(); d.state = $('stState').value.trim();
    d.lat = $('stLat').value.trim(); d.lon = $('stLon').value.trim(); d.gmt = $('stGmt').value.trim();
    d.dst = '0'; d.tz = $('stTz') ? $('stTz').value.trim() : '';   // 1.0.4: DST की जगह टाइम-ज़ोन
    SETTINGS.ayanamsa = $('stAyan').value;
    var n = parseInt($('stNext').value, 10);
    if (isFinite(n) && n >= 1) { SETTINGS.nextRef = n; state.nextRef = n; saveState(); if (!currentId) $('fRef').value = state.nextRef; }
    saveAppSettings();
    updatePrintPreview();
    toast(L('✅ सेटिंग्स सहेज दीं', '✅ Settings saved'));
  }

  // ---------- कुंडली खोलें / डेटा-बैकअप (चरण 7) ----------
  function renderOpenList() {
    var q = ($('openQ').value || '').trim().toLowerCase();
    var rows = state.records.slice().sort(function (a, b) { return (a.ref || 0) - (b.ref || 0); });
    if (q) rows = rows.filter(function (r) {
      var v = [r.ref == null ? '' : String(r.ref), r.name || '', r.group || '', r.family || '', r.mobile || ''].join(' ').toLowerCase();
      return v.indexOf(q) > -1;
    });
    var fams = families(), fb = $('openFam'), fr = famRowsHtml(q, fams);
    var fh = '<div class="famHead">' + L('👪 परिवार', '👪 Families') + ' <span class="newTag">' + L('नया', 'New') + '</span></div>';
    fb.innerHTML = fams.length ? (fr ? fh + fr : '') : fh + '<div class="famGuide">' +
      L('1. कुंडली भरिए या खोलिए।<br>2. “परिवार का नाम” में ＋ नया परिवार दबाकर नाम लिखिए, जैसे “श्यामलाल का परिवार”, और सहेजिए।<br>3. बाकी सदस्यों में भी वही नाम चुनिए।',
        '1. Fill in or open a kundli.<br>2. At “Family name” press ＋ New family, type a name such as “Shyamlal family”, and save.<br>3. Choose the same name for the other members.') + '</div>';
    fb.querySelectorAll('[data-fam]').forEach(function (b) {
      b.addEventListener('click', function () { var f = fams[+b.getAttribute('data-fam')]; closeOpenModal(); openFamily(f.recs, f.recs[0].id); });
    });
    var el = $('openList');
    if (!rows.length) { el.innerHTML = '<div class="empty2">' + L('कोई कुंडली नहीं मिली।', 'No kundli found.') + '</div>'; return; }
    // पारंपरिक शैली का records-तालिका (user request 2026-10-16): Ref No | Group | Name | City | DOB | Mobile
    var html = '<table class="openTbl"><tr><th>' + L('क्रमांक','Ref No') + '</th><th>' + L('ग्रुप','Group') + '</th><th>' + L('नाम','Name') + '</th><th>' + L('परिवार','Family') + '</th><th>' + L('शहर','City') + '</th><th>' + L('जन्म तिथि-समय','Date of Birth') + '</th><th>' + L('मोबाइल','Mobile No.') + '</th><th></th></tr>';
    rows.forEach(function (r) {
      html += '<tr data-id="' + r.id + '"><td class="c1">' + (r.ref == null ? '' : r.ref) + '</td><td>' + esc(r.group || '—') + '</td><td>' + esc(r.name || '—') + '</td><td>' + esc(r.family || '—') + (r.family && fams.some(function (f) { return f.recs.length > 1 && famKey(f.name) === famKey(r.family); }) ? ' <button type="button" class="miniBtn" data-all="' + r.id + '">' + L('पूरा परिवार खोलें', 'Open whole family') + '</button>' : '') + '</td><td>' + esc(r.place || r.placeEN || '—') + '</td><td>' + esc(r.date || '') + '</td><td>' + esc(r.mobile || '—') + '</td><td class="cA"><button class="miniBtn opn">' + L('खोलें','Open') + '</button><button class="miniBtn del" data-del="' + r.id + '">🗑</button></td></tr>';
    });
    html += '</table>';
    el.innerHTML = html;
    el.querySelectorAll('tr[data-id]').forEach(function (tr) {
      tr.addEventListener('click', function (ev) { if (ev.target.closest('[data-del]')) return;
        var al = ev.target.closest('[data-all]');
        if (al) {
          var id0 = +al.getAttribute('data-all'), fam = null;
          fams.forEach(function (f) { if (f.recs.some(function (x) { return x.id === id0; })) fam = f; });
          closeOpenModal(); if (fam) openFamily(fam.recs, id0); return;
        }
        closeOpenModal(); loadRecord(+tr.getAttribute('data-id')); });
    });
    el.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var id = +b.getAttribute('data-del');
        uiConfirm(L('क्या वास्तव में आप इस कुंडली को delete करना चाहते हैं?', 'Do you really want to delete this kundli?')).then(function (ok) {
          if (!ok) return;
          state.records = state.records.filter(function (x) { return x.id !== id; }); saveState();
          renderOpenList(); tabForget(id);
        });
      });
    });
  }
  function openOpenModal() { $('openModal').hidden = false; $('openQ').value = ''; renderOpenList(); $('openQ').focus(); }
  function closeOpenModal() { $('openModal').hidden = true; }
  function openDataModal() {
    $('dataModal').hidden = false;
    $('dataCount').textContent = L('अभी इस कंप्यूटर में: ', 'On this computer right now: ') + state.records.length + L(' कुंडलियाँ सुरक्षित', ' kundlis saved');
  }
  function closeDataModal() { $('dataModal').hidden = true; }
  function openGroupModal() { $('groupModal').hidden = false; $('groupName').value = ''; $('groupName').focus(); }
  function closeGroupModal() { $('groupModal').hidden = true; }
  function createGroup() {
    var g = ($('groupName').value || '').trim();
    if (!g) { toast(L('पहले ग्रुप का नाम लिखें', 'Type a group name first')); return; }
    if (state.groups.indexOf(g) > -1) { toast(L('यह ग्रुप पहले से है', 'This group already exists')); return; }
    state.groups.push(g); saveState(); renderGroups(); $('fGroup').value = g;
    closeGroupModal();
    toast(L('नया ग्रुप जुड़ गया: ', 'New group added: ') + g);
  }

  // ---------- भाषा (हिंदी / English) — चरण 6 ----------
  function setLangFromStorage() { try { if (localStorage.getItem(LANG_KEY) === 'en') LANG = 'en'; } catch (e) {} }
  function refreshFormTitle() {
    var r = null;
    for (var i = 0; i < state.records.length; i++) if (state.records[i].id === currentId) r = state.records[i];
    $('formTitle').textContent = r
      ? L('कुंडली — संदर्भ ', 'Kundli — Ref ') + r.ref + (r.name ? ' · ' + r.name : '')
      : L('नई कुंडली — जन्म विवरण', 'New Kundli — Birth Details');
  }
  function refreshAyanOptions() {
    var sel = $('stAyan'); if (!sel || sel.options.length < 3) return;
    sel.options[0].textContent = L('KP New (BNN — डिफ़ॉल्ट)', 'KP New (BNN — default)');
    sel.options[1].textContent = L('लाहिरी 1940', 'Lahiri 1940');
  }
  function applyLang() {
    try { document.dispatchEvent(new Event('bnn:lang')); } catch (e) {}
    renderFamilies($('fFamily').value);
    var i, els;
    els = document.querySelectorAll('[data-l]');
    for (i = 0; i < els.length; i++) els[i].textContent = T(els[i].getAttribute('data-l'));
    els = document.querySelectorAll('[data-lp]');
    for (i = 0; i < els.length; i++) els[i].placeholder = T(els[i].getAttribute('data-lp'));
    els = document.querySelectorAll('[data-lt]');
    for (i = 0; i < els.length; i++) els[i].title = T(els[i].getAttribute('data-lt'));
    // राउंड 66: PLANET tabs का title (3-11 संबंध का अर्थ) — भाषा के साथ बदलता है
    var ptabs = document.querySelectorAll('#rPlanetTabs .tab');
    for (i = 0; i < ptabs.length; i++) {
      var tk = ptabs[i].dataset ? ptabs[i].dataset.t : '';
      if (tk && PLANET_TH[tk]) ptabs[i].title = T(PLANET_TH[tk]);
    }
    document.documentElement.lang = (LANG === 'en') ? 'en' : 'hi';
    if (!/mybapuji/.test(document.title)) document.title = APP_LABEL;
    renderVersionBits();
    $('btnLang').textContent = L('🌐 भाषा: हिंदी', '🌐 Language: English');
    refreshAyanOptions();
    refreshFormTitle();
    renderList({ f: filterField, q: ($('q').value || '').trim() });
    setStatus();
    updatePrintPreview();
    if (!$('placeSugg').hidden) renderSugg($('fPlace').value);
    if (RESULT) {
      renderResult();
      if (RESULT.transitWall) $('rGocharWhen').textContent = fmtWall(RESULT.transitWall);
      paintSt();
    }
    renderTabs();
    var sheet = $('printSheet'); if (sheet && sheet.parentNode) sheet.parentNode.removeChild(sheet);
  }
  function toggleLang() {
    LANG = (LANG === 'en') ? 'hi' : 'en';
    try { localStorage.setItem(LANG_KEY, LANG); } catch (e) {}
    applyLang();
    toast(L('भाषा अब हिंदी', 'Language now English'));
  }

  function init() {
    setLangFromStorage();
    fillCountries(); rebuildStates('Maharashtra'); fillTzList(); setTz('Asia/Kolkata', true);
    loadAppSettings(); loadState(); renderGroups(); renderFamilies(''); renderList();
    initLinkEntry();   // kl-03: result का “🔗 link”, सूची का “link बनाएँ”, “🔗 link से खोलें”
    $('fRef').value = state.nextRef; setStatus();
    applyDefaultPlace();
    ['fDate', 'fTime', 'fLat', 'fLon', 'fGmt', 'fPlace'].forEach(function (id) {
      $(id).addEventListener('input', updateFormOk);
      $(id).addEventListener('blur', updateFormOk);
    });
    // चरण 3: लिंग चुनते ही "✅ जन्म विवरण ठीक है" का हिसाब दोबारा
    [].forEach.call(document.getElementsByName('gender'), function (g) { g.addEventListener('change', updateFormOk); });
    updateFormOk();

    $('btnNew').addEventListener('click', newKundli);
    $('btnSave').addEventListener('click', function () { saveKundli(false); });
    $('btnDelete').addEventListener('click', deleteKundli);
    $('btnShow').addEventListener('click', function () {
      saveKundli(true).then(function (r) { if (r) openResult(r); });
    });
    $('btnAddGroup').addEventListener('click', openGroupModal);
    $('groupSave').addEventListener('click', createGroup);
    $('groupClose').addEventListener('click', closeGroupModal);
    $('groupModal').addEventListener('mousedown', function (ev) { if (ev.target === this) closeGroupModal(); });
    $('groupName').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); createGroup(); } });
    $('btnAddFamily').addEventListener('click', openFamilyModal);
    $('familySave').addEventListener('click', createFamily);
    $('familyClose').addEventListener('click', closeFamilyModal);
    $('familyModal').addEventListener('mousedown', function (ev) { if (ev.target === this) closeFamilyModal(); });
    $('familyName').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); createFamily(); } });
    $('btnFolder').addEventListener('click', openOpenModal);
    $('openQ').addEventListener('input', renderOpenList);
    $('openClose').addEventListener('click', closeOpenModal);
    $('openModal').addEventListener('mousedown', function (ev) { if (ev.target === this) closeOpenModal(); });
    // ---------- 1.0.4 / टास्क 03: देश का एक ही खाना ----------
    // टाइप/क्लिक → नीचे सूची; माउस, ↑↓, Enter, Esc — जन्म-स्थान जैसा ही बर्ताव
    var cTxt = $('fCountryTxt'), cBox = $('countrySugg');
    var CTRY_HL = -1;
    function paintCountryHl() {
      if (!cBox) return;
      var items = cBox.querySelectorAll('.sItem[data-ci]');
      for (var i = 0; i < items.length; i++) items[i].classList.toggle('on', i === CTRY_HL);
      var cur = items[CTRY_HL];
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    }
    function openCountryList(q) { CTRY_HL = -1; renderCountrySugg(q); paintCountryHl(); }
    function commitCountryText() {
      var q = String(cTxt.value || '').trim();
      var cur = countryLabelOf($('fCountry').value);
      if (!q || q === cur) { cTxt.value = cur; hideCountrySugg(); return; }
      var items = countryItems(q), hit = null;
      for (var i = 0; i < items.length; i++) {
        if (items[i].en.toLowerCase() === q.toLowerCase() || items[i].val.toLowerCase() === q.toLowerCase()) { hit = items[i]; break; }
      }
      if (!hit && items.length === 1) hit = items[0];
      if (hit) pickCountry(hit.val);
      else { cTxt.value = cur; hideCountrySugg(); }      // कुछ न मिले → पुराना देश ही रहे
    }
    if (cTxt && cBox) {
      cTxt.addEventListener('focus', function () { openCountryList(''); });
      cTxt.addEventListener('click', function () {
        if (cBox.hidden) openCountryList(String(cTxt.value || '') === countryLabelOf($('fCountry').value) ? '' : cTxt.value);
      });
      cTxt.addEventListener('input', function () { openCountryList(this.value); });
      cTxt.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (cBox.hidden) openCountryList(this.value);
          CTRY_HL = Math.min(CTRY_HL + 1, CTRY_ITEMS.length - 1); paintCountryHl();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          CTRY_HL = Math.max(CTRY_HL - 1, 0); paintCountryHl();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (CTRY_HL >= 0 && CTRY_ITEMS[CTRY_HL]) pickCountry(CTRY_ITEMS[CTRY_HL].val);
          else if (CTRY_ITEMS.length) pickCountry(CTRY_ITEMS[0].val);
          else commitCountryText();
        } else if (e.key === 'Escape') {
          hideCountrySugg(); cTxt.value = countryLabelOf($('fCountry').value);
        } else if (e.key === 'Tab') {
          commitCountryText();
        }
      });
      cTxt.addEventListener('blur', function () {
        setTimeout(function () { if (!cBox.hidden) { hideCountrySugg(); commitCountryText(); } }, 180);
      });
      cBox.addEventListener('mousedown', function (ev) {
        var it = ev.target.closest ? ev.target.closest('.sItem') : null;
        if (!it || !it.getAttribute('data-ci')) return;
        ev.preventDefault();
        pickCountry(CTRY_ITEMS[+it.getAttribute('data-ci')].val);
      });
    }
    // देश बदला — यही एक जगह: राज्य, डिफ़ॉल्ट टाइम-ज़ोन, शहर-सूची, offset
    $('fCountry').addEventListener('change', function () {
      if ($('fCountryTxt')) $('fCountryTxt').value = countryLabelOf(this.value);
      hideCountrySugg();
      rebuildStates('');
      if (!GMT_TYPED) {
        var dtz0 = defaultTzOfCountry();
        if (dtz0) setTz(dtz0, true);
        GMT_AUTO = true; SAVED_DST = 0;
      }
      renderSugg($('fPlace').value);
      applyTzOffset();
    });
    $('fState').addEventListener('change', function () {
      if ($('fStateTxt')) $('fStateTxt').hidden = this.value !== '__other__';
      if (!$('placeSugg').hidden) renderSugg($('fPlace').value);
    });
    if ($('fStateTxt')) $('fStateTxt').addEventListener('input', updateFormOk);
    if ($('fTz')) $('fTz').addEventListener('input', function () { TZ_AUTO = true; GMT_AUTO = true; applyTzOffset(); });
    if ($('fTz')) $('fTz').addEventListener('change', function () { TZ_AUTO = true; GMT_AUTO = true; applyTzOffset(); updateFormOk(); });
    if ($('tzNote')) $('tzNote').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.tzb') : null;
      if (!b) return;
      ev.preventDefault();
      DST_PICK = b.getAttribute('data-pick') === 'second' ? 'second' : 'first';
      GMT_AUTO = true;
      applyTzOffset();
    });
    $('btnPlace').addEventListener('click', function () { $('fPlace').focus(); renderSugg(''); });
    $('fPlace').addEventListener('focus', function () { renderSugg(this.value); });
    $('fPlace').addEventListener('input', function () { renderSugg(this.value); });
    $('fPlace').addEventListener('blur', function () { setTimeout(hideSugg, 180); });
    $('fPlace').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); if (SUGG_ITEMS.length) pickPlace(SUGG_ITEMS[0]); else applyPlace(); }
      else if (e.key === 'Escape') { hideSugg(); }
    });
    $('placeSugg').addEventListener('mousedown', function (ev) {
      var it = ev.target.closest('.sItem');
      if (!it || !it.getAttribute('data-i')) return;
      ev.preventDefault();
      pickPlace(SUGG_ITEMS[+it.getAttribute('data-i')]);
    });
    maskDateField($('fDate')); maskTimeField($('fTime'));
    $('fTime').addEventListener('input', updateHour12);
    $('fTime').addEventListener('blur', updateHour12);
    $('fDate').addEventListener('blur', function () { var v = vDate(this.value); if (v) this.value = v; });
    // 1.0.4 / टास्क 02: offset अपने-आप — GMT ख़ुद लिखने पर हम कभी नहीं बदलते
    $('fGmt').addEventListener('input', function () { GMT_AUTO = false; GMT_TYPED = true; SAVED_DST = 0; applyTzOffset(); updateFormOk(); });
    // तारीख़/समय बदला (पुरानी कुंडली हो तो भी) → अब offset टाइम-ज़ोन से नया बनेगा
    function onDateEdit() {
      if (GMT_TYPED) { applyTzOffset(); return; }
      if (!tzOf()) setTz(defaultTzOfCountry(), true);
      GMT_AUTO = true; SAVED_DST = 0;
      applyTzOffset();
    }
    $('fDate').addEventListener('change', onDateEdit);
    $('fTime').addEventListener('change', onDateEdit);
    $('fLat').addEventListener('input', function () { applyTzOffset(); });
    $('fLon').addEventListener('input', function () { applyTzOffset(); });
    $('fPlace').addEventListener('change', function () { applyTzOffset(); });
    $('fTime').addEventListener('blur', function () { var v = vTime(this.value); if (v) this.value = v; });

    document.querySelectorAll('.chip').forEach(function (c) {
      c.addEventListener('click', function () {
        document.querySelectorAll('.chip').forEach(function (x) { x.classList.remove('on'); });
        c.classList.add('on'); filterField = c.dataset.f; grpSel = null;
        renderList({ q: $('q').value.trim() });
      });
    });
    function doSearch() { renderList({ f: filterField, q: $('q').value.trim() }); }
    $('btnSearch').addEventListener('click', function () {
      openOpenModal();
      var qv = ($('q').value || '').trim();
      if (qv) { $('openQ').value = qv; renderOpenList(); }
    });
    $('q').addEventListener('keydown', function (e) { if (e.key === 'Enter') doSearch(); });
    $('btnBrowse').addEventListener('click', function () { $('q').value = ''; grpSel = null; renderList(); toast(L('सभी कुंडलियाँ दिखाई गईं', 'All kundlis shown')); });
    $('btnDelList').addEventListener('click', deleteKundli);

    $('btnBackup').addEventListener('click', function () {
      download('bnn-kundli-backup-' + new Date().toISOString().slice(0, 10) + '.json', backupJson());
      toast(L('⬇️ बैकअप फ़ाइल बन गई — सुरक्षित जगह रखें', '⬇️ Backup file created — keep it somewhere safe'));
    });
    $('btnRestore').addEventListener('click', function () { $('fileIn').click(); });
    // राउंड 56: बैकअप खोलने पर पहले सुरक्षा-बैकअप, फिर Merge / Replace का चुनाव
    function bkKey(r) { return [r && r.ref, (r && r.name) || '', (r && r.date) || '', (r && r.time) || ''].join('|'); }
    function bkStamp() {
      var d = new Date(), p2 = function (n) { return String(n).padStart(2, '0'); };
      return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + '_' + p2(d.getHours()) + '-' + p2(d.getMinutes()) + '-' + p2(d.getSeconds());
    }
    function safetyBackupNow() {
      var json = backupJson();
      if (window.desktop && window.desktop.safetyBackup) {
        return window.desktop.safetyBackup(json).then(function (p) { return p; }).catch(function () { return ''; });
      }
      try { download('bnn-before-import-' + bkStamp() + '.json', json); } catch (e) {}
      return Promise.resolve(L('डाउनलोड फ़ोल्डर', 'Downloads folder'));
    }
    function mergeImport(cur, inc) {
      var byKey = {}, usedRef = {}, maxRef = 0;
      cur.records.forEach(function (r) { byKey[bkKey(r)] = 1; usedRef[r.ref] = 1; if ((r.ref || 0) > maxRef) maxRef = r.ref || 0; });
      var added = 0, dup = 0;
      (inc.records || []).forEach(function (r) {
        if (!r || typeof r !== 'object') return;
        if (byKey[bkKey(r)]) { dup++; return; }
        var nr = JSON.parse(JSON.stringify(r));
        if (usedRef[nr.ref]) { maxRef++; nr.ref = maxRef; }
        usedRef[nr.ref] = 1; if ((nr.ref || 0) > maxRef) maxRef = nr.ref || 0;
        byKey[bkKey(nr)] = 1; cur.records.push(nr); added++;
      });
      var gs = cur.groups || ['परिवार']; (inc.groups || []).forEach(function (g) { if (g && gs.indexOf(g) < 0) gs.push(g); });
      cur.groups = gs;
      cur.nextRef = Math.max(cur.nextRef || 1, maxRef + 1);
      return { added: added, dup: dup };
    }
    function askImportMode(nCur, nInc, done) {
      var old = document.getElementById('impModal'); if (old) old.remove();
      var wrap = document.createElement('div');
      wrap.id = 'impModal';
      wrap.style.cssText = 'position:fixed;inset:0;background:rgba(20,24,32,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
      wrap.innerHTML = '<div style="background:#faf6ee;border:2px solid #d97706;border-radius:14px;max-width:520px;padding:20px 22px;box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:inherit">' +
        '<div style="font-size:18px;font-weight:800;color:#7a4a18;margin-bottom:6px">' + L('बैकअप कैसे खोलें?', 'How should the backup be opened?') + '</div>' +
        '<div style="font-size:14px;color:#3f3627;line-height:1.6;margin-bottom:14px">' +
        L('अभी आपके पास ' + nCur + ' कुंडलियाँ हैं · बैकअप में ' + nInc + ' हैं।<br>पहले आपकी मौजूदा सूची का <b>सुरक्षा-बैकअप</b> बनेगा।', 'You have ' + nCur + ' kundlis · the backup has ' + nInc + '.<br>A <b>safety backup</b> of your current list will be made first.') + '</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
        '<button id="impMerge" class="btn" style="height:38px;background:#d97706;color:#fff;border-color:#d97706;font-weight:800">' + L('जोड़ें (Merge)', 'Merge') + '</button>' +
        '<button id="impReplace" class="btn" style="height:38px">' + L('पूरी सूची बदलें (Replace)', 'Replace all') + '</button>' +
        '<button id="impCancel" class="btn" style="height:38px;margin-left:auto">' + L('रद्द', 'Cancel') + '</button>' +
        '</div></div>';
      document.body.appendChild(wrap);
      var close = function () { wrap.remove(); };
      wrap.querySelector('#impMerge').onclick = function () { close(); done('merge'); };
      wrap.querySelector('#impReplace').onclick = function () { close(); done('replace'); };
      wrap.querySelector('#impCancel').onclick = function () { close(); done('cancel'); };
      wrap.addEventListener('click', function (e) { if (e.target === wrap) { close(); done('cancel'); } });
    }
    $('fileIn').addEventListener('change', function () {
      var f = this.files && this.files[0]; this.value = '';
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var o;
        try {
          o = JSON.parse(rd.result);
          if (!o || !Array.isArray(o.records)) throw new Error('bad');
        } catch (e) { toast(L('यह बैकअप फ़ाइल ठीक नहीं लगी', 'This backup file seems invalid')); return; }
        askImportMode(state.records.length, o.records.length, function (mode) {
          if (mode === 'cancel') return;
          safetyBackupNow().then(function (bkPath) {
            var msg;
            if (mode === 'merge') {
              var r = mergeImport(state, o);
              msg = L(r.added + ' नई जुड़ीं · ' + r.dup + ' पहले से थीं', r.added + ' added · ' + r.dup + ' already there');
            } else {
              restoreLook(o.look); delete o.look;
              state = o;
              if (!state.groups || !state.groups.length) state.groups = ['परिवार', 'मित्र'];
              if (!(state.nextRef >= 1)) state.nextRef = 1 + state.records.reduce(function (m, r) { return Math.max(m, r.ref || 0); }, 0);
              msg = L('पूरी सूची बदली — ' + state.records.length + ' कुंडलियाँ', 'List replaced — ' + state.records.length + ' kundlis');
            }
            saveState(); renderGroups(); newKundli();
            if (bkPath && bkPath.indexOf('ERR:') !== 0) msg += L(' · सुरक्षा-बैकअप: ', ' · safety backup: ') + bkPath;
            else if (bkPath && bkPath.indexOf('ERR:') === 0) msg += L(' · सुरक्षा-बैकअप नहीं बना', ' · safety backup failed');
            toast('⬆️ ' + msg);
          });
        });
      };
      rd.readAsText(f);
    });

    $('btnPng').addEventListener('click', function () { exportAllChartPng(); });
    $('btnPrint').addEventListener('click', function () { doPrint(); });
    $('btnPdf').addEventListener('click', function () { doPdf(); });
    $('btnLang').addEventListener('click', toggleLang);
    $('btnSettings').addEventListener('click', openSettings);
    // सहायता (राउंड 65 / टास्क 04) — सामग्री app/help.js में है
    $('btnHelp').addEventListener('click', function () {
      if (window.BNNHelp && window.BNNHelp.open) window.BNNHelp.open();
    });

    $('btnBack').addEventListener('click', backToForm);   // kl-02: link वाली कुंडली से पीछे — hash हटे, “फिर खोलें” रहे
    $('rBhavaTabs').addEventListener('click', function (ev) { var t = ev.target.closest('.tab'); if (!t || !RESULT) return; RBHAVA_TAB = t.dataset.t; setTabs('rBhavaTabs', RBHAVA_TAB); renderBhava(); });
    $('rPlanetTabs').addEventListener('click', function (ev) { var t = ev.target.closest('.tab'); if (!t || !RESULT) return; RPLANET_TAB = t.dataset.t; setTabs('rPlanetTabs', RPLANET_TAB); renderPlanet(); });
    $('rDashaTabs').addEventListener('click', function (ev) { var t = ev.target.closest('.tab'); if (!t || !RESULT) return; RDASHA_TAB = t.dataset.t; setTabs('rDashaTabs', RDASHA_TAB); renderDasha(); });
    $('rDasha').addEventListener('click', function (ev) {
      if (ev.target && ev.target.id === 'dashRunBtn') { RDASHA_MI = null; RDASHA_BI = null; renderDasha(); return; }
      var tr = ev.target && ev.target.closest ? ev.target.closest('tr') : null;
      if (tr && tr.dataset && tr.dataset.i != null && DASHA_ROW_CLICK) DASHA_ROW_CLICK(+tr.dataset.i);
    });
    function paintStAutoBk() {
      var t = $('stAutoBk'); if (!t) return;
      var tabs = t.querySelectorAll('.tab');
      for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].dataset.b === String(SETTINGS.autoBackupDays == null ? 7 : SETTINGS.autoBackupDays));
    }
    (function () {
      var ab = $('stAutoBk');
      if (ab) ab.addEventListener('click', function (ev) {
        var t = ev.target.closest('.tab'); if (!t) return;
        SETTINGS.autoBackupDays = +t.dataset.b || 0;
        saveAppSettings(); paintStAutoBk();
      });
      var sb2 = $('btnSettings');
      if (sb2) sb2.addEventListener('click', paintStAutoBk);
    })();
    function maybeAutoBackup() {
      try {
        var days = Number(SETTINGS.autoBackupDays);
        if (!days || !window.desktop || !window.desktop.autoBackup) { paintStAutoBk(); return; }
        var last = Number(SETTINGS.lastAutoBackupMs) || 0;
        if (Date.now() - last < days * 86400000) { paintStAutoBk(); return; }
        window.desktop.autoBackup(backupJson()).then(function (res) {
          if (res && String(res).indexOf('ERR:') === 0) { toast(L('ऑटो बैकअप नहीं हो सका', 'Auto backup failed')); return; }
          SETTINGS.lastAutoBackupMs = Date.now(); saveAppSettings();
          toast(L('✅ ऑटो बैकअप बन गया (Backup फ़ोल्डर)', '✅ Auto backup created (Backup folder)'));
        });
      } catch (e) {}
      paintStAutoBk();
    }
    setTimeout(function () { try { maybeAutoBackup(); } catch (e) {} }, 2500);
    ['stBdk', 'stGlow'].forEach(function (id) { $(id).addEventListener('click', function (ev) {
      var t = ev.target.closest('.tab'); if (!t) return;
      SETTINGS[id === 'stBdk' ? 'showBadhak' : 'drishtiGlow'] = t.dataset.v === '1'; saveAppSettings(); paintLook();
      if (RESULT) { renderChart(); renderBhava(); renderPlanet(); }
    }); });
    paintLook();
    function paintStChart() {
      var t = $('stChart'); if (!t) return;
      var tabs = t.querySelectorAll('.tab');
      for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].dataset.c === (SETTINGS.chartDefault || 'north'));
    }
    (function () {
      var sc = $('stChart');
      if (sc) sc.addEventListener('click', function (ev) {
        var t = ev.target.closest('.tab'); if (!t) return;
        SETTINGS.chartDefault = (t.dataset.c === 'south') ? 'south' : 'north';
        saveAppSettings(); paintStChart();
        // सुधार-राउंड 35: चुनाव अब यहीं से — खुली कुंडली का चार्ट तुरंत बदल जाए
        if (RESULT) { RCHART = SETTINGS.chartDefault; renderChart(); }
      });
      var sb = $('btnSettings');
      if (sb) sb.addEventListener('click', paintStChart);
    })();
    $('tabBp').addEventListener('click', function () { if (!RESULT) return; RMODE = 'BP'; setModeTabs(); renderResult(); });
    $('tabAp').addEventListener('click', function () { if (!RESULT) return; RMODE = 'AP'; setModeTabs(); renderResult(); });
    $('btnRPrint').addEventListener('click', function () { doPrint(); });
    $('btnRPdf').addEventListener('click', function () { doPdf(); });
    $('btnRPng').addEventListener('click', function () { exportAllChartPng(); });
    $('btnGocharNow').addEventListener('click', function () { if (RESULT) computeTransitAt(null); });
    if ($('btnTransitMode')) $('btnTransitMode').addEventListener('click', function () { setTransitMode(!RTRANSIT); });
    if ($('tabTr')) $('tabTr').addEventListener('click', function () { setTransitMode(!RTRANSIT); });
    maskDateTimeField($('gocharTime')); maskDateField($('stStart')); maskDateField($('stEnd'));
    bindDtPicker('gocharTime', 'gocharTimeP'); bindDtPicker('stStart', 'stStartP'); bindDtPicker('stEnd', 'stEndP');
    // सुधार-राउंड 20: तारीख़-समय टाइप करते ही caret अगले हिस्से (दिन→महीना→साल→समय) में
    // आगे बढ़ता रहे — डैश/कोलन अपने-आप लगें (user: cursor last में भाग जाता था)
    $('gocharTime').addEventListener('change', function () { if (!RESULT) return; var w = parseWallInput(this.value); if (w) computeTransitAt(w); else if (this.value.trim()) toast(L('तारीख़-समय ऐसे लिखें: 22-01-1980 20:30:00', 'Write date-time like: 22-01-1980 20:30:00')); });
    // सुधार-राउंड 36: तारीख़/समय का कोई भी हिस्सा बदले → गोचर तुरंत नई जगह पर (cursor जहाँ था वहीं)
    function gocharLive() {
      if (!RESULT) return;
      var w = parseWallInput($('gocharTime').value);
      if (!w) return;
      if (!(w.d >= 1 && w.d <= 31 && w.m >= 1 && w.m <= 12 && w.y >= 1000 && w.y <= 9999 && w.h <= 23 && w.mi <= 59 && w.s <= 59)) return;
      clearTimeout(GOCHAR_LIVE.t);
      GOCHAR_LIVE.w = w;
      GOCHAR_LIVE.t = setTimeout(flushGocharLive, 180);
    }
    $('gocharTime').addEventListener('dtedit', gocharLive);
    $('rStGroups').addEventListener('click', function (ev) { var t = ev.target.closest('.tab'); if (!t || !RESULT) return; RST.group = t.dataset.g; setTabsAttr('rStGroups', 'g', RST.group); syncStModeRow(); runSpecial(); });
    $('rStBirth').addEventListener('click', function (ev) { var t = ev.target.closest('.tab'); if (!t || !RESULT) return; RST.birth = t.dataset.p; setTabsAttr('rStBirth', 'p', RST.birth); runSpecial(); });
    $('rStMode').addEventListener('click', function (ev) { var t = ev.target.closest('.tab'); if (!t || !RESULT || RST.group !== 'sg') return; RST.mode = t.dataset.m; setTabsAttr('rStMode', 'm', RST.mode); runSpecial(); });
    $('btnStFind').addEventListener('click', function () { if (RESULT) runSpecial(); });
    $('btnStPrint').addEventListener('click', function () { doPrint(); });
    $('btnStPdf').addEventListener('click', function () { doPdf(); });
    $('stSave').addEventListener('click', saveSettingsClient);
    $('stClose').addEventListener('click', closeSettings);
    $('settingsModal').addEventListener('mousedown', function (ev) { if (ev.target === this) closeSettings(); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (!$('settingsModal').hidden) closeSettings();
      if (!$('openModal').hidden) closeOpenModal();
      if (!$('dataModal').hidden) closeDataModal();
      if (!$('groupModal').hidden) closeGroupModal();
      var mk = document.getElementById('makeLinkModal'), ol = document.getElementById('openLinkModal2');
      if (mk && !mk.hidden) mk.hidden = true;
      if (ol && !ol.hidden) ol.hidden = true;
      closeRecMenu();
    });
    $('stLogoBtn').addEventListener('click', function () { $('stLogoFile').click(); });
    $('stLogoFile').addEventListener('change', function () {
      var f = this.files && this.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        if (String(rd.result).length > 400000) { toast(L('लोगो फ़ाइल कुछ बड़ी है — छोटा चित्र चुनें', 'Logo file is a bit large — choose a smaller image')); return; }
        SETTINGS.logo = rd.result; renderStLogo(); toast(L('लोगो चुन लिया — अब सेव करें', 'Logo chosen — now Save'));
      };
      rd.readAsDataURL(f); this.value = '';
    });
    $('stLogoDel').addEventListener('click', function () { SETTINGS.logo = ''; renderStLogo(); toast(L('लोगो हटा दिया — अब सेव करें', 'Logo removed — now Save')); });
    $('stBackup').addEventListener('click', function () {
      download('bnn-kundli-backup-' + new Date().toISOString().slice(0, 10) + '.json', backupJson());
      toast(L('⬇️ बैकअप फ़ाइल बन गई', '⬇️ Backup file created'));
    });
    $('stFolder').addEventListener('click', openDataModal);
    $('dmBackup').addEventListener('click', function () {
      download('bnn-kundli-backup-' + new Date().toISOString().slice(0, 10) + '.json', backupJson());
      toast(L('✅ बैकअप फ़ाइल बन गई — सुरक्षित जगह रखें', '✅ Backup file created — keep it somewhere safe'));
    });
    $('dmRestore').addEventListener('click', function () { closeDataModal(); closeSettings(); $('fileIn').click(); });
    $('dataClose').addEventListener('click', closeDataModal);
    $('dataModal').addEventListener('mousedown', function (ev) { if (ev.target === this) closeDataModal(); });
    scheduleUpdateCheck();
    if (window.desktop && window.desktop.isDesktop) {
      $('dmNoteBrowser').hidden = true;
      $('dmNoteDesktop').hidden = false;
      $('dmFolder').hidden = false;
      $('dmFolder').addEventListener('click', function () { window.desktop.openDataFolder(); });
    }
    initTabs();
    applyLang();
    if (location.hash === '#settings') { openSettings(); }
    if (location.hash === '#sugg') { $('fPlace').value = 'Bo'; renderSugg('Bo'); $('fTime').value = '20:30:00'; if ($('fTime').__dtRefresh) $('fTime').__dtRefresh(); updateHour12(); }
    if (location.hash === '#demo-png' && state.records.length) {
      openResult(state.records[0]).then(function () {
        setTimeout(function () { if (RESULT) exportAllChartPng(true); }, 1700);
      });
    }
    if (location.hash === '#demo-print' && state.records.length) {
      openResult(state.records[0]).then(function () {
        setTimeout(function () { if (RESULT) { buildPrintSheet(); document.body.classList.add('printing'); } }, 1600);
      });
    }
    if (location.hash === '#demo' && state.records.length) { openResult(state.records[0]); }
    // ---------- kl-02: #k=… वाला link (केवल browser; desktop में कुछ नहीं) ----------
    if (!(window.desktop && window.desktop.isDesktop) && /^#k=/.test(location.hash || '')) {
      LINK_PARSED = parseKundliLink(location.hash);
      try { if (window.__bnnEngineStart) window.__bnnEngineStart(); } catch (e) {}   // इंजन तुरंत, load का इंतज़ार नहीं
      if (LINK_PARSED.ok) {
        if (window.BNNTerms && window.BNNTerms.isOpen && window.BNNTerms.isOpen()) {
          showLinkBar('busy');   // शर्तें स्वीकार होते ही खुलेगी (link खोता नहीं)
          document.addEventListener('bnn:terms-accepted', function () { setTimeout(openLinkKundli, 0); });
        } else {
          setTimeout(openLinkKundli, 0);
        }
      } else {
        showLinkBar('err', LINK_PARSED.err);
        toast(klinkErrText(LINK_PARSED.err));
        dropLinkHash();   // ग़लत link बार-बार न खुले; पट्टी में संदेश रहता है
      }
    }
  }

  // ---------- 1.0.5: बटन गाइड (guide.js) के लिए छोटा API — Claude, 17-11-2026 ----------
  // नमूना कुंडली केवल गाइड के लिए: न सूची में सहेजी जाती, न Ref बढ़ता; गाइड बंद होते ही हटती है।
  var GUIDE_DEMO = null;
  function guideDemoRec() {
    return {
      ref: '—', name: L('नमूना कुंडली', 'Sample Kundli'), group: '', gender: 'पुरुष', mobile: '',
      date: '15-08-1990', time: '10:30:00',
      country: 'भारत', countryEN: 'India', state: 'तमिलनाडु', stateEN: 'Tamil Nadu', place: 'चेन्नई', placeEN: 'Chennai',
      lat: 13.0878, lon: 80.2785, gmt: 5.5, gmtText: '+05:30', dst: 0, tz: 'Asia/Kolkata', guideDemo: true
    };
  }
  window.BNNApp = {
    lang: function () { return LANG; },
    hasResult: function () { return !!RESULT; },
    showView: function (w) { showView(w === 'result' && RESULT ? 'result' : 'form'); },
    openDemo: async function () {
      if (RESULT) return true;
      GUIDE_DEMO = guideDemoRec();
      await openResult(GUIDE_DEMO);
      return !!RESULT && RESULT_REC === GUIDE_DEMO;
    },
    tabs: function () { return TABS.map(function (t) { return { name: tabTitle(t), active: t === TAB }; }); },
    closeDemo: function () {
      if (GUIDE_DEMO && RESULT_REC === GUIDE_DEMO) {
        RESULT = null; RESULT_REC = null; window.BNN_LAST = null; RTRANSIT = false;
        showView('form');
      }
      GUIDE_DEMO = null;
    }
  };

  document.addEventListener('DOMContentLoaded', init);
})();
