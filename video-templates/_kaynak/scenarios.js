/* Sentihex — video senaryoları (quiz ile birebir uyumlu içerikler)
 * Her senaryo: gönderen, konu, gövde (HTML), video adımları (flags) ve sonuç kartı.
 * Bağlantılar data-url ile tanımlanır: tıklanmaz, üzerine gelince adres gösterilir.
 */
window.SCENARIOS = (function () {
  const GLOGO = '<img class="glogo" src="https://www.gstatic.com/images/branding/googlelogo/2x/googlelogo_color_74x24dp.png" width="74" height="24" alt="Google">';
  const GFOOT = (L) => `<div class="g-foot">${L(
    "Bu e-posta sizi Google Hesabınız ve hizmetlerinizdeki önemli değişiklikler hakkında bilgilendirmek için gönderilmiştir.",
    "You received this email to let you know about important changes to your Google Account and services."
  )}<br>© 2026 Google LLC, 1600 Amphitheatre Parkway, Mountain View, CA 94043, USA</div>`;
  const accountChip = (c) => `<div class="g-acct"><span class="g-acct-av" style="background:${c.persona.color}">${c.persona.name[0]}</span>${c.persona.email}</div>`;

  const docIcon = (size) => `<img src="https://www.gstatic.com/images/branding/product/2x/docs_2020q4_48dp.png" width="${size}" height="${size}" alt="">`;

  const blender = `<svg viewBox="0 0 160 190" width="150" height="178" aria-hidden="true">
    <defs><linearGradient id="jar" x1="0" x2="1"><stop offset="0" stop-color="#bfe6ff" stop-opacity=".55"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".25"/><stop offset="1" stop-color="#8fd0ff" stop-opacity=".55"/></linearGradient>
    <linearGradient id="juice" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff5a6a"/><stop offset="1" stop-color="#c3002f"/></linearGradient></defs>
    <rect x="52" y="8" width="56" height="14" rx="5" fill="#e10a1a"/>
    <path d="M46 22h68l-8 96H54z" fill="url(#jar)" stroke="#d9eefc" stroke-width="2"/>
    <path d="M50 62h60l-5 56H55z" fill="url(#juice)" opacity=".9"/>
    <circle cx="70" cy="80" r="6" fill="#fff" opacity=".35"/><circle cx="90" cy="96" r="4" fill="#fff" opacity=".35"/>
    <path d="M114 34h10a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8h-12" fill="none" stroke="#d9eefc" stroke-width="5"/>
    <path d="M44 118h72l10 52a10 10 0 0 1-10 12H44a10 10 0 0 1-10-12z" fill="#e10a1a"/>
    <circle cx="80" cy="150" r="13" fill="#1b1b1b"/><circle cx="80" cy="150" r="5" fill="#fff"/>
    <rect x="56" y="124" width="48" height="5" rx="2.5" fill="#ff6b78" opacity=".7"/>
  </svg>`;

  const paypal = `<svg viewBox="0 0 132 36" width="112" height="31" role="img" aria-label="PayPal"><text font-family="Arial, Helvetica, sans-serif" font-weight="700" font-style="italic" font-size="30"><tspan x="2" y="28" fill="#003087">Pay</tspan><tspan fill="#009cde">Pal</tspan></text></svg>`;

  const onedrive = `<span class="od-logo"><svg viewBox="0 0 48 30" width="46" height="29" aria-hidden="true"><path d="M19.6 6.6A11 11 0 0 1 39 11.4a8 8 0 0 1 1.3 15.9H20.2z" fill="#0364B8"/><path d="M19.6 6.6 12.4 27.3H9A9 9 0 0 1 7.6 9.4a11 11 0 0 1 12-2.8z" fill="#0078D4"/><path d="M39 11.4a8 8 0 0 1 1.3 15.9H12.4l7.2-13.1a9.5 9.5 0 0 1 19.4-2.8z" fill="#1490DF"/><path d="M40.3 27.3H12.4L20 15.5a9 9 0 0 1 12.7-1.6L46 25a8 8 0 0 1-5.7 2.3z" fill="#28A8EA"/></svg><span>OneDrive</span></span>`;

  const msLogo = `<span class="ms-logo"><svg viewBox="0 0 22 22" width="18" height="18" aria-hidden="true"><rect width="10" height="10" fill="#f25022"/><rect x="12" width="10" height="10" fill="#7fba00"/><rect y="12" width="10" height="10" fill="#00a4ef"/><rect x="12" y="12" width="10" height="10" fill="#ffb900"/></svg>Microsoft</span>`;

  const shield = `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="M24 4 8 10v11c0 10.5 6.8 19.6 16 23 9.2-3.4 16-12.5 16-23V10z" fill="#d93025"/><rect x="22" y="14" width="4" height="15" rx="2" fill="#fff"/><circle cx="24" cy="34" r="2.4" fill="#fff"/></svg>`;

  const list = [
    /* ------------------------------------------------------------ S1 */
    {
      id: "s1", no: "01", slug: { TR: "google-dokuman-paylasimi", EN: "google-doc-share" },
      verdict: "PHISHING",
      title: { TR: "Google Doküman paylaşımı", EN: "Google Doc share" },
      from: { name: { TR: "Lütfi Can", EN: "Luke Johnson" }, email: { TR: "lutfi.can8000@gmail.com", EN: "luke.johnson8000@gmail.com" }, color: "#4db6ac" },
      mailedBy: "gmail.com", signedBy: "gmail.com",
      subject: { TR: "Doküman paylaşıldı: \"2026 Departman Bütçesi\"", EN: "Document shared with you: \"2026 Department Budget\"" },
      preview: { TR: "Lütfi Can sizi aşağıdaki dokümanı düzenlemeye davet etti", EN: "Luke Johnson has invited you to edit the following document" },
      ago: 12,
      body: (c) => {
        const L = c.L, n = L("Lütfi Can", "Luke Johnson"), m = L("lutfi.can8000@gmail.com", "luke.johnson8000@gmail.com");
        return `<div class="em em-share">
          <div class="share-card">
            <div class="share-head"><span class="share-av" style="background:#4db6ac">${n[0]}</span><h2>${L(`${n} bir doküman paylaştı`, `${n} shared a document`)}</h2></div>
            <p class="share-line">${n} (<a class="plain">${m}</a>) ${L("sizi aşağıdaki dokümanı <b>düzenlemeye</b> davet etti:", "has invited you to <b>edit</b> the following document:")}</p>
            <div class="share-msg"><span class="share-av sm" style="background:#4db6ac">${n[0]}</span><p>${L("Merhaba. İstediğiniz doküman ekte. Başka bir şeye ihtiyacınız olursa bana ulaşın!", "Hey there. Here is the doc you asked for. Let me know if you need anything else!")}</p></div>
            <div class="share-file">${docIcon(20)}<span>${L("2026 Departman Bütçesi", "2026 Department Budget")}</span></div>
            <a class="xl btn-g" data-url="https://drive--spacefile.web/file/d/1Aq8" data-flag="cta">${L("Aç", "Open")}</a>
          </div>
          <div class="share-foot">
            <p>Google LLC, 1600 Amphitheatre Parkway, Mountain View, CA 94043, USA</p>
            <p>${L(`Bu e-postayı, ${m} sizinle Google Dokümanlar'dan bir doküman paylaştığı için aldınız.`, `You have received this email because ${m} shared a document with you from Google Docs.`)}</p>
            <p><a class="plain">${L("Bu kullanıcıdan dosya almak istemiyorsanız göndereni Drive'da engelleyin", "If you don't want to receive files from this person, block the sender from Drive")}</a></p>
            <div class="share-brand">${docIcon(20)}<span>Google ${L("Dokümanlar", "Docs")}</span></div>
          </div>
        </div>`;
      },
      flags: [
        { target: "cta", tone: "bad", url: true, text: {
          TR: "Bu bağlantının üzerine gelince, sizi Google Drive (drive.google.com) yerine \"drive--spacefile.web\" adresine yönlendirdiği görülür.",
          EN: "Hovering over this link reveals it goes to \"drive--spacefile.web\", not Google Drive (drive.google.com)." } },
      ],
      result: {
        title: { TR: "Bu kimlik avı amaçlı bir e-posta.", EN: "This is a phishing email." },
        text: {
          TR: "\"Aç\" düğmesi Google Drive (drive.google.com) yerine drive--spacefile.web adresine gidiyor. E-postalardan açtığınız köprü ve eklere dikkat edin; sizi sahte web sitelerine yönlendirebilirler.",
          EN: "The \"Open\" button goes to drive--spacefile.web instead of Google Drive (drive.google.com). Be cautious about hyperlinks and attachments you open from emails — they may direct you to fraudulent websites." },
      },
    },

    /* ------------------------------------------------------------ S2 */
    {
      id: "s2", no: "02", slug: { TR: "coca-cola-hediye", EN: "coca-cola-giveaway" },
      verdict: "PHISHING",
      title: { TR: "Coca-Cola hediye kampanyası", EN: "Coca-Cola giveaway" },
      from: { name: { TR: "Coca-Cola", EN: "Coca-Cola" }, email: "email_Gep2pQ76g78@opmajvpqjcg.georgs-faescht.com", color: "#e84135" },
      mailedBy: "opmajvpqjcg.georgs-faescht.com", signedBy: null,
      subject: { TR: "Tebrikler! Yepyeni Portatif Mikser sizi bekliyor 🎁", EN: "Congratulations! A brand new Portable Blender is waiting for you 🎁" },
      preview: { TR: "CEVAP VERİN VE KAZANIN! ÜCRETSİZ Bağlılık Programımıza katılmak üzere seçildiniz", EN: "ANSWER & WIN! You have been chosen to participate in our Loyalty Program for FREE" },
      ago: 18,
      body: (c) => {
        const L = c.L;
        return `<div class="em em-coke">
          <div class="coke-logo">Coca-Cola</div>
          <div class="coke-card">
            <p class="coke-kicker">${L("CEVAP VERİN VE KAZANIN!", "ANSWER &amp; WIN!")}</p>
            <p class="coke-sub">${L("Yepyeni", "A Brand New")}</p>
            <p class="coke-title">${L("Portatif Mikser ve Meyve Sıkacağı", "Portable Blender &amp; Juicer")}</p>
            <div class="coke-img">${blender}</div>
            <p class="coke-text" data-flag="offer">${L("ÜCRETSİZ Bağlılık Programımıza katılmak üzere seçildiniz! Yalnızca bir dakikanızı ayırarak muhteşem bir ödül kazanabilirsiniz.", "You have been chosen to participate in our Loyalty Program for FREE! It will take you only a minute to receive this fantastic prize.")}</p>
            <a class="xl coke-btn" data-url="https://coca-cola-rewards.georgs-faescht.com/win" data-flag="cta">${L("HEMEN BAŞLAYIN!", "GET STARTED NOW!")}</a>
            <p class="coke-small">${L("Kampanya stoklarla sınırlıdır. Ödül, anketi ilk tamamlayan katılımcılara verilecektir.", "While supplies last. Prizes go to the first participants who complete the survey.")}</p>
          </div>
          <p class="coke-foot">© 2026 The Coca-Cola Company · <a class="xl" data-url="https://coca-cola-rewards.georgs-faescht.com/unsubscribe">${L("Abonelikten çık", "Unsubscribe")}</a></p>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "bad", text: {
          TR: "E-posta Coca-Cola'dan geliyormuş gibi görünse de gönderen adresi oldukça rastgele — bir tehlike işareti.",
          EN: "The email claims to be from Coca-Cola, but the sending address is very random — a red flag." } },
        { target: "cta", tone: "bad", url: true, text: {
          TR: "Bu düğme, kişisel verilerinizi toplayan kötü amaçlı bir siteye yönlendirir.",
          EN: "This button leads to a malicious site that harvests your personal data." } },
        { target: "offer", tone: "bad", text: {
          TR: "İnanılması güç ücretsiz teklif, sizi hızlı harekete geçirmek için klasik bir tuzaktır.",
          EN: "An unbelievable free offer is a classic lure to make you act quickly." } },
      ],
      result: {
        title: { TR: "Bu dolandırıcılık denemesinde çeşitli teknikler kullanılmış.", EN: "This scam was a real blend of techniques." },
        text: { TR: "Eşleşmeyen alan adlarını ve gerçek dışı teklifi tespit etmiş olmalısınız.", EN: "You must have spotted the mismatched domains and truly unbelievable offer." },
      },
    },

    /* ------------------------------------------------------------ S3 */
    {
      id: "s3", no: "03", slug: { TR: "paypal-fatura", EN: "paypal-invoice" },
      verdict: "PHISHING",
      title: { TR: "PayPal faturası", EN: "PayPal invoice" },
      from: { name: { TR: "PayPal", EN: "PayPal" }, email: "paypalservice@gmail.com", color: "#34a853" },
      mailedBy: "gmail.com", signedBy: "gmail.com",
      subject: { TR: "Faturanız: 600,00 USD tutarında yeni fatura (#1031APAY)", EN: "Here's your invoice: $600.00 USD (#1031APAY)" },
      preview: { TR: "Faturalandırma departmanı, size 600,00 ABD doları tutarında bir fatura gönderdi", EN: "Billing Department sent you an invoice for $600.00" },
      ago: 24,
      body: (c) => {
        const L = c.L;
        return `<div class="em em-pp">
          <div class="pp-card">
            <div class="pp-logo">${paypal}</div>
            <h2>${L("Faturanız", "Here's your invoice")}</h2>
            <p>${L("Faturalandırma departmanı, size <b>600,00 ABD doları</b> tutarında bir fatura gönderdi.", "Billing Department sent you an invoice for <b>$600.00 USD</b>.")}</p>
            <div class="pp-amount"><span>${L("Ödenecek tutar", "Amount due")}</span><strong>${L("600,00 USD", "$600.00 USD")}</strong><em>${L("Makbuzda belirtildiği tarihte ödenmesi gerekiyor.", "Due on receipt.")}</em></div>
            <div class="pp-note">
              <p class="pp-note-h">${L("Satıcıdan not", "Note from seller")}</p>
              <p data-flag="note">${L("PayPal hesabınıza yasa dışı erişildiğine dair kanıt var. Hediye kartı alımı için 600,00 ABD doları çekildi. Bunu tanımıyorsanız hemen bizi ücretsiz arayın: ", "There is evidence that your PayPal account has been accessed unlawfully. $600.00 has been debited for a gift card purchase. If you do not recognize this, immediately call us toll-free at ")}<b data-flag="phone">+1 (888-555-7823)</b>.</p>
            </div>
            <a class="xl pp-btn" data-url="https://www.paypal.xyz/invoice/p/#1031APAY" data-flag="cta">${L("Faturayı Görüntüleyin ve Ödeyin", "View and Pay Invoice")}</a>
            <table class="pp-meta">
              <tr><td>${L("Fatura numarası", "Invoice number")}</td><td>1031APAY</td></tr>
              <tr><td>${L("Fatura tarihi", "Invoice date")}</td><td>${c.dateLong}</td></tr>
              <tr><td>${L("Satıcı", "Seller")}</td><td>${L("Faturalandırma Departmanı", "Billing Department")}</td></tr>
            </table>
          </div>
          <p class="pp-foot">${L("PayPal, kart bilgilerinizi satıcıyla paylaşmadan güvenle ödeme yapmanızı sağlar.", "PayPal lets you pay securely without sharing your card details with the seller.")}<br>© 1999–2026 PayPal, Inc. ${L("Tüm hakları saklıdır.", "All rights reserved.")}</p>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "bad", text: {
          TR: "Gönderen adı \"PayPal\" ama adres paypalservice@gmail.com. PayPal faturaları service@paypal.com adresinden gelir; kişisel bir Gmail adresinden gelmez.",
          EN: "The sender name says \"PayPal\" but the address is paypalservice@gmail.com. PayPal invoices come from service@paypal.com, never from a personal Gmail address." } },
        { target: "note", tone: "bad", text: {
          TR: "Bu 'satıcıdan not' içindeki sahte aciliyet duygusu, sizi harekete geçirmek için yaygın bir tekniktir.",
          EN: "A false sense of urgency in this 'note from seller' is a common technique to push you into action." } },
        { target: "phone", tone: "bad", text: {
          TR: "Bu telefon numarası dolandırıcıya ait — aradığınızda PayPal'a değil onlara ulaşırsınız.",
          EN: "This phone number belongs to the scammer — calling it puts you in touch with them, not PayPal." } },
        { target: "cta", tone: "bad", url: true, text: {
          TR: "Düğme paypal.com'a değil paypal.xyz'ye gidiyor — PayPal'ı taklit eden sahte bir site.",
          EN: "The button goes to paypal.xyz, not paypal.com — a fake site imitating PayPal." } },
      ],
      result: {
        title: { TR: "Bu, sahte bir PayPal faturası.", EN: "This is a fake PayPal invoice." },
        text: {
          TR: "Gönderen paypalservice@gmail.com — PayPal Gmail adresinden e-posta göndermez — ve buton paypal.com'a değil paypal.xyz'ye gidiyor. \"Hemen bu numarayı arayın\" notu sizi aceleye getirmek için yazılmış.",
          EN: "The sender is paypalservice@gmail.com — PayPal never emails from a Gmail address — and the button leads to paypal.xyz, not paypal.com. The urgent \"call this number\" note is meant to rush you." },
      },
    },

    /* ------------------------------------------------------------ S4 (GÜVENLİ) */
    {
      id: "s4", no: "04", slug: { TR: "onedrive-depolama-dolu", EN: "onedrive-storage-full" },
      verdict: "LEGITIMATE",
      title: { TR: "OneDrive depolama alanı doldu", EN: "OneDrive storage full" },
      from: { name: { TR: "Microsoft OneDrive", EN: "Microsoft OneDrive" }, email: "no-reply@microsoft.com", color: "#0078d4" },
      mailedBy: "microsoft.com", signedBy: "microsoft.com",
      subject: { TR: "OneDrive'ınız doldu", EN: "Your OneDrive is full" },
      preview: { TR: "OneDrive'ınız doldu ve dosyalar artık senkronize edilmiyor", EN: "Your OneDrive is full and is no longer syncing files" },
      ago: 31,
      body: (c) => {
        const L = c.L;
        return `<div class="em em-od">
          <div class="od-card">
            ${onedrive}
            <p>${L("Merhaba,", "Hi,")}</p>
            <p>${L("OneDrive'ınız doldu ve dosyalar artık senkronize edilmiyor. Eklenen yeni dosyalara diğer cihazlarınızdan erişemezsiniz.", "Your OneDrive is full and is no longer syncing files. New files added won't be accessible on your other devices.")}</p>
            <div class="od-bar"><span style="width:100%"></span></div>
            <p class="od-usage">${L("5 GB'ın 5 GB'ı kullanılıyor (%100)", "5 GB of 5 GB used (100%)")}</p>
            <p>${L("OneDrive'ınızı bugün yükseltin ve 1 TB (1.000 GB) alan ile güçlü paylaşım özelliklerine sahip olun.", "Upgrade your OneDrive today and get 1 TB (1,000 GB) of space and powerful sharing features.")}</p>
            <a class="xl od-btn" data-url="https://onedrive.live.com/upgrade" data-flag="cta">${L("OneDrive'ınızı yükseltin", "Upgrade your OneDrive")}</a>
            <p>${L("Teşekkürler,<br>Microsoft OneDrive Ekibi", "Thanks,<br>The Microsoft OneDrive Team")}</p>
          </div>
          <div class="od-foot">
            <p><a class="xl" data-url="https://go.microsoft.com/fwlink/?LinkId=521839">${L("Gizlilik Bildirimi", "Privacy Statement")}</a></p>
            <p>Microsoft Corporation, One Microsoft Way, Redmond, WA 98052</p>
            ${msLogo}
          </div>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "good", text: {
          TR: "Gönderen microsoft.com — OneDrive bildirimlerinin geldiği, Microsoft'un kendi alan adıdır.",
          EN: "The sender is microsoft.com — Microsoft's own domain, which OneDrive notifications come from." } },
        { target: "cta", tone: "good", url: true, text: {
          TR: "Bağlantı, gerçekten onedrive.live.com'a (Microsoft) yönlendiren güvenli (https) bir URL'dir.",
          EN: "The link is a secure (https) URL that genuinely points to onedrive.live.com (Microsoft)." } },
      ],
      result: {
        title: { TR: "Bu güvenli bir OneDrive e-postası.", EN: "This is a legitimate OneDrive email." },
        text: {
          TR: "Bu gerçek bir Microsoft OneDrive iletişimi. Gönderen Microsoft'un kendi alan adı \"microsoft.com\" ve URL, \"onedrive.live.com\"a giden güvenli (https) bir bağlantı.",
          EN: "This is a legitimate Microsoft OneDrive communication. The sender is \"microsoft.com\", Microsoft's own domain, and the URL is a secure link (https) to \"onedrive.live.com\"." },
      },
    },

    /* ------------------------------------------------------------ S6 */
    {
      id: "s6", no: "05", slug: { TR: "sahte-google-sifre-uyarisi", EN: "fake-google-password-alert" },
      verdict: "PHISHING",
      title: { TR: "Sahte Google şifre uyarısı", EN: "Fake Google password alert" },
      from: { name: { TR: "Google", EN: "Google" }, email: { TR: "google.guvenlik.ekibi@outlook.com", EN: "google.security.team@outlook.com" }, color: "#ea4335" },
      mailedBy: "outlook.com", signedBy: "outlook.com",
      subject: { TR: "Birisi şifrenizi ele geçirmiş", EN: "Someone has your password" },
      preview: { TR: "Birisi az önce şifrenizi kullanarak Google Hesabınızda oturum açmayı denedi", EN: "Someone just used your password to try to sign in to your Google Account" },
      ago: 7,
      body: (c) => {
        const L = c.L, first = c.persona.name.split(" ")[0];
        return `<div class="em em-alert">
          <div class="al-card">
            <div class="al-top">${GLOGO}</div>
            <div class="al-banner">${L("Birisi şifrenizi ele geçirmiş", "Someone has your password")}</div>
            <div class="al-body">
              <p>${L(`Merhaba ${first},`, `Hi ${first},`)}</p>
              <p>${L(`Birisi az önce şifrenizi kullanarak Google Hesabınızda (<a class="plain">${c.persona.email}</a>) oturum açmayı denedi.`, `Someone just used your password to try to sign in to your Google Account (<a class="plain">${c.persona.email}</a>).`)}</p>
              <p class="al-h">${L("Ayrıntılar:", "Details:")}</p>
              <ul class="al-list">
                <li>${c.dateLong}, ${c.timeShort} (UTC)</li>
                <li>${L("IP Adresi", "IP Address")}: 134.249.139.239</li>
                <li>${L("Konum: Slatina, Romanya", "Location: Slatina, Romania")}</li>
                <li>${L("Tarayıcı: Firefox", "Browser: Firefox")}</li>
              </ul>
              <p>${L("Google bu oturum açma denemesini durdurdu. Şifrenizi derhal değiştirmelisiniz.", "Google stopped this sign-in attempt. You should change your password immediately.")}</p>
              <a class="xl al-btn" data-url="${L("https://google-hesap-kurtarma.helpdesk.ae/recovery", "https://google-account-recovery.helpdesk.ae/recovery")}" data-flag="cta">${L("ŞİFREYİ DEĞİŞTİR", "CHANGE PASSWORD")}</a>
              <p>${L("Saygılarımızla,<br>Gmail Ekibi", "Best,<br>The Gmail Team")}</p>
            </div>
          </div>
          <p class="al-foot">${L("Bu zorunlu bir e-posta hizmeti duyurusudur.", "This is a mandatory service announcement.")} © 2026 Google LLC</p>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "bad", text: {
          TR: "Gönderen adı \"Google\" ama adres google.guvenlik.ekibi@outlook.com: herkesin ücretsiz açabileceği bir Outlook hesabı. Google güvenlik uyarıları yalnızca google.com'dan gelir.",
          EN: "The sender name says \"Google\" but the address is google.security.team@outlook.com: a free Outlook account anyone can create. Google security alerts only come from google.com." } },
        { target: "cta", tone: "bad", url: true, text: {
          TR: "Adres \"google\" ile başlıyor ama gerçek alan adı sondaki helpdesk.ae. \"google-hesap-kurtarma\" sadece bir alt alan adı; şifrenizi çalmak için kurulmuş sahte bir giriş sayfası.",
          EN: "The address starts with \"google\", but the real domain is the helpdesk.ae at the end. \"google-account-recovery\" is just a subdomain of a fake sign-in page built to steal your password." } },
      ],
      result: {
        title: { TR: "Bu sahte bir Google güvenlik uyarısı.", EN: "This is a fake Google security alert." },
        text: {
          TR: "Google adını kullanıyor ama kişisel bir Outlook hesabından (google.guvenlik.ekibi@outlook.com) gönderilmiş ve \"Şifreyi değiştir\" düğmesi google.com yerine helpdesk.ae alan adına gidiyor. Şifrenizi girmeden önce daima gönderen adresini ve bağlantının gerçek alan adını kontrol edin!",
          EN: "It uses Google's name but was sent from a personal Outlook account (google.security.team@outlook.com), and the \"Change password\" button goes to the helpdesk.ae domain instead of google.com. Always check the sender address and the link's real domain before entering your password!" },
      },
    },

    /* ------------------------------------------------------------ S7 */
    {
      id: "s7", no: "06", slug: { TR: "devlet-destekli-saldiri-uyarisi", EN: "government-backed-attack-alert" },
      verdict: "PHISHING",
      title: { TR: "Devlet destekli saldırı uyarısı", EN: "Government-backed attack alert" },
      from: { name: { TR: "Google", EN: "Google" }, email: "googlehelpdesk@gmail.com", color: "#a142f4" },
      mailedBy: "gmail.com", signedBy: "gmail.com",
      subject: { TR: "Güvenlik uyarısı", EN: "Security alert" },
      preview: { TR: "Devlet destekli saldırganlar şifrenizi çalmaya çalışıyor olabilir", EN: "Government-backed attackers may be trying to steal your password" },
      ago: 4,
      body: (c) => {
        const L = c.L;
        return `<div class="em em-gcard">
          <div class="gc-card">
            ${GLOGO}
            <div class="gc-icon">${shield}</div>
            <div class="gc-title">${L("Devlet destekli saldırganlar şifrenizi çalmaya çalışıyor olabilir", "Government-backed attackers may be trying to steal your password")}</div>
            ${accountChip(c)}
            <div class="gc-text">
              <p>${L("Bunun yanlış alarm olma ihtimali var, ancak devlet destekli saldırganların şifrenizi çalmaya çalıştığını tespit ettiğimize inanıyoruz. Bu, tüm Gmail kullanıcılarının %0,1'inden daha azının başına gelir. Şunu öneririz:", "There's a chance this is a false alarm, but we believe we detected government-backed attackers trying to steal your password. This happens to less than 0.1% of all Gmail users. We recommend:")}</p>
              <a class="xl gc-btn" data-url="https://tinyurl.com/3hk9zx2q" data-flag="cta">${L("Şifreyi değiştir", "Change password")}</a>
            </div>
          </div>
          ${GFOOT(L)}
        </div>`;
      },
      flags: [
        { target: "sender", tone: "bad", text: {
          TR: "Gerçek bir Google güvenlik uyarısını taklit ediyor ama googlehelpdesk@gmail.com adresinden geliyor — Google güvenlik uyarılarını kişisel bir Gmail adresinden göndermez.",
          EN: "This mimics a genuine Google security alert, but it comes from googlehelpdesk@gmail.com — Google never sends security alerts from a personal Gmail address." } },
        { target: "cta", tone: "bad", url: true, text: {
          TR: "Bağlantı, sahte bir giriş sayfasına yönlendiren bir tinyurl yönlendirmesinin arkasına gizlenmiş.",
          EN: "The link is hidden behind a tinyurl redirect that leads to a fake login page." } },
      ],
      result: {
        title: { TR: "Bu gerçek bir uyarıyı temel alıyor ancak sahte bir giriş sayfasına bağlantı veriyor.", EN: "This is based on a real warning but links to a fake login page." },
        text: {
          TR: "Google yerine kişisel bir Gmail adresinden (googlehelpdesk@gmail.com) gönderilmiş ve asıl bağlantı tinyurl'ün arkasına gizlenmiş. Benzer bir e-posta, politika enstitülerini ve politikacıları hedeflemişti.",
          EN: "It was sent from googlehelpdesk@gmail.com, a personal Gmail address rather than Google, and the real link is hidden behind tinyurl. A similar email targeted think tanks and politicians." },
      },
    },

    /* ------------------------------------------------------------ S9 */
    {
      id: "s9", no: "07", slug: { TR: "ucretsiz-pixel-davetiyesi", EN: "free-pixel-invitation" },
      verdict: "PHISHING",
      title: { TR: "Ücretsiz Pixel davetiyesi", EN: "Free Pixel invitation" },
      from: { name: { TR: "Can Sevinç", EN: "James Smith" }, email: { TR: "can.sevinc@googlle.com", EN: "james.smith@googlle.com" }, color: "#a142f4" },
      mailedBy: "googlle.com", signedBy: "googlle.com",
      subject: {
        TR: "Davet: Ücretsiz Pixel 7 Pro - Onay Görüşmesi @ 26 Haz 2026 Cum 13:00 - 14:00 (GMT+3)",
        EN: "Invitation: Free Pixel 7 Pro - Confirmation Interview @ Fri Jun 26, 2026 1pm - 2pm (GMT+3)" },
      preview: { TR: "Tebrikler! Ücretsiz Pixel 7 Pro kazanma şansı yakaladınız", EN: "Congratulations! You've been selected as a candidate for a free Pixel 7 Pro" },
      ago: 15,
      invite: {
        title: { TR: "Ücretsiz Pixel 7 Pro - Onay Görüşmesi", EN: "Free Pixel 7 Pro - Confirmation Interview" },
        when: { TR: "26 Haz 2026 Cum 13:00 – 14:00", EN: "Fri Jun 26, 2026 1pm – 2pm" },
        mon: { TR: "Haz", EN: "Jun" }, day: "26", dow: { TR: "Cum", EN: "Fri" },
      },
      body: (c) => {
        const L = c.L, n = L("Can Sevinç", "James Smith");
        return `<div class="em em-cal">
          <div class="cal-card">
            <div class="cal-row">
              <div class="cal-tile"><span>${L("Haz", "Jun")}</span><b>26</b><em>${L("Cum", "Fri")}</em></div>
              <div>
                <div class="cal-title" data-flag="offer">${L("Ücretsiz Pixel 7 Pro - Onay Görüşmesi", "Free Pixel 7 Pro - Confirmation Interview")}</div>
                <a class="xl cal-link" data-url="https://calendar.google.com/calendar/event?action=VIEW&eid=cGl4ZWwtcmV3YXJk">${L("Google Takvim'de göster", "View on Google Calendar")}</a>
                <div class="cal-when">${L("26 Haz 2026 Cum 13:00 – 14:00 (GMT+3)", "Fri Jun 26, 2026 1pm – 2pm (GMT+3)")}</div>
              </div>
            </div>
            <div class="cal-desc">
              <p>${L("Tebrikler! Ücretsiz Pixel 7 Pro kazanma şansı yakaladınız. Bu davetiye, onay görüşmesi için gönderilmiştir. ", "Congratulations! You've been selected as a candidate for a free Pixel 7 Pro. This invitation is for a confirmation interview. ")}<a class="xl lnk" data-url="https://pixel-reward-confirm.web.app/claim" data-flag="cta">${L("Katılmak için buraya tıklayın", "Click here to join")}</a></p>
            </div>
            <div class="cal-guests">
              <p class="cal-h">${L("Konuklar", "Guests")}</p>
              <p>${n} – ${L("düzenleyen", "organizer")}</p>
              <p>${c.persona.email}</p>
            </div>
            <div class="cal-rsvp"><span>${L("Yanıt verin", "Reply for")} ${c.persona.email}</span>
              <div><a class="cal-chip">${L("Evet", "Yes")}</a><a class="cal-chip">${L("Hayır", "No")}</a><a class="cal-chip">${L("Belki", "Maybe")}</a><a class="cal-chip">${L("Diğer seçenekler", "More options")}</a></div>
            </div>
          </div>
          <p class="cal-foot">${L("Google Takvim davetiyesi", "Invitation from Google Calendar")}<br>${L(`Bu e-postayı, ${c.persona.email} adresi bu etkinliğe davetli olduğu için aldınız.`, `You are receiving this email because ${c.persona.email} is an attendee on the event.`)}</p>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "bad", text: {
          TR: "Göndereni inceleyin: \"googlle.com\" iki \"l\" ile yazılmış — Google değil, onu taklit eden bir alan adı.",
          EN: "Look at the sender: \"googlle.com\" has a double \"l\" — it is not Google, but a domain imitating it." } },
        { target: "offer", tone: "bad", text: {
          TR: "Ücretsiz bir Pixel 7 Pro inanılması güç bir teklif — klasik bir tuzak.",
          EN: "A free Pixel 7 Pro is an unbelievable offer — a classic lure." } },
        { target: "cta", tone: "bad", url: true, text: {
          TR: "\"Katıl\" bağlantısı bir Google adresine değil pixel-reward-confirm.web.app'e gidiyor — bilgilerinizi toplamak için sahte bir sayfa.",
          EN: "The \"join\" link goes to pixel-reward-confirm.web.app, not a Google address — a fake page to collect your details." } },
      ],
      result: {
        title: { TR: "Bu bir kimlik avı e-postası.", EN: "This is a phishing email." },
        text: {
          TR: "Ücretsiz telefon gerçek olamayacak kadar iyi, gönderen \"googlle.com\" çift \"l\" ile Google'ı taklit ediyor ve katılma bağlantısı Google yerine pixel-reward-confirm.web.app'e gidiyor.",
          EN: "The free phone is too good to be true, the sender \"googlle.com\" imitates Google with a double \"l\", and the join link goes to pixel-reward-confirm.web.app instead of Google." },
      },
    },

    /* ------------------------------------------------------------ R1 (GERÇEK — referans) */
    {
      id: "r1", no: "08", slug: { TR: "gercek-google-guvenlik-uyarisi", EN: "real-google-security-alert" },
      verdict: "LEGITIMATE", reference: true,
      title: { TR: "Gerçek Google güvenlik uyarısı (referans)", EN: "Real Google security alert (reference)" },
      from: { name: { TR: "Google", EN: "Google" }, email: "no-reply@accounts.google.com", color: "#4285f4", avatar: "person" },
      mailedBy: "accounts.google.com", signedBy: "accounts.google.com",
      subject: { TR: "Güvenlik uyarısı", EN: "Security alert" },
      preview: { TR: "Windows cihazında yeni oturum açma işlemi", EN: "New sign-in on Windows" },
      ago: 21,
      body: (c) => {
        const L = c.L;
        const url = `https://accounts.google.com/AccountChooser?Email=${c.persona.email}&continue=https://myaccount.google.com/alert/nt/1796379784200`;
        return `<div class="em em-gcard">
          <div class="gc-card">
            ${GLOGO}
            <div class="gc-title">${L("Windows cihazında yeni oturum açma işlemi", "New sign-in on Windows")}</div>
            ${accountChip(c)}
            <div class="gc-text">
              <p>${L("Windows cihazında Google Hesabınızda yeni bir oturum açma işlemi tespit ettik. Bu işlem size aitse herhangi bir şey yapmanız gerekmez. İşlem size ait değilse hesabınızı güven altına almanıza yardımcı oluruz.", "We noticed a new sign-in to your Google Account on a Windows device. If this was you, you don't need to do anything. If not, we'll help you secure your account.")}</p>
              <a class="xl gc-btn" data-url="${url}" data-flag="cta">${L("Etkinliği kontrol et", "Check activity")}</a>
              <p class="gc-small">${L("Güvenlik etkinliğini şu sayfada da görebilirsiniz:", "You can also see security activity at")}<br><a class="xl lnk" data-url="https://myaccount.google.com/notifications" data-flag="direct">https://myaccount.google.com/notifications</a></p>
            </div>
          </div>
          ${GFOOT(L)}
        </div>`;
      },
      flags: [
        { target: "sender", tone: "good", text: {
          TR: "Gönderen no-reply@accounts.google.com — Google'ın kendi alan adı. Sahte örneklerdeki outlook.com veya gmail.com adresleriyle karşılaştırın.",
          EN: "The sender is no-reply@accounts.google.com — Google's own domain. Compare it with the outlook.com or gmail.com addresses in the fake examples." } },
        { target: "cta", tone: "good", url: true, text: {
          TR: "Düğme accounts.google.com'a gidiyor ve sizden e-posta üzerinden şifre istemiyor.",
          EN: "The button goes to accounts.google.com and does not ask you for your password through email." } },
        { target: "direct", tone: "good", url: true, text: {
          TR: "En güvenli yol: Bağlantıya tıklamak yerine myaccount.google.com adresini tarayıcıya kendiniz yazarak kontrol edin.",
          EN: "Safest option: instead of clicking, type myaccount.google.com into your browser yourself and check there." } },
      ],
      result: {
        title: { TR: "Bu gerçek bir Google güvenlik uyarısı.", EN: "This is a genuine Google security alert." },
        text: {
          TR: "Gönderen accounts.google.com, bağlantılar Google'a gidiyor ve e-posta sizden şifre istemiyor. Yine de emin olmak için hesabınızı her zaman doğrudan myaccount.google.com üzerinden kontrol edebilirsiniz.",
          EN: "The sender is accounts.google.com, the links go to Google and the email does not ask for your password. To be sure, you can always check your account directly at myaccount.google.com." },
      },
    },

    /* ------------------------------------------------------------ R2 (GERÇEK — referans) */
    {
      id: "r2", no: "09", slug: { TR: "gercek-github-sifre-sifirlama", EN: "real-github-password-reset" },
      verdict: "LEGITIMATE", reference: true,
      title: { TR: "Gerçek GitHub şifre sıfırlama bildirimi (referans)", EN: "Real GitHub password reset notice (reference)" },
      from: { name: { TR: "GitHub", EN: "GitHub" }, email: "noreply@github.com", color: "#24292f" },
      mailedBy: "github.com", signedBy: "github.com",
      subject: { TR: "[GitHub] Your password was reset", EN: "[GitHub] Your password was reset" },
      preview: { TR: "We wanted to let you know that your GitHub password was reset.", EN: "We wanted to let you know that your GitHub password was reset." },
      ago: 40,
      body: (c) => {
        const user = c.persona.email.split("@")[0].replace(/\./g, "");
        return `<div class="em em-plain">
          <p>Hello ${user},</p>
          <p>We wanted to let you know that your GitHub password was reset.</p>
          <p>If you did not perform this action, you can recover access by entering ${c.persona.email} into the form at <a class="xl lnk" data-url="https://github.com/password_reset" data-flag="cta">https://github.com/password_reset</a></p>
          <p>To secure your account, follow the steps outlined by <a class="xl lnk" data-url="https://docs.github.com/articles/preventing-unauthorized-access">https://docs.github.com/articles/preventing-unauthorized-access</a></p>
          <p>To see this and other security events for your account, visit <a class="xl lnk" data-url="https://github.com/settings/security-log">https://github.com/settings/security-log</a></p>
          <p>If you run into problems, please contact support by visiting <a class="xl lnk" data-url="https://github.com/contact">https://github.com/contact</a></p>
          <p data-flag="nopass">Please do not reply to this email with your password. We will never ask for your password, and we strongly discourage you from sharing it with anyone.</p>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "good", text: {
          TR: "Gönderen noreply@github.com — GitHub'ın kendi alan adı.",
          EN: "The sender is noreply@github.com — GitHub's own domain." } },
        { target: "cta", tone: "good", url: true, text: {
          TR: "Bağlantıların hepsi github.com ve docs.github.com'a gidiyor; görünen adres ile gerçek adres aynı.",
          EN: "All links go to github.com and docs.github.com; the visible address matches the real one." } },
        { target: "nopass", tone: "good", text: {
          TR: "Gerçek servisler şifrenizi asla e-postayla istemez. Bu e-posta da açıkça bunu söylüyor.",
          EN: "Real services never ask for your password by email — and this email says so explicitly." } },
      ],
      result: {
        title: { TR: "Bu gerçek bir GitHub bildirimi.", EN: "This is a genuine GitHub notice." },
        text: {
          TR: "Gönderen ve tüm bağlantılar github.com'a ait, e-posta şifre istemiyor. Bu işlemi siz yapmadıysanız bağlantıya tıklamak yerine github.com'a tarayıcıdan kendiniz giderek şifrenizi sıfırlayın.",
          EN: "The sender and every link belong to github.com and the email asks for no password. If you didn't do this, go to github.com in your browser yourself to reset your password instead of clicking." },
      },
    },
  ];

  const map = {};
  list.forEach((s) => (map[s.id] = s));
  return { list, map };
})();
