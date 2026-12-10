import type { Lang } from "./quiz";

export type Answer = "PHISHING" | "LEGITIMATE";

export interface LocalizedText {
  TR: string;
  EN: string;
}

export interface ScenarioMeta {
  id: string;
  correctAnswer: Answer;
  /** "email" | "sms" — sadece bilgi amaçlı */
  kind: "email" | "sms";
  trickCount: number;
  title: LocalizedText;
  hint: LocalizedText;
  resultTitle: LocalizedText;
  explanation: LocalizedText;
}

export const scenarios: ScenarioMeta[] = [
  {
    id: "s1",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 1,
    title: {
      EN: "Let's start with this Google Doc email.",
      TR: "Bu Google Dokümanı e-postasıyla başlayalım.",
    },
    hint: {
      EN: "Be sure to check link URLs by hovering, and to explore the email addresses. Don't worry, none of the links will work!",
      TR: "Bağlantı URL'lerini fareyle üzerine gelerek kontrol etmeyi ve e-posta adreslerini incelemeyi ihmal etmeyin. Endişelenmeyin, bağlantıların hiçbiri çalışmayacak!",
    },
    resultTitle: {
      EN: "This is a phishing email.",
      TR: "Bu kimlik avı amaçlı bir e-posta.",
    },
    explanation: {
      EN: "The \"Open\" button goes to drive--spacefile.web instead of Google Drive (drive.google.com). Be cautious about hyperlinks and attachments you open from emails — they may direct you to fraudulent websites.",
      TR: "\"Aç\" düğmesi Google Drive (drive.google.com) yerine drive--spacefile.web adresine gidiyor. E-postalardan açtığınız köprü ve eklere dikkat edin; sizi sahte web sitelerine yönlendirebilirler.",
    },
  },
  {
    id: "s2",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 3,
    title: {
      EN: "Time to mix things up.",
      TR: "Değişiklik zamanı.",
    },
    hint: {
      EN: "A free blender is a pretty good survey incentive!",
      TR: "Ücretsiz mikser, ankete katılımı teşvik etmek için oldukça iyi bir seçenek!",
    },
    resultTitle: {
      EN: "This scam was a real blend of techniques.",
      TR: "Bu dolandırıcılık denemesinde çeşitli teknikler kullanılmış.",
    },
    explanation: {
      EN: "You must have spotted the mismatched domains and truly unbelievable offer.",
      TR: "Eşleşmeyen alan adlarını ve gerçek dışı teklifi tespit etmiş olmalısınız.",
    },
  },
  {
    id: "s3",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 4,
    title: {
      EN: "Yikes! How did they get your PayPal login?",
      TR: "Hesabınızı hemen kurtarın! PayPal giriş bilgileriniz ele geçirildi.",
    },
    hint: {
      EN: "Those gift card scammers are the worst.",
      TR: "Hediye kartı dolandırıcılarından kurtulun.",
    },
    resultTitle: {
      EN: "This is a fake PayPal invoice.",
      TR: "Bu, sahte bir PayPal faturası.",
    },
    explanation: {
      EN: "The sender is paypalservice@gmail.com — PayPal never emails from a Gmail address — and the button leads to paypal.xyz, not paypal.com. The urgent \"call this number\" note is meant to rush you.",
      TR: "Gönderen paypalservice@gmail.com — PayPal Gmail adresinden e-posta göndermez — ve buton paypal.com'a değil paypal.xyz'ye gidiyor. \"Hemen bu numarayı arayın\" notu sizi aceleye getirmek için yazılmış.",
    },
  },
  {
    id: "s4",
    correctAnswer: "LEGITIMATE",
    kind: "email",
    trickCount: 2,
    title: {
      EN: "Uh oh, looks like you're out of storage!",
      TR: "Hay aksi, depolama alanınızın bittiği anlaşılıyor!",
    },
    hint: {
      EN: "I wonder what it costs to upgrade?",
      TR: "Yeni sürüme geçmenin maliyetini merak ediyorum.",
    },
    resultTitle: {
      EN: "This is a legitimate OneDrive email.",
      TR: "Bu güvenli bir OneDrive e-postası.",
    },
    explanation: {
      EN: "This is a legitimate Microsoft OneDrive communication. The sender is \"microsoft.com\", Microsoft's own domain, and the URL is a secure link (https) to \"onedrive.live.com\".",
      TR: "Bu gerçek bir Microsoft OneDrive iletişimi. Gönderen Microsoft'un kendi alan adı \"microsoft.com\" ve URL, \"onedrive.live.com\"a giden güvenli (https) bir bağlantı.",
    },
  },
  {
    id: "s5",
    correctAnswer: "PHISHING",
    kind: "sms",
    trickCount: 2,
    title: {
      EN: "Oh, the codes!",
      TR: "Kodlar!",
    },
    hint: {
      EN: "That's weird, you don't recall requesting a code via SMS...",
      TR: "SMS ile kod istediğinizi hatırlamıyorsunuz, ilginç.",
    },
    resultTitle: {
      EN: "This is a phishing attempt.",
      TR: "Bu bir kimlik avı denemesi.",
    },
    explanation: {
      EN: "Never share a 2-Step code outside of a verification process you initiated. Consider unphishable options such as Passkeys or a security key.",
      TR: "2 adımlı doğrulama kodunu, sizin başlattığınız bir doğrulama süreci dışında asla paylaşmayın. Geçiş anahtarları veya güvenlik anahtarı gibi seçenekleri değerlendirin.",
    },
  },
  {
    id: "s6",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 2,
    title: {
      EN: "Someone has been trying to access your account.",
      TR: "Birisi hesabınıza erişmeye çalışıyor.",
    },
    hint: {
      EN: "Look carefully before changing your password.",
      TR: "Şifrenizi değiştirmeden önce dikkatle inceleyin.",
    },
    resultTitle: {
      EN: "This is a fake Google security alert.",
      TR: "Bu sahte bir Google güvenlik uyarısı.",
    },
    explanation: {
      EN: "It uses Google's name but was sent from a personal Outlook account (google.security.team@outlook.com), and the \"Change password\" button goes to the helpdesk.ae domain instead of google.com. Always check the sender address and the link's real domain before entering your password!",
      TR: "Google adını kullanıyor ama kişisel bir Outlook hesabından (google.guvenlik.ekibi@outlook.com) gönderilmiş ve \"Şifreyi değiştir\" düğmesi google.com yerine helpdesk.ae alan adına gidiyor. Şifrenizi girmeden önce daima gönderen adresini ve bağlantının gerçek alan adını kontrol edin!",
    },
  },
  {
    id: "s7",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 2,
    title: {
      EN: "Your account seems to be under attack again.",
      TR: "Hesabınızın yine saldırıya uğradığı anlaşılıyor.",
    },
    hint: {
      EN: "Or is it?",
      TR: "Yoksa öyle mi?",
    },
    resultTitle: {
      EN: "This is based on a real warning but links to a fake login page.",
      TR: "Bu gerçek bir uyarıyı temel alıyor ancak sahte bir giriş sayfasına bağlantı veriyor.",
    },
    explanation: {
      EN: "It was sent from googlehelpdesk@gmail.com, a personal Gmail address rather than Google, and the real link is hidden behind tinyurl. A similar email targeted think tanks and politicians.",
      TR: "Google yerine kişisel bir Gmail adresinden (googlehelpdesk@gmail.com) gönderilmiş ve asıl bağlantı tinyurl'ün arkasına gizlenmiş. Benzer bir e-posta, politika enstitülerini ve politikacıları hedeflemişti.",
    },
  },
  {
    id: "s8",
    correctAnswer: "PHISHING",
    kind: "sms",
    trickCount: 2,
    title: {
      EN: "Not the flix!",
      TR: "Netflix'in adresi bu değil!",
    },
    hint: {
      EN: "How will you binge your favorite show now??",
      TR: "En sevdiğiniz diziyi şimdi nasıl izleyeceksiniz?",
    },
    resultTitle: {
      EN: "This is a phishing text message.",
      TR: "Bu bir kimlik avı SMS'i.",
    },
    explanation: {
      EN: "You must have spotted the look-alike URL and that the SMS came from an email address, not a phone number. When in doubt, visit the site the way you normally do.",
      TR: "Benzer URL'yi ve SMS'in bir telefon numarasından değil e-posta adresinden geldiğini fark etmiş olmalısınız. Şüphe duyarsanız siteyi normalde yaptığınız şekilde ziyaret edin.",
    },
  },
  {
    id: "s9",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 2,
    title: {
      EN: "A free phone!?",
      TR: "Ücretsiz telefon mu?",
    },
    hint: {
      EN: "I mean, what's the harm in talking?",
      TR: "\"Konuşsam ne kaybederim ki?\" diye düşünebilirsiniz.",
    },
    resultTitle: {
      EN: "This is a phishing email.",
      TR: "Bu bir kimlik avı e-postası.",
    },
    explanation: {
      EN: "The free phone is too good to be true, the sender \"googlle.com\" imitates Google with a double \"l\", and the join link goes to pixel-reward-confirm.web.app instead of Google.",
      TR: "Ücretsiz telefon gerçek olamayacak kadar iyi, gönderen \"googlle.com\" çift \"l\" ile Google'ı taklit ediyor ve katılma bağlantısı Google yerine pixel-reward-confirm.web.app'e gidiyor.",
    },
  },
  {
    id: "s10",
    correctAnswer: "LEGITIMATE",
    kind: "sms",
    trickCount: 1,
    title: {
      EN: "Wait, I'm not home!",
      TR: "Evde değilim!",
    },
    hint: {
      EN: "Maybe you can try to change that delivery.",
      TR: "Teslimatı değiştirmeyi deneyebilirsiniz.",
    },
    resultTitle: {
      EN: "That package is arriving! This is legitimate.",
      TR: "Paketiniz geliyor! Bu güvenli.",
    },
    explanation: {
      EN: "SMS scams are getting more common, but these links are all real.",
      TR: "SMS dolandırıcılığı giderek yaygınlaşıyor ancak bunlar gerçek bağlantılar.",
    },
  },
  {
    id: "s11",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 3,
    title: {
      EN: "Your password expires today!",
      TR: "Şifrenizin süresi bugün doluyor!",
    },
    hint: {
      EN: "Nobody wants to lose all their emails.",
      TR: "Kimse tüm e-postalarını kaybetmek istemez.",
    },
    resultTitle: {
      EN: "This is a fake password expiry notice.",
      TR: "Bu sahte bir şifre süresi uyarısı.",
    },
    explanation: {
      EN: "The sender is micros0ft-support.com (a zero instead of \"o\") and the link goes to account-verify.ru. When you get a password notice, don't click the link — change your password via office.com or check with your IT team.",
      TR: "Gönderen micros0ft-support.com (\"o\" yerine sıfır) ve bağlantı account-verify.ru'ya gidiyor. Şifre uyarısı aldığınızda bağlantıya tıklamayın; şifrenizi office.com üzerinden veya BT ekibinize danışarak değiştirin.",
    },
  },
  {
    id: "s12",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 3,
    title: {
      EN: "The CEO needs a quick favor.",
      TR: "Genel müdürün acil bir ricası var.",
    },
    hint: {
      EN: "Saying no to the boss is never easy...",
      TR: "Patrona hayır demek hiç kolay değil...",
    },
    resultTitle: {
      EN: "This is CEO fraud (business email compromise).",
      TR: "Bu bir CEO dolandırıcılığı (iş e-postası ele geçirme).",
    },
    explanation: {
      EN: "A personal Gmail address using your executive's name, and an urgent, secret gift card request. When you get a request like this, don't reply — verify it by calling your executive on a number you know or via Teams.",
      TR: "Yöneticinizin adını kullanan kişisel bir Gmail adresi, acil ve gizli tutulması istenen bir hediye kartı talebi. Böyle bir istek geldiğinde e-postayı yanıtlamayın; yöneticinizi bildiğiniz bir numaradan veya Teams'ten arayarak doğrulayın.",
    },
  },
  {
    id: "s13",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 4,
    title: {
      EN: "Your package is stuck at customs.",
      TR: "Paketiniz gümrükte takıldı.",
    },
    hint: {
      EN: "It's only a couple of dollars, right?",
      TR: "Alt tarafı birkaç lira, değil mi?",
    },
    resultTitle: {
      EN: "This is a fake delivery notice.",
      TR: "Bu sahte bir kargo bildirimi.",
    },
    explanation: {
      EN: "The domain isn't DHL's, the greeting is generic and there's deadline pressure over a small fee. To check a shipment, type the tracking number into the courier's official website yourself.",
      TR: "Alan adı DHL'ye ait değil, hitap genel ve küçük bir ücret için süre baskısı yapılıyor. Bir gönderiyi kontrol etmek istiyorsanız takip numarasını kargo firmasının resmi sitesine kendiniz girin.",
    },
  },
  {
    id: "s14",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 4,
    title: {
      EN: "An overdue invoice has arrived.",
      TR: "Vadesi geçmiş bir fatura geldi.",
    },
    hint: {
      EN: "Nobody likes paying late fees.",
      TR: "Kimse gecikme faizi ödemeyi sevmez.",
    },
    resultTitle: {
      EN: "This phishing email uses an HTML attachment to steal passwords.",
      TR: "Bu, HTML eki ile şifre çalmaya çalışan bir kimlik avı e-postası.",
    },
    explanation: {
      EN: "The invoice is an .html file, you're asked to sign in with your company account to view it, and the sender is an unknown domain. Don't open suspicious attachments; verify the invoice with your finance team through a known channel.",
      TR: "Fatura .html uzantılı, dosyayı görmek için kurumsal hesapla oturum açmanız isteniyor ve gönderen tanımadığınız bir alan adı. Şüpheli ekleri açmayın; faturayı muhasebe ekibinizle bilinen bir kanaldan doğrulayın.",
    },
  },
  {
    id: "s15",
    correctAnswer: "LEGITIMATE",
    kind: "email",
    trickCount: 3,
    title: {
      EN: "You just tried to sign in to Microsoft.",
      TR: "Az önce Microsoft hesabınıza giriş yapmaya çalıştınız.",
    },
    hint: {
      EN: "A code arrived right on time.",
      TR: "Kod tam zamanında geldi.",
    },
    resultTitle: {
      EN: "This is a genuine Microsoft security code email.",
      TR: "Bu gerçek bir Microsoft güvenlik kodu e-postası.",
    },
    explanation: {
      EN: "The sender is Microsoft's real domain, there's no link to click, and the code must never be shared. If you didn't request it, ignore the email and check your password.",
      TR: "Gönderen Microsoft'un gerçek alan adı, e-postada tıklanacak bir bağlantı yok ve kodu kimseyle paylaşmamanız gerekiyor. Kodu siz istemediyseniz e-postayı yok sayın ve şifrenizi kontrol edin.",
    },
  },
  {
    id: "s16",
    correctAnswer: "PHISHING",
    kind: "email",
    trickCount: 3,
    title: {
      EN: "Your new salary is ready!",
      TR: "Yeni maaşınız belli oldu!",
    },
    hint: {
      EN: "This one comes from inside the company... or does it?",
      TR: "Bu e-posta şirket içinden geliyor... gerçekten mi?",
    },
    resultTitle: {
      EN: "This phishing email imitates your company's domain.",
      TR: "Bu, şirketinizin alan adını taklit eden bir kimlik avı e-postası.",
    },
    explanation: {
      EN: "The sender and the link use a domain that differs from your company's real domain by a single letter. Check the domain letter by letter even on emails that look internal; if in doubt, call HR directly.",
      TR: "Gönderen ve bağlantı, şirketinizin gerçek alan adından tek bir harfle ayrılan bir alan adı kullanıyor. İç yazışma gibi görünen e-postalarda da alan adını harf harf kontrol edin; şüphelenirseniz İK'yı doğrudan arayın.",
    },
  },
];

export function getScenarioMeta(): ScenarioMeta[] {
  return scenarios;
}

export function localize(text: LocalizedText, lang: Lang): string {
  return text[lang];
}
