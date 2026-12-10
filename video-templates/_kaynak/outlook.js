/* Outlook (yeni Outlook / Outlook web, 2026) — yalnızca okuma bölmesindeki e-posta alanı */
window.CLIENT = (function () {
  const P = {
    reply: '<path d="M8 5 3.5 9.5 8 14"/><path d="M4 9.5h7.5a5 5 0 0 1 5 5V16"/>',
    replyAll: '<path d="M10 5 5.5 9.5 10 14"/><path d="M6.5 5 2 9.5 6.5 14"/><path d="M6 9.5h6.5a5 5 0 0 1 5 5V16"/>',
    forward: '<path d="m12 5 4.5 4.5L12 14"/><path d="M16 9.5H8.5a5 5 0 0 0-5 5V16"/>',
    emoji: '<circle cx="10" cy="10" r="7.25"/><path d="M7 11.8a3.6 3.6 0 0 0 6 0"/><g fill="currentColor" stroke="none"><circle cx="7.6" cy="8.3" r="1"/><circle cx="12.4" cy="8.3" r="1"/></g>',
    apps: '<rect x="3" y="3" width="14" height="14" rx="2.5"/><rect x="6" y="6" width="3" height="3" rx=".6"/><rect x="11" y="6" width="3" height="3" rx=".6"/><rect x="6" y="11" width="3" height="3" rx=".6"/><rect x="11" y="11" width="3" height="3" rx=".6"/>',
    more: '<g fill="currentColor" stroke="none"><circle cx="4.5" cy="10" r="1.3"/><circle cx="10" cy="10" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/></g>',
    diamond: '<path d="M10 3.2 16.8 10 10 16.8 3.2 10z"/><path d="M7 10l3-3 3 3-3 3z"/>',
    summary: '<path d="M5 2.8h6.5L15 6.3V12"/><path d="M5 2.8v14.4h6"/><path d="M7.5 7.5h4M7.5 10.5h4"/><path d="M15.3 13.2l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z" fill="currentColor"/>',
    mail: '<rect x="2.5" y="4.5" width="15" height="11" rx="2"/><path d="m3 6.5 7 4.75 7-4.75"/>',
    chat: '<path d="M3.5 4.5h13v9h-7l-4 3v-3h-2z"/>',
    calendar: '<rect x="3" y="3.5" width="14" height="13.5" rx="2"/><path d="M3 7.5h14"/>',
    chevD: '<path d="m6 8 4 4 4-4"/>',
  };
  const ic = (n, cls = "", size = 20) => `<svg class="o-i ${cls}" viewBox="0 0 20 20" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
  const teams = `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><rect x="2.5" y="5" width="9" height="10" rx="1.5" fill="#2f9f6f"/><path d="M5 8h4M7 8v5" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M13 7.5h3.2a1.3 1.3 0 0 1 1.3 1.3v3.4a2.8 2.8 0 0 1-4.5 2.2" fill="none" stroke="#1d6fd1" stroke-width="1.3"/><circle cx="15.3" cy="4.6" r="1.6" fill="#1d6fd1"/></svg>`;

  const AV = [["#f9e0e0", "#a4262c"], ["#dff6dd", "#0e700e"], ["#deecf9", "#0f548c"], ["#efe6f7", "#5c2e91"], ["#e9d7a9", "#5f4a1c"], ["#d7f0ef", "#00666d"], ["#fde7dc", "#8e3b0e"], ["#e9e9f4", "#3d3d8f"]];
  const avColor = (s) => AV[[...s].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AV.length];
  const initials = (n) => n.replace(/[^\p{L}\s]/gu, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || n[0];
  const avatar = (name, size = 40) => {
    const [bg, fg] = avColor(name);
    return `<span class="o-av" style="width:${size}px;height:${size}px;background:${bg};color:${fg};font-size:${Math.round(size * 0.36)}px">${initials(name).slice(0, size < 48 ? 1 : 2)}</span>`;
  };
  const fileIcon = (ext) => {
    const col = { html: "#c43e1c", zip: "#8a6d1f", pdf: "#d13438" }[ext] || "#0f6cbd";
    return `<svg viewBox="0 0 24 28" width="24" height="28" aria-hidden="true"><path d="M3 1h12l7 7v17a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z" fill="#fff" stroke="#c7c7c7"/><path d="M15 1v7h7" fill="none" stroke="#c7c7c7"/><rect x="0" y="14" width="18" height="9" rx="1.5" fill="${col}"/><text x="9" y="21" text-anchor="middle" font-size="6" font-family="Segoe UI,Arial" font-weight="700" fill="#fff">${ext.toUpperCase()}</text></svg>`;
  };

  function attachments(c) {
    const A = c.S.attachments;
    if (!A || !A.length) return "";
    return `<div class="o-att-list">${A.map((a) => {
      const name = c.val(a.name), ext = name.split(".").pop();
      return `<div class="o-att" data-flag="${a.flag || "attach"}">${fileIcon(ext)}<div><b>${name}</b><small>${a.size}</small></div>${ic("chevD", "", 16)}</div>`;
    }).join("")}</div>`;
  }

  function render(c) {
    const S = c.S, L = c.L;
    const name = c.val(S.from.name), email = c.val(S.from.email);

    const card = `<div class="o-card" id="o-card">
      <div class="o-card-top">${avatar(name, 64)}<div><div class="o-card-n">${name}</div><div class="o-card-e" id="o-card-mail">${email}</div></div></div>
      <div class="o-card-act"><span>${ic("mail")}${L("E-posta gönder", "Send email")}</span><span>${ic("chat")}${L("Sohbet", "Chat")}</span><span>${ic("calendar")}${L("Toplantı", "Meeting")}</span></div>
      <div class="o-card-sec"><div class="o-card-h">${L("İletişim bilgileri", "Contact information")}</div>
        <div class="o-card-l">${ic("mail")}<div><small>${L("E-posta", "Email")}</small>${email}</div></div>
      </div>
    </div>`;

    return `<div class="o-frame">
      <div class="o-subj"><h2>${c.val(S.subject)}</h2><span class="o-sum">${ic("summary", "", 16)}${L("Bu e-postayı özetle", "Summarize this email")}</span></div>
      <div class="o-msg">
        <div class="o-mh">
          ${avatar(name, 40)}
          <div class="o-mh-m">
            <div class="o-sender-wrap"><span class="o-sender" id="o-sender">${name}</span>${card}</div>
            <div class="o-to">${L("Alıcı:", "To:")} <span class="o-dot"></span><span>${c.persona.name} &lt;${c.persona.email}&gt;</span></div>
          </div>
          <div class="o-mh-r">
            <div class="o-acts">
              <span class="o-a">${ic("emoji", "blue")}</span>
              <span class="o-a t">${ic("reply", "purple")}${L("Yanıtla", "Reply")}</span>
              <span class="o-a t">${ic("replyAll", "purple")}${L("Tümünü Yanıtla", "Reply all")}</span>
              <span class="o-a t">${ic("forward", "blue")}${L("İlet", "Forward")}</span>
              <i class="o-div"></i>
              <span class="o-a">${teams}</span>
              <span class="o-a">${ic("diamond", "blue")}</span>
              <i class="o-div"></i>
              <span class="o-a">${ic("apps", "blue")}</span>
              <i class="o-div"></i>
              <span class="o-a">${ic("more")}</span>
            </div>
            <div class="o-date">${c.outlookDate}</div>
          </div>
        </div>
        ${attachments(c)}
        <div class="mail-body o-body">${S.body(c)}</div>
        <div class="o-reply"><span class="o-rb">${ic("reply", "purple")}${L("Yanıtla", "Reply")}</span><span class="o-rb">${ic("forward", "blue")}${L("İlet", "Forward")}</span></div>
      </div>
    </div>`;
  }

  let card;
  function after() {
    card = document.getElementById("o-card");
    document.getElementById("o-sender").addEventListener("click", () => card.classList.toggle("open"));
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".o-sender-wrap")) card.classList.remove("open");
    });
  }

  return {
    name: "outlook",
    domain: "purunity.co",
    userFormat: "flast",
    fakeDomain: "purunlty.co",
    render,
    after,
    senderEl: () => {
      card.classList.add("open");
      return document.getElementById("o-card-mail");
    },
    senderAnchor: () => card,
    closeSender: () => card && card.classList.remove("open"),
  };
})();
