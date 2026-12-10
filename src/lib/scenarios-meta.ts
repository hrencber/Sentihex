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
    trickCount: 2,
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
      EN: "It claims to be Google but was sent from cocacola@outlook.com, and the \"Change password\" button leads to cocacola.helpdesk.ae instead of google.com. Always check the sender and the link before entering your password!",
      TR: "Google'dan geliyormuş gibi görünse de cocacola@outlook.com adresinden gönderilmiş ve \"Şifreyi değiştir\" düğmesi google.com yerine cocacola.helpdesk.ae'ye gidiyor. Şifrenizi girmeden önce daima göndereni ve bağlantıyı kontrol edin!",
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
];

export function getScenarioMeta(): ScenarioMeta[] {
  return scenarios;
}

export function localize(text: LocalizedText, lang: Lang): string {
  return text[lang];
}
