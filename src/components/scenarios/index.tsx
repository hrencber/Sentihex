"use client";

import type { Lang } from "@/lib/quiz";
import {
  EmailCard,
  EmailHeader,
  EmailLink,
  FakeButton,
  Highlight,
  Phone,
  ScenarioProps,
  SmsBubble,
  SmsLink,
  Tooltip,
} from "./primitives";
import {
  CocaColaLogo,
  OneDriveLogo,
  GoogleDocIcon,
  PayPalLogo,
} from "./logos";
import { extraScenarioComponents } from "./extra";

const pick = (lang: Lang, en: string, tr: string) => (lang === "EN" ? en : tr);

/** Tooltip + highlight'ı bir öğenin altına yerleştirmek için sarmalayıcı */
function Anchor({ children }: { children: React.ReactNode }) {
  return <span className="relative inline-block">{children}</span>;
}

/* ---------------------------------------------------------------- S1 */
function Scenario1({ lang, activeTrick }: ScenarioProps) {
  const sender = lang === "EN" ? "Luke Johnson" : "Lütfi Can";
  const senderEmail = lang === "EN" ? "luke.johnson8000@gmail.com" : "lutfi.can8000@gmail.com";
  return (
    <EmailCard>
      <EmailHeader
        initial="L"
        avatarColor="#4db6ac"
        name={sender}
        email={senderEmail}
        time={lang === "EN" ? "9:13 AM" : "09:40"}
        lang={lang}
      />
      <div className="mx-4 mt-4 rounded-lg border border-slate-200 p-4">
        <h3 className="text-lg text-slate-800">
          {pick(lang, `${sender} shared a document`, `${sender} bir doküman paylaştı`)}
        </h3>
        <div className="mt-3 flex gap-3">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-500 text-xs text-white">
            L
          </div>
          <p className="text-sm text-slate-600">
            {sender} ({senderEmail}){" "}
            {pick(lang, "has invited you to ", "sizi ")}
            <b>{pick(lang, "edit", "düzenlemeye")}</b>{" "}
            {pick(lang, "the following document:", "aşağıdaki dokümana davet etti:")}
          </p>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          {pick(
            lang,
            "Hey there. Here is the doc you asked for. Let me know if you need anything else!",
            "Merhaba. İstediğiniz doküman ekte. Başka bir şeye ihtiyacınız olursa bana ulaşın!"
          )}
        </p>
        <div className="mt-4 rounded-lg border border-slate-200 p-3">
          <div className="flex items-center gap-2 text-sm text-slate-700">
            <GoogleDocIcon className="h-4 w-4" />
            {pick(lang, "2026 Department Budget", "2026 Departman Bütçesi")} ☆
          </div>
          <div className="mt-3 flex h-24 items-center justify-center rounded bg-slate-50">
            <GoogleDocIcon className="h-12 w-12" />
          </div>
        </div>
        <div className="relative mt-4">
          <Anchor>
            <Highlight active={activeTrick === 0}>
              <FakeButton href="https://drive--spacefile.web/file/d/1Aq8" active={activeTrick === 0}>
                {pick(lang, "Open", "Aç")}
              </FakeButton>
            </Highlight>
            <Tooltip
              show={activeTrick === 0}
              className="left-0 bottom-full mb-2"
              arrow="bottom"
              text={pick(
                lang,
                'Hovering over this link reveals it goes to "drive--spacefile.web", not Google Drive (drive.google.com).',
                'Bu bağlantının üzerine gelince, sizi Google Drive (drive.google.com) yerine "drive--spacefile.web" adresine yönlendirdiği görülür.'
              )}
            />
          </Anchor>
        </div>
      </div>
      <p className="mx-4 mt-4 text-xs text-slate-400">
        {pick(
          lang,
          "If you don't want to receive files from this person, block the sender from Drive",
          "Bu kullanıcıdan dosya almak istemiyorsanız göndereni Drive'da engelleyin"
        )}
      </p>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S2 */
function Scenario2({ lang, activeTrick }: ScenarioProps) {
  return (
    <EmailCard>
      <div className="relative">
        <EmailHeader
          initial="C"
          avatarColor="#e84135"
          name="Coca-Cola"
          email="email_Gep2pQ76g78@opmajvpqjcg.georgs-faescht.com"
          time={lang === "EN" ? "9:16 AM" : "09:42"}
          lang={lang}
          emailHighlight={activeTrick === 0}
        />
        <Tooltip
          show={activeTrick === 0}
          className="left-12 top-14"
          arrow="top"
          text={pick(
            lang,
            "The email claims to be from Coca-Cola, but the sending address is very random — a red flag.",
            "E-posta Coca-Cola'dan geliyormuş gibi görünse de gönderen adresi oldukça rastgele — bir tehlike işareti."
          )}
        />
      </div>
      <div className="mx-4 mt-4">
        <CocaColaLogo className="mx-auto h-10" />
        <div className="mt-3 rounded-lg bg-black p-5 text-center text-white">
          <p className="text-sm font-bold tracking-wide text-red-500">
            {pick(lang, "ANSWER & WIN!", "CEVAP VERİN VE KAZANIN!")}
          </p>
          <p className="mt-1 text-xs">{pick(lang, "A Brand New", "Yepyeni")}</p>
          <p className="mt-1 text-xl font-bold">
            {pick(lang, "Portable Blender & Juicer", "Portatif Mikser ve Meyve Sıkacağı")}
          </p>
          <div className="my-4 flex h-32 items-center justify-center text-5xl">🥤</div>
          <div className="relative">
            <Anchor>
              <Highlight active={activeTrick === 2}>
                <p className="text-xs">
                  {pick(
                    lang,
                    "You have been chosen to participate in our Loyalty Program for FREE! It will take you only a minute to receive this fantastic prize.",
                    "ÜCRETSİZ Bağlılık Programımıza katılmak üzere seçildiniz! Yalnızca bir dakikanızı ayırarak muhteşem bir ödül kazanabilirsiniz."
                  )}
                </p>
              </Highlight>
              <Tooltip
                show={activeTrick === 2}
                className="left-0 top-full mt-2"
                arrow="top"
                text={pick(
                  lang,
                  "An unbelievable free offer is a classic lure to make you act quickly.",
                  "İnanılması güç ücretsiz teklif, sizi hızlı harekete geçirmek için klasik bir tuzaktır."
                )}
              />
            </Anchor>
          </div>
          <div className="relative mt-4">
            <Anchor>
              <Highlight active={activeTrick === 1}>
                <FakeButton color="#dc2626" href="https://coca-cola-rewards.georgs-faescht.com/win" active={activeTrick === 1}>
                  {pick(lang, "GET STARTED NOW!", "HEMEN BAŞLAYIN!")}
                </FakeButton>
              </Highlight>
              <Tooltip
                show={activeTrick === 1}
                className="left-0 bottom-full mb-2"
                arrow="bottom"
                text={pick(
                  lang,
                  "This button leads to a malicious site that harvests your personal data.",
                  "Bu düğme, kişisel verilerinizi toplayan kötü amaçlı bir siteye yönlendirir."
                )}
              />
            </Anchor>
          </div>
        </div>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S3 */
function Scenario3({ lang, activeTrick }: ScenarioProps) {
  return (
    <EmailCard>
      <div className="relative">
        <EmailHeader
          initial="P"
          avatarColor="#003087"
          name="PayPal"
          email="paypalservice@gmail.com"
          time={lang === "EN" ? "9:20 AM" : "09:45"}
          lang={lang}
          emailHighlight={activeTrick === 0}
        />
        <Tooltip
          show={activeTrick === 0}
          className="left-12 top-14"
          arrow="top"
          text={pick(
            lang,
            'The sender name says "PayPal" but the address is paypalservice@gmail.com. PayPal invoices come from service@paypal.com, never from a personal Gmail address.',
            'Gönderen adı "PayPal" ama adres paypalservice@gmail.com. PayPal faturaları service@paypal.com adresinden gelir; kişisel bir Gmail adresinden gelmez.'
          )}
        />
      </div>
      <div className="mx-4 mt-4 rounded-lg bg-slate-50 p-4">
        <PayPalLogo className="h-8" />
        <h3 className="mt-3 text-lg font-semibold text-slate-800">
          {pick(lang, "Here's your invoice", "Faturanız")}
        </h3>
        <p className="mt-2 text-sm text-slate-600">
          {pick(
            lang,
            "Billing Department sent you an invoice for $600.00",
            "Faturalandırma departmanı, size 600,00 ABD doları tutarında bir fatura gönderdi"
          )}
        </p>
        <p className="mt-1 text-sm font-medium text-slate-700">
          {pick(lang, "Due on receipt.", "Makbuzda belirtildiği tarihte ödenmesi gerekiyor.")}
        </p>
        <div className="mt-3 rounded-lg bg-white p-3 ring-1 ring-slate-200">
          <p className="text-xs font-semibold text-slate-700">
            {pick(lang, "Note from seller", "Satıcıdan not")}
          </p>
          <div className="relative">
            <Anchor>
              <Highlight active={activeTrick === 1}>
                <p className="mt-1 text-xs text-slate-600">
                  {pick(
                    lang,
                    "There is evidence that your PayPal account has been accessed unlawfully. $600.00 has been debited for a gift card purchase. If you do not recognize this, immediately call us toll-free at ",
                    "PayPal hesabınıza yasa dışı erişildiğine dair kanıt var. Hediye kartı alımı için 600,00 ABD doları çekildi. Bunu tanımıyorsanız hemen bizi ücretsiz arayın: "
                  )}
                  <Highlight active={activeTrick === 2} className="font-semibold text-slate-800">
                    +1 (888-555-7823)
                  </Highlight>
                  .
                </p>
              </Highlight>
              <Tooltip
                show={activeTrick === 1}
                className="left-0 top-full mt-2"
                arrow="top"
                text={pick(
                  lang,
                  "A false sense of urgency in this 'note from seller' is a common technique to push you into action.",
                  "Bu 'satıcıdan not' içindeki sahte aciliyet duygusu, sizi harekete geçirmek için yaygın bir tekniktir."
                )}
              />
              <Tooltip
                show={activeTrick === 2}
                className="right-0 top-full mt-2"
                arrow="top"
                text={pick(
                  lang,
                  "This phone number belongs to the scammer — calling it puts you in touch with them, not PayPal.",
                  "Bu telefon numarası dolandırıcıya ait — aradığınızda PayPal'a değil onlara ulaşırsınız."
                )}
              />
            </Anchor>
          </div>
        </div>
        <div className="relative mt-4">
          <Anchor>
            <Highlight active={activeTrick === 3}>
              <FakeButton color="#003087" href="https://www.paypal.xyz/invoice/p/#1031APAY" active={activeTrick === 3}>
                {pick(lang, "View and Pay Invoice", "Faturayı Görüntüleyin ve Ödeyin")}
              </FakeButton>
            </Highlight>
            <Tooltip
              show={activeTrick === 3}
              className="left-0 bottom-full mb-2"
              arrow="bottom"
              text={pick(
                lang,
                "The button goes to paypal.xyz, not paypal.com — a fake site imitating PayPal.",
                "Düğme paypal.com'a değil paypal.xyz'ye gidiyor — PayPal'ı taklit eden sahte bir site."
              )}
            />
          </Anchor>
        </div>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S4 (LEGITIMATE) */
function Scenario4({ lang, activeTrick }: ScenarioProps) {
  return (
    <EmailCard>
      <div className="relative">
        <EmailHeader
          initial="M"
          avatarColor="#0078d4"
          name="Microsoft OneDrive"
          email="no-reply@microsoft.com"
          time={lang === "EN" ? "9:22 AM" : "09:47"}
          lang={lang}
          emailHighlight={activeTrick === 0}
        />
        <Tooltip
          show={activeTrick === 0}
          className="left-12 top-14"
          arrow="top"
          text={pick(
            lang,
            'The sender is microsoft.com — Microsoft\'s own domain, which OneDrive notifications come from.',
            'Gönderen microsoft.com — OneDrive bildirimlerinin geldiği, Microsoft\'un kendi alan adıdır.'
          )}
        />
      </div>
      <div className="mx-4 mt-4 rounded-lg border border-slate-200 p-4 text-center">
        <OneDriveLogo className="justify-center" />
        <p className="mt-3 text-left text-sm text-slate-600">{pick(lang, "Hi,", "Merhaba,")}</p>
        <p className="mt-2 text-left text-sm text-slate-600">
          {pick(
            lang,
            "Your OneDrive is full and is no longer syncing files. New files added won't be accessible on your other devices.",
            "OneDrive'ınız doldu ve dosyalar artık senkronize edilmiyor. Eklenen yeni dosyalara diğer cihazlarınızdan erişemezsiniz."
          )}
        </p>
        <p className="mt-2 text-left text-sm text-slate-600">
          {pick(
            lang,
            "Upgrade your OneDrive today and get 1 TB (1,000 GB) of space and powerful sharing features.",
            "OneDrive'ınızı bugün yükseltin ve 1 TB (1.000 GB) alan ile güçlü paylaşım özelliklerine sahip olun."
          )}
        </p>
        <div className="relative mt-4 inline-block">
          <Anchor>
            <Highlight active={activeTrick === 1}>
              <FakeButton href="https://onedrive.live.com/upgrade" active={activeTrick === 1}>
                {pick(lang, "Upgrade your OneDrive", "OneDrive'ınızı yükseltin")}
              </FakeButton>
            </Highlight>
            <Tooltip
              show={activeTrick === 1}
              className="left-0 bottom-full mb-2"
              arrow="bottom"
              text={pick(
                lang,
                'The link is a secure (https) URL that genuinely points to onedrive.live.com (Microsoft).',
                'Bağlantı, gerçekten onedrive.live.com\'a (Microsoft) yönlendiren güvenli (https) bir URL\'dir.'
              )}
            />
          </Anchor>
        </div>
        <p className="mt-4 text-left text-xs text-slate-500">
          {pick(lang, "Thanks, — The Microsoft OneDrive Team", "Teşekkürler, — Microsoft OneDrive Ekibi")}
        </p>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S5 (SMS, 2 phones) */
function Scenario5({ lang, activeTrick }: ScenarioProps) {
  return (
    <div className="flex flex-wrap justify-center gap-4">
      <Phone sender="646-555-0110">
        <div className="relative">
          <Anchor>
            <Highlight active={activeTrick === 0}>
              <SmsBubble>
                {pick(
                  lang,
                  "Did you request a password reset? If so, please ignore. Otherwise, respond with CANCEL + the verification code.",
                  "Şifre sıfırlama isteğinde bulundunuz mu? Bu durumda lütfen görmezden gelin. Aksi takdirde, İPTAL + doğrulama kodunu yazarak yanıt verin."
                )}
              </SmsBubble>
            </Highlight>
            <Tooltip
              show={activeTrick === 0}
              className="left-2 top-full mt-2"
              arrow="top"
              text={pick(
                lang,
                "This message tries to trick you into replying with your verification code.",
                "Bu mesaj sizi doğrulama kodunuzla yanıt vermeye kandırmaya çalışıyor."
              )}
            />
          </Anchor>
        </div>
      </Phone>
      <Phone sender="123-456-7">
        <div className="relative">
          <Anchor>
            <Highlight active={activeTrick === 1}>
              <SmsBubble>
                {pick(
                  lang,
                  "Your Google verification code is 131025.",
                  "Google doğrulama kodunuz: 131025."
                )}
              </SmsBubble>
            </Highlight>
            <Tooltip
              show={activeTrick === 1}
              className="left-2 top-full mt-2"
              arrow="top"
              text={pick(
                lang,
                "The real code arrives separately — the attacker is hoping you'll forward it to them.",
                "Gerçek kod ayrı olarak geliyor — saldırgan bunu kendisine iletmenizi umuyor."
              )}
            />
          </Anchor>
        </div>
      </Phone>
    </div>
  );
}

/* ---------------------------------------------------------------- S6 */
function Scenario6({ lang, activeTrick }: ScenarioProps) {
  return (
    <EmailCard>
      <div className="relative">
        <EmailHeader
          initial="G"
          avatarColor="#ea4335"
          name="Google"
          email={pick(lang, "google.security.team@outlook.com", "google.guvenlik.ekibi@outlook.com")}
          time={lang === "EN" ? "9:25 AM" : "09:50"}
          lang={lang}
          emailHighlight={activeTrick === 0}
        />
        <Tooltip
          show={activeTrick === 0}
          className="left-12 top-14"
          arrow="top"
          text={pick(
            lang,
            'The sender name says "Google" but the address is google.security.team@outlook.com: a free Outlook account anyone can create. Google security alerts only come from google.com.',
            'Gönderen adı "Google" ama adres google.guvenlik.ekibi@outlook.com: herkesin ücretsiz açabileceği bir Outlook hesabı. Google güvenlik uyarıları yalnızca google.com\'dan gelir.'
          )}
        />
      </div>
      <div className="mx-4 mt-4 rounded-lg border border-slate-200">
        <div className="rounded-t-lg bg-red-600 px-4 py-6 text-lg font-semibold text-white">
          {pick(lang, "Someone has your password", "Birisi şifrenizi ele geçirmiş")}
        </div>
        <div className="rounded-b-lg bg-slate-50 p-4">
          <p className="text-sm text-slate-600">{pick(lang, "Hi,", "Merhaba,")}</p>
          <p className="mt-2 text-sm text-slate-600">
            {pick(
              lang,
              "Someone just used your password to try to sign in to your Google Account.",
              "Birisi az önce şifrenizi kullanarak Google Hesabınızda oturum açmayı denedi."
            )}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            {pick(lang, "Slatina, Romania · Firefox browser", "Slatina, Romanya · Firefox tarayıcı")}
          </p>
          <p className="mt-3 text-sm text-slate-600">
            {pick(
              lang,
              "Google stopped this sign-in attempt. You should change your password immediately.",
              "Google bu oturum açma denemesini durdurdu. Şifrenizi derhal değiştirmelisiniz."
            )}
          </p>
          <div className="relative mt-4 inline-block">
            <Anchor>
              <Highlight active={activeTrick === 1}>
                <FakeButton
                  href={pick(lang, "https://google-account-recovery.helpdesk.ae/recovery", "https://google-hesap-kurtarma.helpdesk.ae/recovery")}
                  active={activeTrick === 1}
                >
                  {pick(lang, "CHANGE PASSWORD", "ŞİFREYİ DEĞİŞTİR")}
                </FakeButton>
              </Highlight>
              <Tooltip
                show={activeTrick === 1}
                className="left-0 bottom-full mb-2"
                arrow="bottom"
                text={pick(
                  lang,
                  'The address starts with "google", but the real domain is the helpdesk.ae at the end. "google-account-recovery" is just a subdomain of a fake sign-in page built to steal your password.',
                  'Adres "google" ile başlıyor ama gerçek alan adı sondaki helpdesk.ae. "google-hesap-kurtarma" sadece bir alt alan adı; şifrenizi çalmak için kurulmuş sahte bir giriş sayfası.'
                )}
              />
            </Anchor>
          </div>
        </div>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S7 */
function Scenario7({ lang, activeTrick }: ScenarioProps) {
  return (
    <EmailCard>
      <div className="relative">
        <EmailHeader
          initial="G"
          avatarColor="#a142f4"
          name="Google"
          email="googlehelpdesk@gmail.com"
          time={lang === "EN" ? "9:26 AM" : "09:51"}
          lang={lang}
          emailHighlight={activeTrick === 0}
        />
        <Tooltip
          show={activeTrick === 0}
          className="left-12 top-14"
          arrow="top"
          text={pick(
            lang,
            "This mimics a genuine Google security alert, but it comes from googlehelpdesk@gmail.com — Google never sends security alerts from a personal Gmail address.",
            "Gerçek bir Google güvenlik uyarısını taklit ediyor ama googlehelpdesk@gmail.com adresinden geliyor — Google güvenlik uyarılarını kişisel bir Gmail adresinden göndermez."
          )}
        />
      </div>
      <div className="mx-4 mt-4 rounded-lg bg-slate-50 p-4">
        <Highlight active={activeTrick === 0}>
          <div className="flex items-center gap-3">
            <span className="text-3xl">🛡️</span>
            <p className="text-sm font-medium text-slate-700">
              {pick(
                lang,
                "Government-backed attackers may be trying to steal your password",
                "Devlet destekli saldırganlar şifrenizi çalmaya çalışıyor olabilir"
              )}
            </p>
          </div>
        </Highlight>
        <p className="mt-3 text-xs text-slate-600">
          {pick(
            lang,
            "There's a chance this is a false alarm, but we believe we detected government-backed attackers trying to steal your password. This happens to less than 0.1% of all Gmail users. We recommend:",
            "Bunun yanlış alarm olma ihtimali var, ancak devlet destekli saldırganların şifrenizi çalmaya çalıştığını tespit ettiğimize inanıyoruz. Bu, tüm Gmail kullanıcılarının %0,1'inden daha azının başına gelir. Şunu öneririz:"
          )}
        </p>
        <div className="relative mt-3 inline-block">
          <Anchor>
            <EmailLink href="https://tinyurl.com/3hk9zx2q" active={activeTrick === 1}>
              {pick(lang, "Change password", "Şifreyi değiştir")}
            </EmailLink>
            <Tooltip
              show={activeTrick === 1}
              className="left-0 bottom-full mb-2"
              arrow="bottom"
              text={pick(
                lang,
                "The link is hidden behind a tinyurl redirect that leads to a fake login page.",
                "Bağlantı, sahte bir giriş sayfasına yönlendiren bir tinyurl yönlendirmesinin arkasına gizlenmiş."
              )}
            />
          </Anchor>
        </div>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S8 (SMS) */
function Scenario8({ lang, activeTrick }: ScenarioProps) {
  return (
    <Phone sender="netflix@mnasdfkjasdf.org" senderHighlight={activeTrick === 0}>
      {activeTrick === 0 && (
        <Tooltip
          show
          className="left-2 top-0"
          arrow="bottom"
          text={pick(
            lang,
            "The message came from an email address, not a phone number — unusual for a real SMS.",
            "Mesaj bir telefon numarasından değil, bir e-posta adresinden geldi — gerçek bir SMS için alışılmadık."
          )}
        />
      )}
      <div className="relative">
        <SmsBubble>
          {pick(
            lang,
            "Your account is on hold. We're having some trouble with your billing information. Recover your account immediately:",
            "Hesabınız beklemeye alındı. Fatura bilgilerinizle ilgili bir sorunla karşılaştık. Hesabınızı hemen kurtarın:"
          )}
          <br />
          <Anchor>
            <SmsLink
              active={activeTrick === 1}
              href={pick(lang, "http://www.netflix.com.onlinehome.us", "http://www.netflix.com.onlinehome.tr")}
            >
              {pick(lang, "http://www.netflix.com.onlinehome.us", "http://www.netflix.com.onlinehome.tr")}
            </SmsLink>
            <Tooltip
              show={activeTrick === 1}
              className="left-0 bottom-full mb-2"
              arrow="bottom"
              text={pick(
                lang,
                'A look-alike URL: the real domain is "onlinehome.us", not Netflix.',
                'Benzer bir URL: gerçek alan adı Netflix değil, "onlinehome.tr".'
              )}
            />
          </Anchor>
        </SmsBubble>
      </div>
    </Phone>
  );
}

/* ---------------------------------------------------------------- S9 */
function Scenario9({ lang, activeTrick }: ScenarioProps) {
  const sender = lang === "EN" ? "James Smith" : "Can Sevinç";
  return (
    <EmailCard>
      <div className="relative">
        <EmailHeader
          initial={lang === "EN" ? "J" : "C"}
          avatarColor="#a142f4"
          name={sender}
          email={lang === "EN" ? "james.smith@googlle.com" : "can.sevinc@googlle.com"}
          time={lang === "EN" ? "9:30 AM" : "09:55"}
          lang={lang}
          emailHighlight={activeTrick === 0}
        />
      </div>
      <div className="mx-4 mt-4 rounded-lg border border-slate-200 p-4">
        <div className="flex gap-3">
          <div className="flex-shrink-0 overflow-hidden rounded border border-slate-200 text-center">
            <div className="bg-blue-600 px-3 py-0.5 text-[10px] text-white">{pick(lang, "Jun", "Haz")}</div>
            <div className="px-3 py-1 text-lg font-bold text-slate-700">26</div>
            <div className="bg-slate-50 px-3 py-0.5 text-[10px] text-slate-500">{pick(lang, "Fri", "Cum")}</div>
          </div>
          <div>
            <Highlight active={activeTrick === 0}>
              <p className="text-sm font-semibold text-slate-800">
                {pick(lang, "Free Pixel 7 Pro - Confirmation Interview", "Ücretsiz Pixel 7 Pro - Onay Görüşmesi")}
              </p>
            </Highlight>
            <p className="text-xs text-blue-600">{pick(lang, "View on Google Calendar", "Google Takvim'de göster")}</p>
            <p className="mt-1 text-xs text-slate-500">
              {pick(lang, "Fri Jun 26, 2026 1pm – 2pm", "Cum Haz 26, 2026 13:00 – 14:00")}
            </p>
          </div>
        </div>
      </div>
      <div className="relative mx-4 mt-3 rounded-lg border border-slate-200 p-4">
        <Anchor>
          <p className="text-xs text-slate-600">
            {pick(
              lang,
              "Congratulations! You've been selected as a candidate for a free Pixel 7 Pro. This invitation is for a confirmation interview. ",
              "Tebrikler! Ücretsiz Pixel 7 Pro kazanma şansı yakaladınız. Bu davetiye, onay görüşmesi için gönderilmiştir. "
            )}
            <EmailLink href="https://pixel-reward-confirm.web.app/claim" active={activeTrick === 1}>
              {pick(lang, "Click here to join", "Katılmak için buraya tıklayın")}
            </EmailLink>
          </p>
          <Tooltip
            show={activeTrick === 0}
            className="left-0 -top-2 -translate-y-full"
            arrow="bottom"
            text={pick(
              lang,
              'A free Pixel 7 Pro is an unbelievable offer — a classic lure. And look at the sender: "googlle.com" has a double "l"; it is not Google.',
              'Ücretsiz bir Pixel 7 Pro inanılması güç bir teklif — klasik bir tuzak. Göndereni de inceleyin: "googlle.com" iki "l" ile yazılmış, Google değil.'
            )}
          />
          <Tooltip
            show={activeTrick === 1}
            className="left-0 bottom-full mb-2"
            arrow="bottom"
            text={pick(
              lang,
              'The "join" link goes to pixel-reward-confirm.web.app, not a Google address — a fake page to collect your details.',
              '"Katıl" bağlantısı bir Google adresine değil pixel-reward-confirm.web.app\'e gidiyor — bilgilerinizi toplamak için sahte bir sayfa.'
            )}
          />
        </Anchor>
      </div>
      <p className="mx-4 mt-3 text-xs text-slate-400">
        {pick(lang, "Invitation from Google Calendar", "Google Takvim davetiyesi")}
      </p>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S10 (SMS, LEGITIMATE) */
function Scenario10({ lang, activeTrick }: ScenarioProps) {
  return (
    <Phone sender="69877">
      <div className="relative">
        <Anchor>
          <SmsBubble>
            {pick(
              lang,
              "UPS: 1ZA826G7680082380 from GOOGLE STORE delivering today 10:45 AM - 1:45 PM.",
              "GOOGLE STORE'dan gönderilen UPS: 1ZA826G7680082380 teslimat numaralı paketiniz, bugün 10.45-13.45 saatleri arasında teslim edilecektir."
            )}
            <br />
            <br />
            {pick(lang, "Leave with neighbor: ", "Komşuya bırak: ")}
            <SmsLink active={activeTrick === 0} href="https://ups.com/su/yxU8aG76cUmN">ups.com/su/yxU8aG76cUmN</SmsLink>
            <br />
            {pick(lang, "Deliver another day: ", "Başka bir gün teslim et: ")}
            <SmsLink active={activeTrick === 0} href="https://ups.com/su/mxN7ybRnrbMb">ups.com/su/mxN7ybRnrbMb</SmsLink>
            <br />
            {pick(lang, "Reply STOP to cancel msgs", "İptal için STOP yazın")}
          </SmsBubble>
          <Tooltip
            show={activeTrick === 0}
            className="left-2 bottom-full mb-2"
            arrow="bottom"
            text={pick(
              lang,
              "All links point to the genuine ups.com domain — this is a real delivery notification.",
              "Bağlantıların tümü gerçek ups.com alan adına gidiyor — bu gerçek bir teslimat bildirimi."
            )}
          />
        </Anchor>
      </div>
    </Phone>
  );
}

export const scenarioComponents: Record<string, React.FC<ScenarioProps>> = {
  s1: Scenario1,
  s2: Scenario2,
  s3: Scenario3,
  s4: Scenario4,
  s5: Scenario5,
  s6: Scenario6,
  s7: Scenario7,
  s8: Scenario8,
  s9: Scenario9,
  s10: Scenario10,
  ...extraScenarioComponents,
};
