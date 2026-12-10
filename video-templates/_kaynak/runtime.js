/* Sentihex video şablonları — ortak çalışma zamanı
 * Kısayollar:  → / Boşluk = sonraki ipucu · ← = önceki · 0 / Esc = temiz görünüm
 *              L = TR/EN · ? = kısayol yardımı
 * URL parametreleri: ?step=2  ?name=Ad%20Soyad  ?email=ad@firma.com
 */
(function () {
  const params = new URLSearchParams(location.search);
  const S = window.SCENARIOS.map[window.SCENARIO_ID];
  const C = window.CLIENT;
  let lang = (params.get("lang") || window.DEFAULT_LANG || "TR").toUpperCase() === "EN" ? "EN" : "TR";
  let step = Math.max(0, parseInt(params.get("step") || "0", 10) || 0);

  const PERSONA = {
    TR: { first: "Ayşe", last: "Kaya" },
    EN: { first: "John", last: "Sparkman" },
  };
  // Şirket dile göre: Türkçe = waternet.com.tr (ad.soyad@), İngilizce = purunity.co (adın baş harfi + soyad@)
  const COMPANY = {
    TR: { domain: "waternet.com.tr", fake: "watemet.com.tr", userFormat: "first.last" },
    EN: { domain: "purunity.co", fake: "purunlty.co", userFormat: "flast" },
  };
  const ascii = (t) => t.toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").replace(/[^a-z0-9]/g, "");
  const userName = (p) => (COMPANY[lang].userFormat === "flast" ? ascii(p.first)[0] + ascii(p.last) : `${ascii(p.first)}.${ascii(p.last)}`);

  const TRM = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
  const TRML = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const TRD = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
  const TRDL = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
  const ENM = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const ENML = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const END = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const ENDL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const p2 = (n) => String(n).padStart(2, "0");

  function fmt(d, l) {
    const h12 = d.getHours() % 12 || 12, ap = d.getHours() < 12 ? "AM" : "PM";
    return {
      time: l === "TR" ? `${p2(d.getHours())}:${p2(d.getMinutes())}` : `${h12}:${p2(d.getMinutes())} ${ap}`,
      outlook: l === "TR"
        ? `${TRD[d.getDay()]} ${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`
        : `${END[d.getDay()]} ${p2(d.getDate())}-${ENM[d.getMonth()]}-${String(d.getFullYear()).slice(2)} ${p2(h12)}:${p2(d.getMinutes())} ${ap}`,
      long: l === "TR"
        ? `${d.getDate()} ${TRML[d.getMonth()]} ${d.getFullYear()} ${TRDL[d.getDay()]}`
        : `${ENDL[d.getDay()]}, ${ENML[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`,
      shortDate: l === "TR" ? `${d.getDate()} ${TRM[d.getMonth()]}` : `${ENM[d.getMonth()]} ${d.getDate()}`,
    };
  }

  function ago(min, l) {
    if (min < 60) return l === "TR" ? `${min} dakika önce` : `${min} minute${min === 1 ? "" : "s"} ago`;
    const h = Math.floor(min / 60);
    return l === "TR" ? `${h} saat önce` : `${h} hour${h === 1 ? "" : "s"} ago`;
  }

  function ctx() {
    const base = PERSONA[lang];
    const persona = {
      name: params.get("name") || `${base.first} ${base.last}`,
      email: params.get("email") || `${userName(base)}@${COMPANY[lang].domain}`,
      color: "#8e24aa",
    };
    const L = (tr, en) => (lang === "EN" ? en : tr);
    const now = new Date();
    const recv = new Date(now.getTime() - S.ago * 60000);
    const f = fmt(recv, lang);
    const company = COMPANY[lang];
    const pick = (o) => (o && typeof o === "object" && "TR" in o ? o[lang] : o);
    const out = {
      lang, L, persona, S, now, recv, company, pick,
      // metin/fonksiyon/çift dilli nesne → o dildeki değer; {domain} ve {fake} yer tutucuları doldurulur
      val: (x) => fill(typeof x === "function" ? x(out) : pick(x)),
      timeShort: f.time, dateLong: f.long, outlookDate: f.outlook,
      gmailDate: `${f.time} (${ago(S.ago, lang)})`,
      fmt: (d) => fmt(d, lang), ago: (m) => ago(m, lang),
      client: C.name,
    };
    return out;
  }
  function fill(t) {
    return typeof t === "string" ? t.replace(/\{domain\}/g, COMPANY[lang].domain).replace(/\{fake\}/g, COMPANY[lang].fake) : t;
  }

  /* ------------------------------------------------ çizim */
  const root = document.getElementById("app");
  const layer = document.createElement("div");
  layer.id = "sh-layer";
  document.body.appendChild(layer);

  const bubble = document.createElement("div");
  bubble.id = "sh-url";
  document.body.appendChild(bubble);

  let c;
  function render() {
    c = ctx();
    document.documentElement.lang = lang.toLowerCase();
    document.title = c.val(S.subject);
    root.innerHTML = C.render(c);
    if (C.after) C.after(c);
    applyStep(false);
  }

  /* ------------------------------------------------ bağlantı önizleme (tarayıcı durum balonu) */
  let pinnedUrl = null;
  function showUrl(u) {
    if (!u) { bubble.classList.remove("on"); return; }
    bubble.textContent = u;
    bubble.classList.add("on");
  }
  document.addEventListener("mouseover", (e) => {
    const a = e.target.closest("[data-url]");
    if (a) showUrl(a.getAttribute("data-url"));
  });
  document.addEventListener("mouseout", (e) => {
    const a = e.target.closest("[data-url]");
    if (a && !(e.relatedTarget && a.contains(e.relatedTarget))) showUrl(pinnedUrl);
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-url], a")) e.preventDefault();
  });

  /* ------------------------------------------------ adımlar (ipuçları) */
  const T = {
    TR: { bad: "Tehlike işareti", good: "Güven işareti", phishing: "Kimlik avı", legit: "Güvenli",
      help: "Kısayollar", next: "Sonraki ipucu", prev: "Önceki ipucu", reset: "Temiz görünüm", lang: "Dil (TR/EN)", toggle: "Bu yardımı aç/kapat" },
    EN: { bad: "Red flag", good: "Good sign", phishing: "Phishing", legit: "Legitimate",
      help: "Shortcuts", next: "Next tip", prev: "Previous tip", reset: "Clean view", lang: "Language (TR/EN)", toggle: "Toggle this help" },
  };
  const total = () => S.flags.length + 1;
  let flagged = null, callout = null, raf = 0;

  function clearFlag() {
    if (flagged) flagged.classList.remove("sh-flag", "sh-bad", "sh-good", "sh-fill");
    flagged = null;
    if (callout) callout.remove();
    callout = null;
    cancelAnimationFrame(raf);
    pinnedUrl = null;
    showUrl(null);
    if (C.closeSender) C.closeSender();
    const v = document.getElementById("sh-verdict");
    if (v) v.remove();
  }

  function applyStep(scroll = true) {
    clearFlag();
    if (step <= 0) return;
    if (step > S.flags.length) return showVerdict();
    const f = S.flags[step - 1];
    const el = f.target === "sender" ? C.senderEl(true) : root.querySelector(`[data-flag="${f.target}"]`);
    if (!el) return;
    flagged = el;
    const bg = getComputedStyle(el).backgroundColor;
    const transparent = bg === "rgba(0, 0, 0, 0)" || bg === "transparent";
    el.classList.add("sh-flag", f.tone === "good" ? "sh-good" : "sh-bad");
    if (transparent && !el.classList.contains("xl")) el.classList.add("sh-fill");
    if (f.url && el.getAttribute("data-url")) { pinnedUrl = el.getAttribute("data-url"); showUrl(pinnedUrl); }
    if (scroll) el.scrollIntoView({ block: "center", behavior: "smooth" });

    callout = document.createElement("div");
    callout.className = `sh-callout ${f.tone === "good" ? "good" : "bad"}`;
    callout.innerHTML = `<div class="sh-c-top"><span class="sh-c-tag">${f.tone === "good" ? "✓" : "!"} ${T[lang][f.tone === "good" ? "good" : "bad"]}</span><span class="sh-c-n">${step}/${S.flags.length}</span></div><p>${fill(f.text[lang])}</p><i class="sh-arrow"></i>`;
    layer.appendChild(callout);
    // Açıklama kutusu, hedefin içinde bulunduğu açılır kartın (ör. Outlook kişi kartı) üstüne binmesin
    const anchor = f.target === "sender" && C.senderAnchor ? C.senderAnchor() : el;
    const place = () => {
      if (!callout || !flagged) return;
      const r = anchor.getBoundingClientRect();
      const cw = callout.offsetWidth, ch = callout.offsetHeight;
      const vw = innerWidth, vh = innerHeight;
      let below = r.bottom + 14 + ch < vh - 40 || r.top - 14 - ch < 10;
      let top = below ? r.bottom + 14 : r.top - 14 - ch;
      let left = Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), vw - cw - 12);
      callout.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
      callout.classList.toggle("above", !below);
      const arrowX = Math.min(Math.max(18, r.left + r.width / 2 - left), cw - 18);
      callout.style.setProperty("--ax", `${arrowX}px`);
      raf = requestAnimationFrame(place);
    };
    place();
  }

  function showVerdict() {
    const phish = S.verdict === "PHISHING";
    const v = document.createElement("div");
    v.id = "sh-verdict";
    v.innerHTML = `<div class="sh-v-card ${phish ? "bad" : "good"}">
      <div class="sh-v-icon">${phish
        ? '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M12 3 2 20h20z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.2" fill="currentColor"/></svg>'
        : '<svg viewBox="0 0 24 24" width="34" height="34"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</div>
      <span class="sh-v-chip">${phish ? T[lang].phishing : T[lang].legit}</span>
      <h2>${fill(S.result.title[lang])}</h2>
      <p>${fill(S.result.text[lang])}</p>
    </div>`;
    document.body.appendChild(v);
    requestAnimationFrame(() => v.classList.add("on"));
  }

  /* ------------------------------------------------ yardım */
  function toggleHelp() {
    let h = document.getElementById("sh-help");
    if (h) return h.remove();
    h = document.createElement("div");
    h.id = "sh-help";
    const t = T[lang];
    h.innerHTML = `<b>${t.help}</b><dl><dt>→ / Space</dt><dd>${t.next}</dd><dt>←</dt><dd>${t.prev}</dd><dt>0 / Esc</dt><dd>${t.reset}</dd><dt>L</dt><dd>${t.lang}</dd><dt>?</dt><dd>${t.toggle}</dd></dl>`;
    document.body.appendChild(h);
  }

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === "ArrowRight" || k === " " || k === "PageDown") { e.preventDefault(); if (step < total()) { step++; applyStep(); } }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); if (step > 0) { step--; applyStep(); } }
    else if (k === "0" || k === "Escape") { step = 0; applyStep(); const h = document.getElementById("sh-help"); if (h) h.remove(); }
    else if (k === "l" || k === "L") { lang = lang === "TR" ? "EN" : "TR"; const h = document.getElementById("sh-help"); if (h) h.remove(); render(); }
    else if (k === "?" || k === "h" || k === "H") toggleHelp();
  });

  window.SH = { get ctx() { return c; } };
  render();
})();
