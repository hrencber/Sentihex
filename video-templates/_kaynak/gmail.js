/* Gmail (web, 2026) — yalnızca açık e-posta alanı (konu, gönderen, alıcı, gövde, yanıt düğmeleri) */
window.CLIENT = (function () {
  const ms = (n, cls = "") => `<span class="ms ${cls}">${n}</span>`;
  const ib = (n) => `<span class="g-ib">${ms(n)}</span>`;
  const person = `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#a8c7fa"/><circle cx="20" cy="15.5" r="6.5" fill="#4a7fd6" opacity=".9"/><path d="M7.5 32.5c2.2-5.4 7-8.2 12.5-8.2s10.3 2.8 12.5 8.2A19.9 19.9 0 0 1 20 40a19.9 19.9 0 0 1-12.5-7.5z" fill="#4a7fd6" opacity=".9"/></svg>`;
  const fileIcon = (ext) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="${ext === "zip" ? "#9e9e9e" : "#5f6368"}"/><path d="M14 2l5 5h-5z" fill="#c4c7c5"/><text x="11.5" y="17" text-anchor="middle" font-size="5.2" font-family="Arial" font-weight="700" fill="#fff">${ext.toUpperCase()}</text></svg>`;

  function attachments(c) {
    const A = c.S.attachments;
    if (!A || !A.length) return "";
    const L = c.L;
    return `<div class="g-att">
      <div class="g-att-h">${A.length === 1 ? L("Tek ek", "One attachment") : L(`${A.length} ek`, `${A.length} attachments`)} &nbsp;•&nbsp; ${L("Gmail tarafından tarandı", "Scanned by Gmail")} ${ms("info", "sm")}</div>
      <div class="g-att-list">${A.map((a) => {
        const name = c.val(a.name), ext = name.split(".").pop();
        return `<div class="g-att-card" data-flag="${a.flag || "attach"}">
          <div class="g-att-prev">${ext === "html" ? "&lt;/&gt;" : ext.toUpperCase()}</div>
          <div class="g-att-name">${fileIcon(ext)}<span>${name}</span></div>
        </div>`;
      }).join("")}</div>
    </div>`;
  }

  function render(c) {
    const S = c.S, L = c.L;
    const name = c.val(S.from.name), email = c.val(S.from.email);
    const av = S.from.avatar === "person"
      ? `<div class="g-av">${person}</div>`
      : `<div class="g-av" style="background:${S.from.color}">${name[0]}</div>`;
    const signed = c.val(S.signedBy);
    const details = `<div class="g-details">
      <table>
        <tr><td>${L("kimden:", "from:")}</td><td><b>${name}</b> &lt;${email}&gt;</td></tr>
        <tr><td>${L("alıcı:", "to:")}</td><td>${c.persona.name} &lt;${c.persona.email}&gt;</td></tr>
        <tr><td>${L("tarih:", "date:")}</td><td>${c.dateLong} ${c.timeShort}</td></tr>
        <tr><td>${L("konu:", "subject:")}</td><td>${c.val(S.subject)}</td></tr>
        <tr><td>${L("gönderen:", "mailed-by:")}</td><td>${c.val(S.mailedBy)}</td></tr>
        ${signed ? `<tr><td>${L("imzalayan:", "signed-by:")}</td><td>${signed}</td></tr>` : ""}
        <tr><td>${L("güvenlik:", "security:")}</td><td>${ms("lock", "sm")} ${L("Standart şifreleme (TLS)", "Standard encryption (TLS)")} <a class="g-a">${L("Daha fazla bilgi", "Learn more")}</a></td></tr>
      </table>
    </div>`;

    return `<div class="g-frame">
      <div class="g-subj">
        <h2>${c.val(S.subject)}</h2>
        <span class="g-chip">${L("Gelen Kutusu", "Inbox")}<span class="ms xs">close</span></span>
        <div class="g-subj-r">${ib("print")}${ib("open_in_new")}</div>
      </div>
      <div class="g-msg">
        ${av}
        <div class="g-msg-main">
          <div class="g-from">
            <div class="g-from-l"><span class="g-name">${name}</span> <span class="g-addr" id="g-sender">&lt;${email}&gt;</span></div>
            <div class="g-from-r"><span class="g-date">${c.gmailDate}</span>${ib("star")}${ib("sentiment_satisfied")}${ib("reply")}${ib("more_vert")}</div>
          </div>
          <div class="g-to" id="g-to">${L("Alıcı:", "to")}&nbsp;${c.persona.name} &lt;${c.persona.email}&gt;${ms("arrow_drop_down")}${details}</div>
          <div class="mail-body g-body">${S.body(c)}</div>
          ${attachments(c)}
        </div>
      </div>
      <div class="g-actions">
        <span class="g-btn">${ms("reply")}${L("Yanıtla", "Reply")}</span>
        <span class="g-btn">${ms("forward")}${L("Yönlendir", "Forward")}</span>
        <span class="g-btn round">${ms("sentiment_satisfied")}</span>
      </div>
    </div>`;
  }

  function after() {
    // İkon fontu yüklenmeden (ör. çevrimdışı) ikon adları yazı olarak görünmesin
    if (document.fonts && !document.documentElement.classList.contains("ms-ready")) {
      document.fonts.load('20px "Material Symbols Outlined"', "inbox").then((f) => {
        if (f.length) document.documentElement.classList.add("ms-ready");
      });
    }
    const to = document.getElementById("g-to");
    to.addEventListener("click", (e) => {
      if (e.target.closest(".g-details")) return;
      to.classList.toggle("open");
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#g-to")) to.classList.remove("open");
    });
  }

  return {
    name: "gmail",
    domain: "waternet.com.tr",
    userFormat: "first.last",
    fakeDomain: "watemet.com.tr",
    render,
    after,
    senderEl: () => document.getElementById("g-sender"),
  };
})();
