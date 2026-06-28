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
      EN: "You must have spotted the look-alike URL. Be cautious about hyperlinks and attachments you open from emails — they may direct you to fraudulent websites.",
      TR: "Özgün URL'ye benzeyen bir URL'yi tespit etmiş olmalısınız. E-postalardan açtığınız köprü ve eklere dikkat edin; sizi sahte web sitelerine yönlendirebilirler.",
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
      EN: "This is a scam hidden inside a real PayPal invoice.",
      TR: "Bu, gerçek bir PayPal faturasının içine gizlenmiş bir dolandırıcılık.",
    },
    explanation: {
      EN: "The phishers hid their scam behind PayPal's legitimate invoicing function to build trust.",
      TR: "Dolandırıcılar, satıcıdan not ve diğer fatura alanlarının kullanımını gizlemek için durumun aciliyetini vurgulamış.",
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
      EN: "This is a legitimate Dropbox email.",
      TR: "Bu güvenli bir Dropbox e-postası.",
    },
    explanation: {
      EN: "This is a legitimate Dropbox communication. The sender \"dropboxmail.com\" is unusual but genuine, and the URL is a secure link (https) to \"dropbox.com.\"",
      TR: "Bu gerçek bir Dropbox iletişimi. Gönderen \"dropboxmail.com\" alışılmadık ama Dropbox'a ait ve URL, \"dropbox.com\"a giden güvenli (https) bir bağlantı.",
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
      EN: "This email used a look-alike URL.",
      TR: "Bu e-posta, özgün URL'ye benzeyen bir URL kullanmış.",
    },
    explanation: {
      EN: "This is almost identical to an attack used to successfully hack politicians' emails. Always check URLs carefully!",
      TR: "Bu, politikacıların e-postalarına başarıyla saldırmak için kullanılan bir yönteme çok benziyor. Daima URL'leri dikkatle kontrol edin!",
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
      EN: "The hackers tried to use Google to hide the actual link, which is from tinyurl. A similar email targeted think tanks and politicians.",
      TR: "Saldırganlar asıl bağlantıyı (tinyurl) gizlemek için Google'ı kullanmaya çalışmış. Benzer bir e-posta, politika enstitülerini ve politikacıları hedeflemişti.",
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
      EN: "You must have spotted the suspicious offer and the sneaky attempt to hide the real email.",
      TR: "Şüpheli teklifi ve gerçek e-postayı gizleme girişimini fark etmiş olmalısınız.",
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
