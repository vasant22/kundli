// BNN Shakti — सहायता (राउंड 65 / टास्क 04, 4-11-2026)
// -----------------------------------------------------------------------------
// सारी सामग्री यहीं है, ताकि आगे बदलना आसान हो (कोई गणना या ऐप का कोड नहीं छूना पड़ता)।
// हर विषय में 5–10 पंक्तियाँ, सरल हिंदी। BNN के सूत्रों की व्याख्या यहाँ नहीं है —
// वह course का काम है; यहाँ सिर्फ़ "कहाँ क्या दिखता है"।
// Desktop में बाहरी link बाहरी browser में खुलते हैं (window.desktop.openExternal)।
(function () {
  'use strict'

  // निःशुल्क course का link — **ऐप में तय नहीं**। यह server की version.json के `courseUrl`
  // खेत से आता है (राउंड 65 / टास्क 04-ख), ताकि course publish होते ही सिर्फ़ server की
  // file बदलनी पड़े, नया build नहीं। ख़ाली/ग़लत domain → link दिखता ही नहीं।
  var COURSE_URL = ''
  // राउंड 67 / टास्क 12: संस्करण सहायता में साफ़ दिखे — वही एक स्रोत (version.js)
  var VER = (window.BNNSemver && window.BNNSemver.appVersion) ? window.BNNSemver.appVersion : ''

  // पूरी सचित्र मार्गदर्शिका अलग file में है (margdarshika.js) — खोलने पर ही उतरती है
  var MARG_V = '7bc0c343'

  var T = [
    {
      id: 'is-sanskar',
      title: 'इस संस्करण में नया' + (VER ? ' (' + VER + ')' : ''),
      lines: [
        (VER ? 'संस्करण ' + VER + ' — ' : '') + 'कुंडली का पर्दा साफ़: चार्ट और तालिकाओं के नीचे से website का नाम हटाया। वह अब केवल सबसे नीचे की पट्टी में और प्रिंट, PDF व ऑल चार्ट में आता है। गणना वही।',
        '1.0.16 में: पूरी सचित्र मार्गदर्शिका और पहली बार का छोटा पाठ (“📖 software चलाना सीखें”)। प्रिंट, PDF और ऑल चार्ट में logo, website का नाम, स्लोगन और आपका अपना लोगो। Windows Setup में उतरा हुआ update अगली बार खोलने पर अपने-आप लगता है। समय में सेकंड न लिखने पर अब लाल संदेश नहीं आता। गणना वही।',
        '1.0.15 में: गोचर में शनि की पंक्ति में जन्म के शनि के SAT3 और SAT10 भी आते हैं; मंगल की पंक्ति में जन्म के मंगल के MAR4 और MAR8 भी।',
        '1.0.14 में: परिवार: एक नाम दबाते ही सब सदस्यों की कुंडलियाँ साथ खुलती हैं। बाधक: चार्ट के ऊपर पेटी, गोल B का चिह्न और SPECIAL में नया खाना; सेटिंग्स में “दिखावट”। गणना वही।',
        '1.0.13 में: कई कुंडलियाँ साथ: 6 तक tabs में खुली रहती हैं, नाम दबाते ही वही कुंडली सामने। ग्रह पर माउस ले जाने पर हर फल-भाव तक सीधा तीर; अपने भाव का फल हो तो ग्रह से ही एक छोटा तीर। PRSSS और BRSSS में नक्षत्र वाला छोटा बक्सा नहीं खुलता। गणना वही।',
        '1.0.9 में: भाव-तालिका (BHAVA COMBINATION): संधि की सीमा फिर पहले जैसी — भाव के अंतिम लगभग 6% (भाव की लंबाई के अनुसार 1°25′ से 2°) में बैठा ग्रह अगले भाव का गिना जाता है। 1.0.8 में यह सीमा 1° की गई थी; वह बदलाव वापस लिया गया। SPECIAL, PLANET, चार्ट, दशा — सब पहले जैसे।',
        '1.0.7 में: “🔗 link” — किसी भी कुंडली का link बनाकर भेजिए; खोलते ही कुंडली तैयार मिलती है (कुछ भरना नहीं)। “🔗 link से खोलें” से मिला link सीधे खोलिए। link में नाम हटाने और अभी का गोचर साथ भेजने के विकल्प हैं। पूरी बात: सहायता में “🔗 कुंडली का link — बनाना और खोलना”।',
        'साथ में: फ़ोन पर बड़े बटन, तालिकाओं का पहला खाना चिपका रहता है, चार्ट पर दबाकर बड़ा चार्ट; सहेजी कुंडली खोलने पर जन्म-तारीख़/समय के खाने पर धुंधला ढाँचा चढ़ने की ग़लती ठीक। गणना वही।',
        '1.0.6 में: उपयोग की शर्तें: पहली बार खुलने पर (और शर्तें बदलने पर एक बार) शर्तें पढ़कर स्वीकार करने की खिड़की आती है। पूरी शर्तें: mybapuji.com/bnn-shakti-terms/ — स्वीकृति इसी computer में दर्ज रहती है, कहीं भेजी नहीं जाती।',
        '1.0.5 में: नया “🧭 बटन गाइड” (इसी सहायता का दूसरा विषय): दो बटन से गाइड स्क्रीन पर चलती है — बाक़ी screen धुँधली, एक-एक बटन चमकता है और बगल में लिखा आता है कि वह क्या करता है और दबाने पर क्या दिखता है (→ अगला, ← पिछला, Esc बंद)।',
        'अपने-आप update: Windows में install (Setup) वाला software नया संस्करण पीछे-पीछे उतार लेता है। “अभी update करें” दबाइए, या कुछ मत कीजिए: अगली बार खोलने पर वह अपने-आप लग जाता है। Portable और Mac में नई file पीछे-पीछे उतरकर तैयार रहती है; “अभी update करें” दबाने पर वह Downloads में आकर खुलती है। update से पहले कुंडलियों का बैकअप अपने-आप बनता है।',
        'उसी विषय में सारे बटनों की पूरी सूची भी है। कोई कुंडली खुली न हो तो कुंडली-screen की गाइड एक नमूना कुंडली पर चलती है — वह सहेजी नहीं जाती और गाइड बंद होते ही हट जाती है।',
        '1.0.4 में: सारे देश, राज्य और शहर; टाइम-ज़ोन से GMT/DST अपने-आप (DST का टिक हटा); भारत का युद्ध-काल +06:30 अपने-आप; प्रिंट/PDF में परिवर्तन की पेटी; बड़ा ऑल चार्ट PNG।',
        'पहले से: 3-11 tab, राहु-केतु मध्य बिंदु और परिवर्तन की पेटियाँ, वक्री ग्रह का हरा रंग। नया संस्करण आने पर ऊपर की पट्टी में उसका नाम दिखता है।'
      ]
    },
    {
      id: 'guide',
      title: '🧭 बटन गाइड — कौन-सा बटन क्या करता है',
      guide: true,
      lines: [
        'हर बटन क्या करता है और दबाने पर क्या दिखता है — स्क्रीन पर एक-एक करके।'
      ]
    },
    {
      id: 'marg',
      title: '📖 पूरी सचित्र मार्गदर्शिका',
      marg: true,
      lines: ['हर बटन, चार्ट का हर अंक और हर तालिका, तस्वीरों के साथ।']
    },
    {
      id: 'naya',
      title: 'नई कुंडली बनाना · सहेजना · खोलना',
      lines: [
        'बाईं पट्टी में सबसे ऊपर “कुंडली खोजें” है — नीचे की सूची में आपकी सहेजी कुंडलियाँ दिखती हैं।',
        '“＋ नई कुंडली” दबाइए, फ़ॉर्म भरिए, फिर “💾 सहेजें” (सूची में जुड़ जाएगी) या “कुंडली देखें →” (बिना सहेजे भी देख सकते हैं)।',
        'संदर्भ क्रमांक (Ref) अपने-आप बढ़ता है; किसी पुरानी कुंडली पर क्लिक करने पर वह फ़ॉर्म में खुल जाती है — बदलकर फिर सहेज सकते हैं।',
        'खोज: Ref No / नाम / ग्रुप / मोबाइल में से चुनकर ऊपर के खाने में लिखिए; नाम के आगे 📁 वाले बटन से भी सहेजी कुंडलियों की सूची खुलती है।',
        'ग्रुप बदलने के लिए “＋ नया ग्रुप” — जैसे परिवार, मित्र, ग्राहक।',
        'कई कुंडलियाँ साथ: हर खुली कुंडली का नाम काली पट्टी के नीचे tab बनकर रहता है (6 तक)। नाम दबाइए — वह कुंडली वैसी ही मिलेगी जैसी छोड़ी थी; “＋ कुंडली खोलें” से अगली खोलिए।',
        'tab का ✕ केवल tab बंद करता है, सहेजी कुंडली नहीं मिटती। Desktop software में Ctrl+1 से Ctrl+6 (Mac पर Cmd) से भी tab बदलता है।'
      ]
    },
    {
      id: 'link',
      title: '🔗 कुंडली का link — बनाना और खोलना',
      lines: [
        'link बनाना: कोई कुंडली खोलकर नतीजे की ऊपर पट्टी में “🔗 link” दबाइए (🖨️ प्रिंट · 📄 PDF · 📄 PNG के पास — फ़ोन पर भी वहीं)। सूची से भी: किसी नाम पर लंबा दबाइए (फ़ोन) या छोटा मेन्यू/right-click (desktop) → “🔗 link बनाएँ”।',
        'खिड़की में link तैयार मिलता है — [📋 copy] दबाइए (“✓ copy हुआ”)। ☐ “नाम हटाएँ” पर link में नाम की जगह “उदाहरण कुंडली” रहता है; ☐ “अभी का गोचर साथ भेजें” गोचर मोड खुला हो तभी चलता है।',
        'भेजना: फ़ोन पर [📤 भेजें] (WhatsApp, ई-मेल आदि जो ऐप फ़ोन में हो), desktop ऐप में [🌐 ब्राउज़र में खोलें]। link हमेशा mybapuji.com/bnn-shakti/ वाला बनता है — desktop ऐप से बना link भी वहीं खुलता है।',
        'निजता: link में जन्म-विवरण (नाम, तारीख़, समय, स्थान) खुला रहता है — सोच-समझकर भेजिए। मोबाइल नंबर, ग्रुप और नोट link में कभी नहीं जाते।',
        'मिला link खोलना: बाईं पट्टी में सूची के पास “🔗 link से खोलें” → खाने में link चिपकाइए (Ctrl+V / Cmd+V) → [खोलें]। खिड़की खुलते समय clipboard में website वाला link हो तो खाना पहले से भरा मिलता है।',
        'खुली कुंडली वही दिखती है जो भेजने वाले ने देखी थी (चार्ट, तालिकाएँ, दशा; गोचर साथ हो तो वह भी) — ऊपर पट्टी में “link से खुली कुंडली · [💾 सहेजें] [✕]”; सूची में अपने-आप नहीं जुड़ती। ग़लत/अधूरा link हो तो साफ़ संदेश आता है, कुछ नहीं खुलता।',
        'website पर link से खुली कुंडली का पता (#k=…) बना रहता है — refresh करने पर वही कुंडली फिर खुलती है; ✕, “← वापस” या [💾 सहेजें] के बाद पता हट जाता है (सहेजने पर दोबारा refresh से दूसरी copy नहीं बनती)।'
      ],
      linesEn: [
        'Making a link: open a kundli and press “🔗 link” in the top bar of the result (next to 🖨️ Print · 📄 PDF · 📄 PNG — same place on phones). From the list too: long-press a name (phone) or use the small menu / right-click (desktop) → “🔗 link बनाएँ / Make a link”.',
        'The window shows the link ready — press [📋 Copy] (“✓ Copied”). With ☐ “Remove the name” the link carries “Sample Kundli” instead of the name; ☐ “Include the current transit” works only while transit mode is open.',
        'Sending: on a phone [📤 Share] (WhatsApp, e-mail — whatever the phone has), in the desktop app [🌐 Open in browser]. The link is always mybapuji.com/bnn-shakti/ — a link made in the desktop app opens there too.',
        'Privacy: the link carries the birth details (name, date, time, place) in plain form — share thoughtfully. Mobile number, group and notes are never included.',
        'Opening a link you received: “🔗 Open from a link” in the left panel near the list → paste the link (Ctrl+V / Cmd+V) → [Open]. If the clipboard already holds a site link when the window opens, the box comes pre-filled.',
        'The kundli opens exactly as the sender saw it (chart, tables, dasha; the transit too if included) — the bar above says “Kundli opened from a link · [💾 Save] [✕]”; it is not added to the list by itself. A wrong/incomplete link shows a clear message and nothing opens.',
        'On the website the address (#k=…) stays while the linked kundli is open — refresh brings the same kundli back; ✕, “← Back” or [💾 Save] clear it (after saving, a refresh does not make a second copy).'
      ]
    },
    {
      id: 'vivaran',
      title: 'स्थान, समय और लिंग',
      lines: [
        'जन्म स्थान अंग्रेज़ी में लिखना सबसे आसान है — जैसे “C” लिखते ही Chennai जैसे सुझाव आते हैं; ↑↓ और Enter से चुनिए (या माउस से)।',
        'देश चुनिए (सब देश हैं — ऊपर के खाने में नाम टाइप करके छाँट भी सकते हैं), फिर राज्य/प्रांत, फिर शहर। भारत में 6,500 से ज़्यादा शहर और 240 से ज़्यादा देशों की सूची है।',
        'स्थान चुनते ही अक्षांश, देशांतर, टाइम ज़ोन और GMT अपने-आप भर जाते हैं। ज़रूरत हो तो हाथ से भी बदल सकते हैं।',
        'समय 24 घंटे के ढंग से — “14:47” या “14:47:32”; सेकंड लिखना ज़रूरी नहीं।',
        'DST (गर्मी की छुट्टी का समय) अब अपने-आप लगता है — टाइम ज़ोन और जन्म की तारीख़ से। किसी टिक की ज़रूरत नहीं; GMT के नीचे पंक्ति में लिखा रहता है कि कितना DST जुड़ा।',
        'पुराने जन्म: 1 सितंबर 1942 से 14 अक्टूबर 1945 तक भारत में युद्ध-समय (+06:30) चलता था — वह भी अपने-आप लगता है और पंक्ति में “युद्ध-काल का समय” लिखा आता है।',
        '01-01-1906 से पहले के जन्म में ऐप अपने-आप स्थानीय समय (LMT = देशांतर ÷ 15) भर देता है और नीचे सूचना दिखाता है — चाहें तो बदल सकते हैं। जो offset आपने ख़ुद लिखा हो, उसे ऐप कभी नहीं बदलता।',
        'बॉम्बे (1955 तक, +04:51) या कलकत्ता (1948 तक, +05:53:20) का पुराना जन्म हो तो ऐप सिर्फ़ सूचना दिखाता है — offset अपने-आप नहीं बदलता; जानकारी मिलने पर ख़ुद भर लीजिए।',
        'जो समय उस दिन कभी आया ही नहीं (घड़ी आगे बढ़ने वाली रात) — ऐप लाल चेतावनी देता है; और जो समय दो बार आया, वहाँ “पहली बार (DST) / दूसरी बार (मानक)” पूछता है।',
        'शहर-सूची: GeoNames.org (CC BY 4.0); टाइम-ज़ोन का हिसाब कंप्यूटर की अपनी IANA सूची से — इंटरनेट की ज़रूरत नहीं।',
        'लिंग (पुरुष / स्त्री) चुनना ज़रूरी है — इससे चार्ट और तालिकाओं में ग्रहों का क्रम बदलता है।'
      ]
    },
    {
      id: 'chart',
      title: 'चार्ट पढ़ना — शैली, रंग और चिह्न',
      lines: [
        'उत्तर भारतीय या दक्षिण भारतीय शैली — “⚙ सेटिंग्स → डिफ़ॉल्ट चार्ट” में चुनिए; बदलते ही खुली कुंडली का चार्ट बदल जाता है।',
        'लाल अंक उत्तर भारतीय चार्ट में राशि का है और दक्षिण भारतीय में भाव का; उसके आगे भाव शुरू होने का अंश है। हर खाने में ग्रह के कोड (SUN, MOO, MAR, MER, JUP, VEN, SAT, RAH, KET) और उनकी डिग्री लिखी है।',
        'ग्रह के कोड के आगे # का मतलब वक्री (उलटा चल रहा) है — राहु/केतु पर # नहीं लगता।',
        'गोचर मोड में नीले रंग का लग्न गोचर का लग्न होता है (जन्म का नहीं)।',
        'तालिकाओं में रंग: पहला (नीला) = उस पंक्ति का मुख्य ग्रह; हरा = 20% या ज़्यादा बल वाला सदस्य (और शनि सदा हरा; ग्रह-तालिका में वक्री मंगल, बुध, गुरु, शुक्र भी सदा हरा); नारंगी = 20% से कम।',
        'किसी ग्रह पर माउस ले जाइए — छोटी टिप खुलती है, जैसे MER - 08 - 8,12: ग्रह का तारा-स्वामी, वह जिस भाव में बैठा है, और वह जिन भावों का फल देता है। साथ में ग्रह जिन-जिन भावों का फल देता है, हर उस भाव तक सीधा तीर बनता है। अपना भाव हो तो ग्रह से ही एक छोटा तीर निकलता है। जिस भाव में बैठा है उसका फल न देता हो, तो उस भाव पर कटी रेखा का घेरा दिखता है।'
      ]
    },
    {
      id: 'bpap',
      title: 'BP और AP — और कौन-सी तालिका कहाँ',
      lines: [
        'BP = परिवर्तन से पहले, AP = परिवर्तन के बाद — तालिकाओं के ऊपर की पट्टी में BP | AP | गोचर चार्ट से बदलिए।',
        'BHAVA COMBINATION: 12 पंक्तियाँ (B01–B12)। ऊपर के tabs: 1-5-9, 1-5-7-9, BRSSS, SPECIAL।',
        'PLANET COMBINATION: 9 पंक्तियाँ, हर ग्रह के कोड से; पंक्ति के नाम के आगे भाव-बिंदु अंक भी (जैसे JUP#-15)। tabs: 1-5-7-9, 1-5-9, SPECIAL, 3-11, PRSSS।',
        'SPECIAL: भाव की तालिका में चार खाने — LORD (स्वामी), PLANETS(A) (उस भाव में बैठे ग्रह), IN STAR OF A (उनका तारा-स्वामी) और फलदाता; ग्रह की तालिका में स्वामी · बैठा → देता · तारा · फलदाता।',
        'Astronomy (ग्रह-साथी): PLANET तालिका (1-5-7-9 / 1-5-9) की हर पंक्ति के आख़िर में एक खाना है — उस ग्रह का साथी ग्रह; न हो तो “—”।',
        'PRSSS और BRSSS अपने-अपने tabs में — जन्म के ग्रहों/भाव-संधियों के आधार पर बनी सूचियाँ।',
        '12 भावों से जुड़ी तालिकाएँ नीचे-ऊपर एक ही क्रम में हैं; कोई भाव ख़ाली दिखे तो उस भाव में उस शर्त का कोई ग्रह नहीं।'
      ]
    },
    {
      id: 'badhak',
      title: 'बाधक भाव और बाधक भाव का ग्रह',
      lines: [
        'बाधक राशि लग्न की राशि से गिनी जाती है: चर लग्न में 11वीं, स्थिर में 3री, द्विस्वभाव में 7वीं। स्थिर लग्न के लिए कई ग्रंथ 9वीं मानते हैं; इस पद्धति में 3री ही है।',
        'जिस भाव का आरंभ बाधक राशि में हो, वह बाधक भाव है। कोई भाव वहाँ से शुरू न हो, तो पेटी में “भाव नहीं” लिखा आता है।',
        'बाधक भाव का ग्रह: जो ग्रह उस भाव में भी बैठा हो और उस राशि में भी। ऐसा कोई न हो, तो उस राशि का स्वामी। राहु या केतु वहाँ बैठें, तो वे भी साथ में गिने जाते हैं।',
        'भरा गोल B = बाधक ग्रह। खाली गोल B = बाधक घर। तालिकाओं में B केवल पहले (नीले) खाने में लगता है।',
        'चार्ट के ऊपर की पेटी में “मुख्य” के आगे वे ग्रह हैं, जिनकी 1-5-7-9 पंक्ति का पहला खाना बाधक ग्रह है। पूरा विवरण PLANET → SPECIAL के आख़िरी खाने में है।',
        'आयु, स्वास्थ्य और आचरण के प्रश्न में देखिए; धन, भूमि और काम के प्रश्न में नहीं।',
        'छिपाना हो तो “⚙ सेटिंग्स → दिखावट → बाधक दिखाएँ” बंद कीजिए। वहीं “विशेष दृष्टि की चमक” भी बंद हो सकती है।'
      ]
    },
    {
      id: 'parivar',
      title: '👪 परिवार के सदस्य कैसे जोड़ें',
      lines: [
        '1. कुंडली भरिए या खोलिए।',
        '2. “परिवार का नाम” में “＋ नया परिवार” दबाकर नाम लिखिए, जैसे “श्यामलाल का परिवार”, और सहेजिए।',
        '3. बाकी सदस्यों में भी वही नाम चुनिए और सहेजिए।',
        'फिर “कुंडली खोलें” की सूची में सबसे ऊपर परिवार का नाम दबाइए — सब सदस्यों की कुंडलियाँ साथ खुल जाती हैं (एक साथ 6 तक)।',
        'पहले से सहेजी कुंडलियाँ हों, तो उन्हें tabs में खोलकर “👪 परिवार save करें” दबाइए।',
        'परिवार का नाम link, प्रिंट, PDF या PNG में कभी नहीं जाता।'
      ]
    },
    {
      id: 'teen',
      title: '3-11 संबंध और राहु-केतु मध्य बिंदु',
      lines: [
        'PLANET COMBINATION में नया tab “3-11” — 3-11 Link (60° ±3°): जिन दो ग्रहों के देशांतर का अंतर 60° के आस-पास ±3° हो (57° से 63° तक, दोनों सिरे शामिल), वे एक-दूसरे से जुड़े दिखते हैं।',
        'यह संबंध राशि-सीमा से नहीं रुकता — सिर्फ़ कोण गिना जाता है; जोड़ी दोनों पंक्तियों में दिखती है (A में B, B में A) और राहु-केतु इसमें नहीं गिने जाते।',
        'इन ग्रहों को “संशोधक” समझिए — 1-5-7-9 के संयोजन का फल बढ़ाते या घटाते हैं; मुख्यतः तब देखिए जब 1-5-7-9 में उनका कोई साथी न हो। खाने पर माउस ले जाने से “3रा/11वाँ · अंतर” दिखता है।',
        'चार्ट के ऊपर-दाएँ कोने के बाहर छोटी पीच पेटी = राहु-केतु मध्य बिंदु (±3°) — Rahu-Ketu midpoint: राहु से 90° और 270° पर दो बिंदु; उनसे 3° के भीतर बैठा ग्रह उसमें लिखा दिखता है (पहले या बाद — दोनों तरफ़ बराबर)।',
        'एक ही ग्रह हो तो उसका कारकत्व जाता है; एक से अधिक हों तो नीचे “एक से अधिक — प्रभाव नहीं” लिखा आ जाता है। पेटी पर माउस ले जाने से दोनों बिंदुओं की राशि-डिग्री दिखती है; कोई ग्रह न हो तो पेटी ख़ाली रहती है।'
      ]
    },
    {
      id: 'dasha',
      title: 'दशा — महादशा, भुक्ति, अंतर',
      lines: [
        'दाहिनी ओर “VIMSHOTTARI — DHASA / BHUKTHI / ANDHIRAM” में तीन tabs हैं।',
        'DHASA में 9 महादशाएँ — अंत तिथि और उस समय की आयु के साथ। पीली पंक्ति = आज चल रही महादशा।',
        'किसी महादशा पर क्लिक कीजिए → उसकी 9 भुक्तियाँ; किसी भुक्ति पर क्लिक कीजिए → उसके 9 अंतर। ऊपर “↺ चल रही पर लौटें” से वापस।',
        '“—” वाली पंक्तियाँ जन्म से पहले बीत चुकी अवधि हैं (उनकी तारीख़ें नहीं दिखतीं)।',
        'जिस भुक्ति में जन्म पड़ता है, उसके शुरू के कुछ अंतर भी “—” हो सकते हैं — वे जन्म से पहले ख़त्म हो गए थे।',
        'आयु जन्म-तारीख़ से गिनी जाती है (साल-महीना-दिन)।'
      ]
    },
    {
      id: 'gochar',
      title: 'गोचर (चलती हुई स्थिति)',
      lines: [
        'चार्ट कार्ड में “गोचर” बटन दबाइए — दाहिनी ओर की पट्टी में तीसरा tab “गोचर चार्ट” बन जाता है (BP | AP | गोचर चार्ट)।',
        'तारीख़-समय का खाना “ओवरराइट” ढंग से चलता है: लिखते ही अगला हिस्सा आगे बढ़ता है, खाना कभी ख़ाली नहीं होता, Backspace पिछला अंक हटाता है।',
        '↑ ↓ या माउस का पहिया, और ← → से आगे-पीछे के हिस्से बदलिए; ग़लत मान लिखकर बाहर क्लिक करें तो आख़िरी सही मान लौट आता है।',
        '“अभी” बटन से आज का गोचर; 📅 बटन से कैलेंडर।',
        'गोचर में भाव-संधियाँ और भाव-स्वामी जन्म के रहते हैं, ग्रह चलते हैं — मुहूर्त देखने में यही काम आता है। तालिकाओं के शीर्षक में TRANSIT लिखा आ जाता है।',
        'ध्यान: गोचर चालू होने पर भी 🖨️ प्रिंट / 📄 PDF / 📄 ऑल चार्ट (PNG) हमेशा जन्म-कुंडली (NATAL) ही छापते हैं।'
      ]
    },
    {
      id: 'print',
      title: 'प्रिंट, PDF और ऑल चार्ट (PNG)',
      lines: [
        '🖨️ प्रिंट — काग़ज़ पर छपाई (पहले पन्ने पर स्लोगन, आपका लोगो और नाम; अंतिम पन्ने पर पता। ये “⚙ सेटिंग्स” से आते हैं)।',
        '📄 PDF — फ़ाइल कहाँ सहेजनी है पूछकर PDF बन जाती है (A4, आड़ा)।',
        '📄 ऑल चार्ट (PNG) — सारे चार्ट एक तस्वीर में, सहेजने के लिए।',
        'ये तीनों नतीजे की पट्टी में भी हैं (“← वापस” के पास) — फ़ोन पर ऊपर की पट्टी में नहीं, वहीं मिलेंगे।',
        'तीनों हमेशा जन्म-कुंडली के होते हैं — गोचर मोड चालू हो तब भी।',
        'प्रिंट/PDF में ऊपर की पट्टी, साइड-सूची और बटन नहीं छपते; केवल तालिकाएँ और चार्ट।'
      ]
    },
    {
      id: 'data',
      title: 'आपका data कहाँ रहता है · बैकअप',
      lines: [
        'सारी कुंडलियाँ केवल इसी computer/browser में रहती हैं — कहीं भेजी नहीं जातीं, कोई खाता (login) नहीं चाहिए।',
        'website पर (bnn-shakti) data browser की अपनी जगह (localStorage) में रहता है; browser का data साफ़ करने पर वह मिट सकता है।',
        'desktop ऐप में data इस computer के BNN-Kundli फ़ोल्डर में रहता है (Windows: %APPDATA%\\BNN-Kundli · Mac: ~/Library/Application Support/BNN-Kundli)।',
        '“⬇️ बैकअप फ़ाइल” से एक JSON फ़ाइल बनती है — उसे पेन-ड्राइव या दूसरे computer पर रखिए; दूसरे computer पर “⬆️ बैकअप खोलें” से वही सूची वापस आ जाती है।',
        'desktop ऐप हर कुछ दिनों में अपने-आप भी बैकअप रखता है (सेटिंग्स में बंद, हर दिन या हर 7 दिन चुन सकते हैं); फ़ाइलें BNN-Kundli के Backup फ़ोल्डर में मिलेंगी — “⚙ सेटिंग्स → डेटा फ़ोल्डर खोलें” से वहाँ पहुँचिए।',
        'बैकअप खोलने से पहले ऐप एक सुरक्षा-बैकअप भी बना लेता है (before-import-…json)।'
      ]
    },
    {
      id: 'contact',
      title: 'संपर्क और आगे सीखना',
      lines: [
        'कोई सवाल, सुझाव या गड़बड़ हो — ई-मेल कीजिए: info@mybapuji.com',
        'website: mybapuji.com पर कुंडली, कुंडली मिलान, पंचांग और BNN चार्ट भी निःशुल्क हैं।',
        'BNN ज्योतिष सीखना हो तो mybapuji.com पर निःशुल्क course है (नीचे link)।',
        'सॉफ़्टवेयर निःशुल्क है — “BNN Free Software for All”; किसी से पैसे न लें और न दें।',
        'उपयोग की शर्तें (ज्योतिष अस्वीकरण, निजता, लाइसेंस): mybapuji.com/bnn-shakti-terms/'
      ]
    }
  ]

  function el(tag, cls, html) {
    var e = document.createElement(tag)
    if (cls) e.className = cls
    if (html != null) e.innerHTML = html
    return e
  }

  function openExternal(url) {
    if (window.desktop && window.desktop.openExternal) { window.desktop.openExternal(url); return }
    window.open(url, '_blank', 'noopener')
  }

  var modal = null

  function build() {
    modal = el('div', 'modalWrap', '')
    modal.id = 'helpModal'
    modal.hidden = true
    var box = el('div', 'modal helpModal', '')
    var head = el('div', 'mtb', '<span>❓ सहायता — BNN Shakti' + (VER ? ' · ' + VER : '') + '</span><span class="sp"></span>')
    var close = el('button', 'helpX', '✕')
    close.type = 'button'
    close.title = 'बंद करें (Esc)'
    close.setAttribute('aria-label', 'सहायता बंद करें')
    close.id = 'helpClose'
    head.appendChild(close)
    var body = el('div', 'helpBody', '')
    var list = el('div', 'helpList', '')
    list.id = 'helpList'
    list.setAttribute('role', 'tablist')
    var pane = el('div', 'helpPane', '')
    pane.id = 'helpPane'
    body.appendChild(list)
    body.appendChild(pane)
    box.appendChild(head)
    box.appendChild(body)
    modal.appendChild(box)
    document.body.appendChild(modal)
    close.addEventListener('click', closeHelp)
    modal.addEventListener('mousedown', function (ev) { if (ev.target === modal) closeHelp() })
    pane.addEventListener('click', margClick)
    // विषय-सूची के बटन
    T.forEach(function (t, i) {
      var b = el('button', 'helpTopic', t.title)
      b.type = 'button'
      b.id = 'helpT_' + t.id
      b.setAttribute('role', 'tab')
      b.dataset.i = String(i)
      b.addEventListener('click', function () { show(i) })
      b.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
          ev.preventDefault()
          var j = i + (ev.key === 'ArrowDown' ? 1 : -1)
          if (j < 0) j = T.length - 1
          if (j >= T.length) j = 0
          var nb = document.getElementById('helpT_' + T[j].id)
          if (nb) nb.focus()
        }
      })
      list.appendChild(b)
    })
  }

  // ---- सचित्र मार्गदर्शिका ----
  var margWait = null
  function loadMarg(cb) {
    if (window.BNNMarg) { cb(true); return }
    if (margWait) { margWait.push(cb); return }
    margWait = [cb]
    var done = function (ok) { var w = margWait; margWait = null; w.forEach(function (f) { f(ok) }) }
    if (!document.getElementById('margCss')) {
      var l = el('link'); l.id = 'margCss'; l.rel = 'stylesheet'; l.href = 'margdarshika.css?v=' + MARG_V
      document.head.appendChild(l)
    }
    var s = el('script'); s.src = 'margdarshika.js?v=' + MARG_V
    s.onload = function () { done(!!window.BNNMarg) }
    s.onerror = function () { s.remove(); done(false) }
    document.head.appendChild(s)
  }
  function margOn() { var c = document.querySelector('#helpList .helpTopic.on'); return !!c && c.id === 'helpT_marg' }
  function showMarg(n, anchor) {
    var pane = document.getElementById('helpPane')
    if (!window.BNNMarg) pane.innerHTML = '<p>⏳ खुल रही है…</p>'
    loadMarg(function (ok) {
      if (!margOn()) return                       // इस बीच दूसरा विषय खुल गया
      if (!ok) { pane.innerHTML = '<p>मार्गदर्शिका नहीं खुल सकी। internet देखकर यह विषय फिर दबाइए।</p>'; return }
      var B = window.BNNMarg.parts, p = B[n] || B[0]
      pane.innerHTML = '<div class="margBar"><button type="button" class="btn small' + (n ? '' : ' on') + '" data-m="0">सूची</button>' +
        B.map(function (x, k) { return k ? '<button type="button" class="btn small' + (k === n ? ' on' : '') + '" data-m="' + k + '" title="' + x.t.replace(/"/g, '&quot;') + '">' + k + '</button>' : '' }).join('') + '</div>' +
        '<h3 class="margT">' + p.t + '</h3>' + p.h
      jump(anchor)
      var q = pane.querySelector('#bgQ')
      if (q) q.addEventListener('input', function () {
        var v = q.value.trim().toLowerCase()
        pane.querySelectorAll('.bg-sabk').forEach(function (b) {
          var c = 0
          b.querySelectorAll('li').forEach(function (li) { var h = !v || li.textContent.toLowerCase().indexOf(v) > -1; li.hidden = !h; if (h) c++ })
          b.hidden = !c
        })
      })
    })
  }
  function jump(id) {
    var pane = document.getElementById('helpPane'), a = id && pane.querySelector('[id="' + id + '"]')
    pane.scrollTop = a ? a.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 60 : 0
  }
  function margClick(ev) {
    var t = ev.target.closest ? ev.target.closest('[data-m],a[href]') : null
    if (!t || !margOn()) return
    ev.preventDefault()
    if (t.hasAttribute('data-m')) { showMarg(+t.getAttribute('data-m'), t.getAttribute('data-a')); return }
    var h = t.getAttribute('href')
    if (/^guide-img\//.test(h)) { zoomImg(h); return }
    if (h.charAt(0) === '#') { jump(h.slice(1)); return }
    openExternal(t.href)
  }
  function zoomImg(src) {
    var z = el('button', 'margZoom', '<img src="' + src + '" alt=""><span>✕</span>')
    z.type = 'button'; z.id = 'margZoom'; z.setAttribute('aria-label', 'तस्वीर बंद करें')
    z.addEventListener('click', closeZoom)
    modal.appendChild(z); z.focus()
  }
  function closeZoom() { var z = document.getElementById('margZoom'); if (z) z.remove(); return !!z }

  function show(i) {
    var t = T[i]
    if (!t) return
    var list = document.getElementById('helpList')
    var pane = document.getElementById('helpPane')
    var kids = list.querySelectorAll('.helpTopic')
    for (var k = 0; k < kids.length; k++) {
      var on = +kids[k].dataset.i === i
      kids[k].classList.toggle('on', on)
      kids[k].setAttribute('aria-selected', on ? 'true' : 'false')
    }
    modal.querySelector('.helpModal').classList.toggle('margMode', !!t.marg)
    if (t.marg) { showMarg(0); return }
    var html = '<h3>' + t.title + '</h3>'
    if (t.guide && window.BNNGuide && window.BNNGuide.refHtml) {
      html += window.BNNGuide.refHtml()          // 1.0.5: बटन गाइड (guide.js) — सूची + शुरू करने के बटन
    } else {
      var isEn = false
      try { isEn = localStorage.getItem('bnn_lang_v1') === 'en' } catch (e) {}
      var lines = (isEn && t.linesEn) ? t.linesEn : t.lines
      html += '<ul>'
      for (var j = 0; j < lines.length; j++) html += '<li>' + lines[j] + '</li>'
      html += '</ul>'
    }
    if (COURSE_URL) html += '<div class="helpCourse">📘 <a href="' + COURSE_URL + '" id="helpCourseLink">BNN ज्योतिष सीखें — mybapuji.com पर निःशुल्क course</a></div>'
    html += '<div class="helpFoot">सहायता चाहिए? <a href="mailto:info@mybapuji.com" id="helpMailLink">info@mybapuji.com</a></div>'
    pane.innerHTML = html
    pane.scrollTop = 0
    if (t.guide && window.BNNGuide && window.BNNGuide.wireRef) window.BNNGuide.wireRef(pane)
    var cl = document.getElementById('helpCourseLink')
    if (cl) cl.addEventListener('click', function (ev) { ev.preventDefault(); openExternal(COURSE_URL) })
    var ml = document.getElementById('helpMailLink')
    if (ml) ml.addEventListener('click', function (ev) {
      ev.preventDefault()
      openExternal('mailto:info@mybapuji.com')
    })
  }

  // version.json से मिला course link — केवल https://mybapuji.com/ से शुरू हो तो मानो
  function setCourseUrl(u) {
    var s1 = String(u == null ? '' : u).trim()
    COURSE_URL = /^https:\/\/mybapuji\.com\//i.test(s1) ? s1 : ''
    refresh()
    return COURSE_URL
  }

  // खिड़की खुली हो तो मौजूदा विषय फिर दिखाओ (link बाद में आया हो तो भी दिख जाए)
  function refresh() {
    if (!modal || modal.hidden) return
    var on = document.querySelector('#helpList .helpTopic.on')
    if (on && on.id === 'helpT_marg') return          // पढ़ते समय पन्ना वापस शुरू में न जाए
    show(on ? +on.dataset.i : 0)
  }

  // Tab/Shift+Tab खिड़की के अंदर ही घूमें
  function focusables() {
    if (!modal) return []
    var all = modal.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    var out = []
    for (var i = 0; i < all.length; i++) {
      var e = all[i]
      if (e.disabled) continue
      if (e.closest && e.closest('[hidden]')) continue   // छिपी चीज़ें नहीं
      out.push(e)
    }
    return out
  }

  function openHelp() {
    if (!modal) build()
    modal.hidden = false
    show(0)
    var first = document.getElementById('helpT_' + T[0].id)
    if (first) first.focus()
    document.body.classList.add('helpOpen')
  }

  // पहली बार के पाठ (swagat.js) से: मार्गदर्शिका का कोई भाग सीधे
  function openGuide(part) {
    openHelp()
    document.getElementById('helpT_marg').click()
    if (part) showMarg(part)
  }

  function closeHelp() {
    if (!modal) return
    closeZoom()
    modal.hidden = true
    document.body.classList.remove('helpOpen')
    var b = document.getElementById('btnHelp')
    if (b) b.focus()
  }

  document.addEventListener('keydown', function (ev) {
    if (!modal || modal.hidden) return
    if (ev.key === 'Escape') { ev.preventDefault(); if (!closeZoom()) closeHelp(); return }
    if (ev.key === 'Tab') {
      var f = focusables()
      if (!f.length) return
      var first = f[0], last = f[f.length - 1]
      var cur = document.activeElement
      if (!modal.contains(cur)) { ev.preventDefault(); first.focus(); return }
      if (ev.shiftKey && cur === first) { ev.preventDefault(); last.focus(); return }
      if (!ev.shiftKey && cur === last) { ev.preventDefault(); first.focus(); return }
    }
  })

  window.BNNHelp = {
    open: openHelp,
    openGuide: openGuide,
    close: closeHelp,
    topics: T,
    setCourseUrl: setCourseUrl,
    refresh: refresh,
    getCourseUrl: function () { return COURSE_URL }
  }
})()
