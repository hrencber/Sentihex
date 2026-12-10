/* Sentihex — yeni video senaryoları (10–15). scenarios.js'ten sonra yüklenir. */
(function () {
  const msLogo = `<span class="ms-logo"><svg viewBox="0 0 22 22" width="20" height="20" aria-hidden="true"><rect width="10" height="10" fill="#f25022"/><rect x="12" width="10" height="10" fill="#7fba00"/><rect y="12" width="10" height="10" fill="#00a4ef"/><rect x="12" y="12" width="10" height="10" fill="#ffb900"/></svg>Microsoft</span>`;
  const first = (c) => c.persona.name.split(" ")[0];

  const add = [
    /* ------------------------------------------------------------ 10: Microsoft 365 şifre süresi */
    {
      id: "n10", no: "10", slug: { TR: "microsoft-365-sifre-suresi", EN: "microsoft-365-password-expiry" },
      verdict: "PHISHING",
      title: { TR: "Microsoft 365 şifre süresi doluyor", EN: "Microsoft 365 password expiry" },
      from: { name: { TR: "Microsoft 365", EN: "Microsoft 365" }, email: "security@micros0ft-support.com", color: "#0078d4" },
      mailedBy: "micros0ft-support.com", signedBy: "micros0ft-support.com",
      subject: { TR: "İşlem gerekli: Şifrenizin süresi bugün doluyor", EN: "Action required: Your password expires today" },
      ago: 9,
      body: (c) => {
        const L = c.L;
        return `<div class="em em-od">
          <div class="od-card">
            <div style="margin-bottom:18px">${msLogo}</div>
            <p style="font-size:22px;font-weight:600;color:#1b1b1b;margin-bottom:14px">${L("Şifrenizin süresi doluyor", "Your password is expiring")}</p>
            <p>${L(`<b>${c.persona.email}</b> hesabınızın şifresinin süresi bugün saat 23:59'da dolacak.`, `The password for <b>${c.persona.email}</b> expires today at 11:59 PM.`)}</p>
            <p data-flag="threat">${L("Aynı şifreyi kullanmaya devam etmek için aşağıdaki düğmeye tıklayın. Aksi takdirde Outlook, Teams ve OneDrive erişiminiz kilitlenecek ve tüm e-postalarınız silinecektir.", "Click the button below to keep using your current password. Otherwise your Outlook, Teams and OneDrive access will be locked and all of your emails will be deleted.")}</p>
            <a class="xl od-btn" data-url="https://login.microsoftonline.com.account-verify.ru/common/oauth2/keep-password" data-flag="cta">${L("Mevcut şifreyi koru", "Keep current password")}</a>
            <p>${L("Teşekkürler,<br>Microsoft 365 Ekibi", "Thanks,<br>The Microsoft 365 Team")}</p>
          </div>
          <div class="od-foot"><p>Microsoft Corporation, One Microsoft Way, Redmond, WA 98052</p></div>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "bad", text: {
          TR: "Gönderen \"micros0ft-support.com\": \"o\" harfi yerine sıfır (0) kullanılmış. Microsoft'un gerçek alan adı microsoft.com'dur.",
          EN: "The sender is \"micros0ft-support.com\": a zero (0) replaces the letter \"o\". Microsoft's real domain is microsoft.com." } },
        { target: "threat", tone: "bad", text: {
          TR: "\"Hesabınız kilitlenecek, e-postalarınız silinecek\" tehdidi sizi düşünmeden tıklamaya zorlamak için yazılmış.",
          EN: "The threat that \"your account will be locked and your emails deleted\" is meant to make you click without thinking." } },
        { target: "cta", tone: "bad", url: true, text: {
          TR: "Adres login.microsoftonline.com ile başlıyor gibi görünse de gerçek alan adı sondaki \"account-verify.ru\". Microsoft'un adı sadece başa eklenmiş.",
          EN: "The address seems to start with login.microsoftonline.com, but the real domain is the \"account-verify.ru\" at the end. Microsoft's name was just added to the front." } },
      ],
      result: {
        title: { TR: "Bu sahte bir şifre süresi uyarısı.", EN: "This is a fake password expiry notice." },
        text: {
          TR: "Gönderen micros0ft-support.com (\"o\" yerine sıfır) ve bağlantı account-verify.ru'ya gidiyor. Şifre uyarısı aldığınızda bağlantıya tıklamayın; şifrenizi office.com üzerinden veya BT ekibinize danışarak değiştirin.",
          EN: "The sender is micros0ft-support.com (a zero instead of \"o\") and the link goes to account-verify.ru. When you get a password notice, don't click the link — change your password via office.com or check with your IT team." },
      },
    },

    /* ------------------------------------------------------------ 11: CEO dolandırıcılığı (hediye kartı) */
    {
      id: "n11", no: "11", slug: { TR: "genel-mudur-hediye-karti", EN: "ceo-gift-card-request" },
      verdict: "PHISHING",
      title: { TR: "Genel müdürden acil hediye kartı isteği", EN: "Urgent gift card request from the CEO" },
      from: { name: { TR: "Ahmet Yıldız", EN: "Michael Turner" }, email: { TR: "ahmet.yildiz.ofis@gmail.com", EN: "michael.turner.office@gmail.com" }, color: "#5c6bc0" },
      mailedBy: "gmail.com", signedBy: "gmail.com",
      subject: { TR: "Acil - kısa bir ricam var", EN: "Urgent - quick favor" },
      ago: 3,
      body: (c) => {
        const L = c.L;
        return `<div class="em em-plain">
          <p>${L(`Merhaba ${first(c)},`, `Hi ${first(c)},`)}</p>
          <p>${L("Şu an bir toplantıdayım, telefonla konuşamıyorum. Senden hemen halletmen gereken bir şey rica edeceğim.", "I'm in a meeting right now and can't talk on the phone. I need you to take care of something for me right away.")}</p>
          <p data-flag="ask">${L("Önemli müşterilerimize yılbaşı jesti olarak hediye kartı göndereceğiz. Bugün içinde 5 adet 1.000 TL'lik Google Play hediye kartı alıp kartların arkasındaki kodların fotoğrafını bu adrese gönderebilir misin? Masrafı yarın sana geri ödeyeceğim.", "We're sending gift cards to our key clients as a holiday gesture. Could you buy 5 Google Play gift cards worth $100 each today and send me photos of the codes on the back to this address? I'll pay you back tomorrow.")}</p>
          <p data-flag="secret">${L("Lütfen bu konuyu şimdilik kimseyle paylaşma, sürpriz olacak.", "Please keep this between us for now — it's a surprise.")}</p>
          <p>${L("Ahmet Yıldız<br>Genel Müdür<br><br>iPhone'umdan gönderildi", "Michael Turner<br>Chief Executive Officer<br><br>Sent from my iPhone")}</p>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "bad", text: {
          TR: "Ad genel müdürünüze ait ama adres kişisel bir Gmail hesabı. Yöneticiler şirket işlerini şirket e-posta adresinden yürütür.",
          EN: "The name is your CEO's, but the address is a personal Gmail account. Executives handle company business from their company email address." } },
        { target: "ask", tone: "bad", text: {
          TR: "Hediye kartı kodu istemek, dolandırıcıların en sevdiği yöntemdir: kodlar paraya anında çevrilir ve geri alınamaz.",
          EN: "Asking for gift card codes is a favorite scammer trick: the codes turn into cash instantly and can't be recovered." } },
        { target: "secret", tone: "bad", text: {
          TR: "Aciliyet ve \"kimseye söyleme\" ricası, isteği başkasına sorarak doğrulamanızı engellemek için yazılmış.",
          EN: "Urgency plus \"keep this between us\" is designed to stop you from checking the request with anyone else." } },
      ],
      result: {
        title: { TR: "Bu bir CEO dolandırıcılığı (iş e-postası ele geçirme).", EN: "This is CEO fraud (business email compromise)." },
        text: {
          TR: "Yöneticinizin adını kullanan kişisel bir Gmail adresi, acil ve gizli tutulması istenen bir hediye kartı talebi. Böyle bir istek geldiğinde e-postayı yanıtlamayın; yöneticinizi bildiğiniz bir numaradan veya Teams'ten arayarak doğrulayın.",
          EN: "A personal Gmail address using your executive's name, and an urgent, secret gift card request. When you get a request like this, don't reply — verify it by calling your executive on a number you know or via Teams." },
      },
    },

    /* ------------------------------------------------------------ 12: Kargo gümrük ücreti */
    {
      id: "n12", no: "12", slug: { TR: "kargo-gumruk-ucreti", EN: "parcel-customs-fee" },
      verdict: "PHISHING",
      title: { TR: "Kargo gümrük ücreti", EN: "Parcel customs fee" },
      from: { name: { TR: "DHL Express", EN: "DHL Express" }, email: { TR: "noreply@dhl-gumruk-teslimat.com", EN: "noreply@dhl-customs-delivery.com" }, color: "#d40511" },
      mailedBy: { TR: "dhl-gumruk-teslimat.com", EN: "dhl-customs-delivery.com" }, signedBy: null,
      subject: { TR: "Gönderiniz gümrükte bekliyor – ödeme gerekli (JD014600006281)", EN: "Your shipment is held at customs – payment required (JD014600006281)" },
      ago: 26,
      body: (c) => {
        const L = c.L, url = L("https://dhl-gumruk-teslimat.com/odeme?id=JD014600006281", "https://dhl-customs-delivery.com/pay?id=JD014600006281");
        return `<div class="em em-dhl">
          <div class="dhl-head"><span class="dhl-logo">DHL</span></div>
          <div class="dhl-body">
            <p data-flag="greet">${L("Sayın Müşterimiz,", "Dear Customer,")}</p>
            <p>${L("<b>JD014600006281</b> numaralı gönderiniz gümrükte bekletilmektedir. Teslimatın tamamlanabilmesi için gümrük ve işlem ücretinin ödenmesi gerekmektedir.", "Your shipment <b>JD014600006281</b> is being held at customs. To complete the delivery, the customs and handling fee must be paid.")}</p>
            <table class="dhl-tbl">
              <tr><td>${L("Gönderi numarası", "Waybill number")}</td><td>JD014600006281</td></tr>
              <tr><td>${L("Durum", "Status")}</td><td class="dhl-st">${L("Gümrükte bekliyor", "Held at customs")}</td></tr>
              <tr><td>${L("Ödenecek tutar", "Amount due")}</td><td><b>${L("24,90 TL", "$2.99")}</b></td></tr>
            </table>
            <p data-flag="fee">${L("Ödeme <b>48 saat</b> içinde yapılmazsa gönderiniz göndericiye iade edilecektir.", "If payment is not made within <b>48 hours</b>, your shipment will be returned to the sender.")}</p>
            <a class="xl dhl-btn" data-url="${url}" data-flag="cta">${L("Ödemeyi Yap", "Pay Now")}</a>
          </div>
          <p class="dhl-foot">© 2026 DHL International GmbH. ${L("Tüm hakları saklıdır.", "All rights reserved.")}</p>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "bad", text: {
          TR: "Gönderen \"dhl-gumruk-teslimat.com\". DHL'nin gerçek alan adı dhl.com'dur; markanın adı başka bir alan adına eklenmiş.",
          EN: "The sender is \"dhl-customs-delivery.com\". DHL's real domain is dhl.com; the brand name was added to a different domain." } },
        { target: "greet", tone: "bad", text: {
          TR: "\"Sayın Müşterimiz\" gibi genel bir hitap: gerçek kargo firması sizi adınızla tanır.",
          EN: "A generic greeting like \"Dear Customer\": a real courier knows your name." } },
        { target: "fee", tone: "bad", text: {
          TR: "Küçük bir tutar ve 48 saatlik süre sizi düşünmeden ödemeye itmek için seçilmiş. Asıl hedef kart bilgileriniz.",
          EN: "A small amount and a 48-hour deadline are chosen to push you to pay without thinking. The real target is your card details." } },
        { target: "cta", tone: "bad", url: true, text: {
          TR: "\"Ödemeyi Yap\" düğmesi dhl.com'a değil, kart bilgilerinizi toplayan sahte bir ödeme sayfasına gidiyor.",
          EN: "The \"Pay Now\" button goes to a fake payment page that collects your card details, not to dhl.com." } },
      ],
      result: {
        title: { TR: "Bu sahte bir kargo bildirimi.", EN: "This is a fake delivery notice." },
        text: {
          TR: "Alan adı DHL'ye ait değil, hitap genel ve küçük bir ücret için süre baskısı yapılıyor. Bir gönderiyi kontrol etmek istiyorsanız takip numarasını kargo firmasının resmi sitesine kendiniz girin.",
          EN: "The domain isn't DHL's, the greeting is generic and there's deadline pressure over a small fee. To check a shipment, type the tracking number into the courier's official website yourself." },
      },
    },

    /* ------------------------------------------------------------ 13: HTML ekli fatura */
    {
      id: "n13", no: "13", slug: { TR: "html-ekli-fatura", EN: "invoice-html-attachment" },
      verdict: "PHISHING",
      title: { TR: "HTML ekli fatura", EN: "Invoice with HTML attachment" },
      from: { name: { TR: "Muhasebe | Ege Tedarik", EN: "Accounts | Northwind Supply" }, email: { TR: "muhasebe@egetedarik-fatura.net", EN: "accounts@northwind-invoices.net" }, color: "#00897b" },
      mailedBy: { TR: "egetedarik-fatura.net", EN: "northwind-invoices.net" }, signedBy: null,
      subject: { TR: "Ödenmemiş fatura hatırlatması – FTR-2026-1147", EN: "Overdue invoice reminder – INV-2026-1147" },
      ago: 34,
      attachments: [{ name: { TR: "Fatura_FTR-2026-1147.html", EN: "Invoice_INV-2026-1147.html" }, size: "3 KB" }],
      body: (c) => {
        const L = c.L;
        return `<div class="em em-plain">
          <p>${L("Merhaba,", "Hello,")}</p>
          <p>${L("Ekte vadesi geçmiş faturanızı bulabilirsiniz.", "Please find your overdue invoice attached.")}</p>
          <p data-flag="login">${L("Faturayı görüntülemek için ekteki dosyayı açın ve <b>kurumsal e-posta hesabınızla oturum açın</b>.", "To view the invoice, open the attached file and <b>sign in with your company email account</b>.")}</p>
          <p data-flag="penalty">${L("Ödemenin bugün yapılmaması durumunda gecikme faizi uygulanacaktır.", "Late interest will be charged if payment is not made today.")}</p>
          <p>${L("Saygılarımızla,<br>Muhasebe Departmanı", "Kind regards,<br>Accounts Department")}</p>
        </div>`;
      },
      flags: [
        { target: "attach", tone: "bad", text: {
          TR: "Fatura PDF değil, .html dosyası. HTML ekler açıldığında tarayıcıda sahte bir giriş sayfası gösterebilir.",
          EN: "The invoice is an .html file, not a PDF. HTML attachments can open a fake sign-in page in your browser." } },
        { target: "login", tone: "bad", text: {
          TR: "Bir faturayı görmek için kurumsal hesabınızla oturum açmanız gerekmez. Bu, şifrenizi çalmak için kurulmuş bir tuzak.",
          EN: "You never need to sign in with your company account to view an invoice. This is a trap to steal your password." } },
        { target: "sender", tone: "bad", text: {
          TR: "Tanımadığınız bir tedarikçi ve \"-fatura.net\" ile biten bir alan adı. Kayıtlı tedarikçilerinizin adresleriyle karşılaştırın.",
          EN: "A supplier you don't know and a domain ending in \"-invoices.net\". Compare it with the addresses of your registered suppliers." } },
        { target: "penalty", tone: "bad", text: {
          TR: "\"Bugün ödenmezse faiz işler\" baskısı sizi ekleri incelemeden açmaya yöneltmek için yazılmış.",
          EN: "The \"pay today or interest applies\" pressure is meant to make you open the attachment without checking." } },
      ],
      result: {
        title: { TR: "Bu, HTML eki ile şifre çalmaya çalışan bir kimlik avı e-postası.", EN: "This phishing email uses an HTML attachment to steal passwords." },
        text: {
          TR: "Fatura .html uzantılı, dosyayı görmek için kurumsal hesapla oturum açmanız isteniyor ve gönderen tanımadığınız bir alan adı. Şüpheli ekleri açmayın; faturayı muhasebe ekibinizle bilinen bir kanaldan doğrulayın.",
          EN: "The invoice is an .html file, you're asked to sign in with your company account to view it, and the sender is an unknown domain. Don't open suspicious attachments; verify the invoice with your finance team through a known channel." },
      },
    },

    /* ------------------------------------------------------------ 14: Microsoft güvenlik kodu (GÜVENLİ) */
    {
      id: "n14", no: "14", slug: { TR: "microsoft-guvenlik-kodu", EN: "microsoft-security-code" },
      verdict: "LEGITIMATE",
      title: { TR: "Microsoft hesabı güvenlik kodu", EN: "Microsoft account security code" },
      from: { name: { TR: "Microsoft hesap ekibi", EN: "Microsoft account team" }, email: "account-security-noreply@accountprotection.microsoft.com", color: "#0078d4" },
      mailedBy: "accountprotection.microsoft.com", signedBy: "accountprotection.microsoft.com",
      subject: { TR: "Microsoft hesabı güvenlik kodu", EN: "Microsoft account security code" },
      ago: 1,
      body: (c) => {
        const L = c.L;
        return `<div class="em em-mscode">
          <p class="msc-brand">${L("Microsoft hesabı", "Microsoft account")}</p>
          <p class="msc-title">${L("Güvenlik kodu", "Security code")}</p>
          <p>${L(`Lütfen <a class="plain msc-link">${c.persona.email}</a> Microsoft hesabı için şu güvenlik kodunu kullanın.`, `Please use the following security code for the Microsoft account <a class="plain msc-link">${c.persona.email}</a>.`)}</p>
          <p data-flag="code">${L("Güvenlik kodu:", "Security code:")} <b class="msc-code">482913</b></p>
          <p data-flag="ignore">${L("Bu kodu siz istemediyseniz bu e-postayı güvenle yok sayabilirsiniz. Başka biri yanlışlıkla e-posta adresinizi yazmış olabilir.", "If you didn't request this code, you can safely ignore this email. Someone else might have typed your email address by mistake.")}</p>
          <p>${L("Teşekkürler,<br>Microsoft hesap ekibi", "Thanks,<br>The Microsoft account team")}</p>
          <p class="msc-foot"><a class="xl lnk" data-url="https://go.microsoft.com/fwlink/?LinkId=521839">${L("Gizlilik Bildirimi", "Privacy Statement")}</a><br>Microsoft Corporation, One Microsoft Way, Redmond, WA 98052</p>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "good", text: {
          TR: "Gönderen accountprotection.microsoft.com — Microsoft'un hesap güvenliği bildirimleri için kullandığı gerçek alan adı.",
          EN: "The sender is accountprotection.microsoft.com — the real domain Microsoft uses for account security notifications." } },
        { target: "code", tone: "good", text: {
          TR: "Tıklanacak bir bağlantı yok, sadece bir kod var. Bu kodu yalnızca oturum açma işlemini SİZ başlattıysanız kullanın ve kimseyle paylaşmayın.",
          EN: "There's no link to click, just a code. Only use it if YOU started the sign-in, and never share it with anyone." } },
        { target: "ignore", tone: "good", text: {
          TR: "Gerçek bildirimler sizi korkutmaz; istemediyseniz yok saymanızı söyler. Kodu isteyen biri sizi ararsa bu bir dolandırıcılıktır.",
          EN: "Real notices don't scare you; they tell you to ignore them if you didn't ask. If someone calls asking for this code, it's a scam." } },
      ],
      result: {
        title: { TR: "Bu gerçek bir Microsoft güvenlik kodu e-postası.", EN: "This is a genuine Microsoft security code email." },
        text: {
          TR: "Gönderen Microsoft'un gerçek alan adı, e-postada tıklanacak bir bağlantı yok ve kodu kimseyle paylaşmamanız gerekiyor. Kodu siz istemediyseniz e-postayı yok sayın ve şifrenizi kontrol edin.",
          EN: "The sender is Microsoft's real domain, there's no link to click, and the code must never be shared. If you didn't request it, ignore the email and check your password." },
      },
    },

    /* ------------------------------------------------------------ 15: Şirket alan adını taklit eden İK e-postası */
    {
      id: "n15", no: "15", slug: { TR: "ik-maas-duzenlemesi-benzer-alan-adi", EN: "hr-salary-lookalike-domain" },
      verdict: "PHISHING",
      title: { TR: "Şirket alan adını taklit eden İK e-postası", EN: "HR email from a look-alike company domain" },
      from: { name: { TR: "İnsan Kaynakları", EN: "Human Resources" }, email: { TR: "ik@{fake}", EN: "hr@{fake}" }, color: "#6d4c41" },
      mailedBy: "{fake}", signedBy: "{fake}",
      subject: { TR: "2027 maaş düzenlemesi – kişisel bilgilendirme", EN: "2027 salary adjustment – personal notice" },
      ago: 14,
      body: (c) => {
        const L = c.L, fake = c.company.fake;
        return `<div class="em em-hr">
          <div class="hr-bar">${L("İnsan Kaynakları", "Human Resources")}</div>
          <div class="hr-body">
            <p>${L(`Merhaba ${first(c)},`, `Hi ${first(c)},`)}</p>
            <p>${L("2027 yılı maaş düzenlemesi kapsamında size özel hazırlanan bilgilendirme dokümanı yayımlandı. Yeni maaşınızı ve yan haklarınızı dokümanda görebilirsiniz.", "As part of the 2027 salary adjustment, a personal notice prepared for you has been published. You can see your new salary and benefits in the document.")}</p>
            <p data-flag="deadline">${L("Doküman gizlilik nedeniyle <b>yalnızca 24 saat</b> erişime açık kalacaktır.", "For confidentiality, the document will be available <b>for 24 hours only</b>.")}</p>
            <a class="xl hr-btn" data-url="https://${fake}/ik/maas-2027/login" data-flag="cta">${L("Dokümanı görüntüle", "View document")}</a>
            <p>${L("Saygılarımızla,<br>İnsan Kaynakları Departmanı", "Kind regards,<br>Human Resources Department")}</p>
          </div>
        </div>`;
      },
      flags: [
        { target: "sender", tone: "bad", text: {
          TR: "Gönderen alan adı {fake}, şirketinizin gerçek alan adı ise {domain}. Tek harf farkı, hızlı okunduğunda fark edilmez.",
          EN: "The sender's domain is {fake}, but your company's real domain is {domain}. A one-letter difference is easy to miss when you read quickly." } },
        { target: "deadline", tone: "bad", text: {
          TR: "Maaş gibi merak uyandıran bir konu ve \"24 saat\" sınırı, sizi hemen tıklamaya yöneltmek için birlikte kullanılmış.",
          EN: "A tempting topic like salary plus a \"24 hours\" limit are used together to get you to click right away." } },
        { target: "cta", tone: "bad", url: true, text: {
          TR: "Bağlantı da {fake} adresine gidiyor ve sizden oturum açmanızı istiyor. Burada girdiğiniz şifre saldırgana gider.",
          EN: "The link also goes to {fake} and asks you to sign in. Any password you enter there goes to the attacker." } },
      ],
      result: {
        title: { TR: "Bu, şirketinizin alan adını taklit eden bir kimlik avı e-postası.", EN: "This phishing email imitates your company's domain." },
        text: {
          TR: "Gönderen ve bağlantı {domain} değil, ona çok benzeyen {fake}. İç yazışma gibi görünen e-postalarda da alan adını harf harf kontrol edin; şüphelenirseniz İK'yı doğrudan arayın.",
          EN: "The sender and link use {fake}, not {domain}. Check the domain letter by letter even on emails that look internal; if in doubt, call HR directly." },
      },
    },
  ];

  add.forEach((s) => {
    window.SCENARIOS.list.push(s);
    window.SCENARIOS.map[s.id] = s;
  });
})();
