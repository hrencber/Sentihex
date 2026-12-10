"use client";

// Quiz senaryoları 11–16 (eğitim videolarındaki 10–15 numaralı senaryolarla aynı içerik)

import type { Lang } from "@/lib/quiz";
import {
  EmailAttachment,
  EmailCard,
  EmailHeader,
  FakeButton,
  Highlight,
  ScenarioProps,
  Tooltip,
  lookalikeDomain,
  useRecipient,
} from "./primitives";

const pick = (lang: Lang, en: string, tr: string) => (lang === "EN" ? en : tr);

function Anchor({ children }: { children: React.ReactNode }) {
  return <span className="relative block">{children}</span>;
}

/** Gönderen adresi tüyosu: başlık + adresin altındaki ipucu */
function SenderHeader({
  lang,
  active,
  tip,
  ...h
}: {
  lang: Lang;
  active: boolean;
  tip: string;
  initial: string;
  avatarColor: string;
  name: string;
  email: string;
  time: string;
}) {
  return (
    <div className="relative">
      <EmailHeader {...h} lang={lang} emailHighlight={active} />
      <Tooltip show={active} className="left-12 top-14" arrow="top" text={tip} />
    </div>
  );
}

/** Metin paragrafı + altında tüyo */
function TipPara({
  active,
  tip,
  children,
  className = "",
  up = false,
}: {
  active: boolean;
  tip: string;
  children: React.ReactNode;
  className?: string;
  /** Kartın altına yakın öğelerde ipucu yukarı açılır (kesilmesin) */
  up?: boolean;
}) {
  return (
    <Anchor>
      <Highlight active={active}>
        <span className={className}>{children}</span>
      </Highlight>
      <Tooltip
        show={active}
        className={up ? "bottom-full left-0 mb-2" : "left-0 top-full mt-2"}
        arrow={up ? "bottom" : "top"}
        text={tip}
      />
    </Anchor>
  );
}

function MicrosoftLogo({ label = "Microsoft" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-base font-semibold text-slate-600">
      <svg viewBox="0 0 22 22" width="18" height="18" aria-hidden="true">
        <rect width="10" height="10" fill="#f25022" />
        <rect x="12" width="10" height="10" fill="#7fba00" />
        <rect y="12" width="10" height="10" fill="#00a4ef" />
        <rect x="12" y="12" width="10" height="10" fill="#ffb900" />
      </svg>
      {label}
    </span>
  );
}

/* ---------------------------------------------------------------- S11: Microsoft 365 şifre süresi */
function Scenario11({ lang, activeTrick }: ScenarioProps) {
  const to = useRecipient(lang);
  return (
    <EmailCard>
      <SenderHeader
        lang={lang}
        active={activeTrick === 0}
        initial="M"
        avatarColor="#0078d4"
        name="Microsoft 365"
        email="security@micros0ft-support.com"
        time={lang === "EN" ? "9:32 AM" : "09:58"}
        tip={pick(
          lang,
          'The sender is "micros0ft-support.com": a zero (0) replaces the letter "o". Microsoft\'s real domain is microsoft.com.',
          'Gönderen "micros0ft-support.com": "o" harfi yerine sıfır (0) kullanılmış. Microsoft\'un gerçek alan adı microsoft.com\'dur.'
        )}
      />
      <div className="mx-4 mt-4 rounded-lg border border-slate-200 p-5">
        <MicrosoftLogo />
        <p className="mt-4 text-lg font-semibold text-slate-800">
          {pick(lang, "Your password is expiring", "Şifrenizin süresi doluyor")}
        </p>
        <p className="mt-2 text-sm text-slate-600">
          {lang === "EN" ? (
            <>The password for <b>{to.email}</b> expires today at 11:59 PM.</>
          ) : (
            <><b>{to.email}</b> hesabınızın şifresinin süresi bugün saat 23:59&apos;da dolacak.</>
          )}
        </p>
        <div className="mt-2 text-sm text-slate-600">
          <TipPara
            active={activeTrick === 1}
            tip={pick(
              lang,
              'The threat that "your account will be locked and your emails deleted" is meant to make you click without thinking.',
              '"Hesabınız kilitlenecek, e-postalarınız silinecek" tehdidi sizi düşünmeden tıklamaya zorlamak için yazılmış.'
            )}
          >
            {pick(
              lang,
              "Click the button below to keep using your current password. Otherwise your Outlook, Teams and OneDrive access will be locked and all of your emails will be deleted.",
              "Aynı şifreyi kullanmaya devam etmek için aşağıdaki düğmeye tıklayın. Aksi takdirde Outlook, Teams ve OneDrive erişiminiz kilitlenecek ve tüm e-postalarınız silinecektir."
            )}
          </TipPara>
        </div>
        <div className="relative mt-4 inline-block">
          <Highlight active={activeTrick === 2}>
            <FakeButton
              color="#0067b8"
              href="https://login.microsoftonline.com.account-verify.ru/common/oauth2/keep-password"
              active={activeTrick === 2}
            >
              {pick(lang, "Keep current password", "Mevcut şifreyi koru")}
            </FakeButton>
          </Highlight>
          <Tooltip
            show={activeTrick === 2}
            className="bottom-full left-0 mb-2"
            arrow="bottom"
            text={pick(
              lang,
              'The address seems to start with login.microsoftonline.com, but the real domain is the "account-verify.ru" at the end. Microsoft\'s name was just added to the front.',
              'Adres login.microsoftonline.com ile başlıyor gibi görünse de gerçek alan adı sondaki "account-verify.ru". Microsoft\'un adı sadece başa eklenmiş.'
            )}
          />
        </div>
        <p className="mt-4 text-sm text-slate-600">
          {pick(lang, "Thanks,", "Teşekkürler,")}
          <br />
          {pick(lang, "The Microsoft 365 Team", "Microsoft 365 Ekibi")}
        </p>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S12: CEO dolandırıcılığı */
function Scenario12({ lang, activeTrick }: ScenarioProps) {
  const to = useRecipient(lang);
  const ceo = pick(lang, "Michael Turner", "Ahmet Yıldız");
  return (
    <EmailCard>
      <SenderHeader
        lang={lang}
        active={activeTrick === 0}
        initial={ceo[0]}
        avatarColor="#5c6bc0"
        name={ceo}
        email={pick(lang, "michael.turner.office@gmail.com", "ahmet.yildiz.ofis@gmail.com")}
        time={lang === "EN" ? "9:35 AM" : "10:01"}
        tip={pick(
          lang,
          "The name is your CEO's, but the address is a personal Gmail account. Executives handle company business from their company email address.",
          "Ad genel müdürünüze ait ama adres kişisel bir Gmail hesabı. Yöneticiler şirket işlerini şirket e-posta adresinden yürütür."
        )}
      />
      <div className="mx-4 mt-4 space-y-3 text-sm text-slate-700">
        <p>{pick(lang, `Hi ${to.first},`, `Merhaba ${to.first},`)}</p>
        <p>
          {pick(
            lang,
            "I'm in a meeting right now and can't talk on the phone. I need you to take care of something for me right away.",
            "Şu an bir toplantıdayım, telefonla konuşamıyorum. Senden hemen halletmen gereken bir şey rica edeceğim."
          )}
        </p>
        <TipPara
          active={activeTrick === 1}
          tip={pick(
            lang,
            "Asking for gift card codes is a favorite scammer trick: the codes turn into cash instantly and can't be recovered.",
            "Hediye kartı kodu istemek, dolandırıcıların en sevdiği yöntemdir: kodlar paraya anında çevrilir ve geri alınamaz."
          )}
        >
          {pick(
            lang,
            "We're sending gift cards to our key clients as a holiday gesture. Could you buy 5 Google Play gift cards worth $100 each today and send me photos of the codes on the back to this address? I'll pay you back tomorrow.",
            "Önemli müşterilerimize yılbaşı jesti olarak hediye kartı göndereceğiz. Bugün içinde 5 adet 1.000 TL'lik Google Play hediye kartı alıp kartların arkasındaki kodların fotoğrafını bu adrese gönderebilir misin? Masrafı yarın sana geri ödeyeceğim."
          )}
        </TipPara>
        <TipPara
          up
          active={activeTrick === 2}
          tip={pick(
            lang,
            'Urgency plus "keep this between us" is designed to stop you from checking the request with anyone else.',
            'Aciliyet ve "kimseye söyleme" ricası, isteği başkasına sorarak doğrulamanızı engellemek için yazılmış.'
          )}
        >
          {pick(lang, "Please keep this between us for now — it's a surprise.", "Lütfen bu konuyu şimdilik kimseyle paylaşma, sürpriz olacak.")}
        </TipPara>
        <p>
          {ceo}
          <br />
          {pick(lang, "Chief Executive Officer", "Genel Müdür")}
        </p>
        <p className="text-xs text-slate-400">{pick(lang, "Sent from my iPhone", "iPhone'umdan gönderildi")}</p>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S13: Kargo gümrük ücreti */
function Scenario13({ lang, activeTrick }: ScenarioProps) {
  const domain = pick(lang, "dhl-customs-delivery.com", "dhl-gumruk-teslimat.com");
  return (
    <EmailCard>
      <SenderHeader
        lang={lang}
        active={activeTrick === 0}
        initial="D"
        avatarColor="#d40511"
        name="DHL Express"
        email={`noreply@${domain}`}
        time={lang === "EN" ? "9:38 AM" : "10:04"}
        tip={pick(
          lang,
          `The sender is "${domain}". DHL's real domain is dhl.com; the brand name was added to a different domain.`,
          `Gönderen "${domain}". DHL'nin gerçek alan adı dhl.com'dur; markanın adı başka bir alan adına eklenmiş.`
        )}
      />
      <div className="mx-4 mt-4 rounded-lg border border-slate-200">
        <div className="rounded-t-lg bg-[#ffcc00] px-4 py-3">
          <span className="text-2xl font-black italic tracking-tight text-[#d40511]">DHL</span>
        </div>
        <div className="space-y-3 p-4 text-sm text-slate-700">
          <TipPara
            active={activeTrick === 1}
            tip={pick(
              lang,
              'A generic greeting like "Dear Customer": a real courier knows your name.',
              '"Sayın Müşterimiz" gibi genel bir hitap: gerçek kargo firması sizi adınızla tanır.'
            )}
          >
            {pick(lang, "Dear Customer,", "Sayın Müşterimiz,")}
          </TipPara>
          <p>
            {lang === "EN" ? (
              <>Your shipment <b>JD014600006281</b> is being held at customs. To complete the delivery, the customs and handling fee must be paid.</>
            ) : (
              <><b>JD014600006281</b> numaralı gönderiniz gümrükte bekletilmektedir. Teslimatın tamamlanabilmesi için gümrük ve işlem ücretinin ödenmesi gerekmektedir.</>
            )}
          </p>
          <table className="w-full text-xs">
            <tbody className="[&_td]:border-b [&_td]:border-slate-100 [&_td]:py-1.5">
              <tr>
                <td className="text-slate-500">{pick(lang, "Waybill number", "Gönderi numarası")}</td>
                <td className="text-right">JD014600006281</td>
              </tr>
              <tr>
                <td className="text-slate-500">{pick(lang, "Status", "Durum")}</td>
                <td className="text-right font-medium text-[#d40511]">{pick(lang, "Held at customs", "Gümrükte bekliyor")}</td>
              </tr>
              <tr>
                <td className="text-slate-500">{pick(lang, "Amount due", "Ödenecek tutar")}</td>
                <td className="text-right font-semibold">{pick(lang, "$2.99", "24,90 TL")}</td>
              </tr>
            </tbody>
          </table>
          <TipPara
            active={activeTrick === 2}
            tip={pick(
              lang,
              "A small amount and a 48-hour deadline are chosen to push you to pay without thinking. The real target is your card details.",
              "Küçük bir tutar ve 48 saatlik süre sizi düşünmeden ödemeye itmek için seçilmiş. Asıl hedef kart bilgileriniz."
            )}
          >
            {lang === "EN" ? (
              <>If payment is not made within <b>48 hours</b>, your shipment will be returned to the sender.</>
            ) : (
              <>Ödeme <b>48 saat</b> içinde yapılmazsa gönderiniz göndericiye iade edilecektir.</>
            )}
          </TipPara>
          <div className="relative inline-block">
            <Highlight active={activeTrick === 3}>
              <FakeButton
                color="#d40511"
                href={pick(lang, "https://dhl-customs-delivery.com/pay?id=JD014600006281", "https://dhl-gumruk-teslimat.com/odeme?id=JD014600006281")}
                active={activeTrick === 3}
              >
                {pick(lang, "Pay Now", "Ödemeyi Yap")}
              </FakeButton>
            </Highlight>
            <Tooltip
              show={activeTrick === 3}
              className="bottom-full left-0 mb-2"
              arrow="bottom"
              text={pick(
                lang,
                'The "Pay Now" button goes to a fake payment page that collects your card details, not to dhl.com.',
                '"Ödemeyi Yap" düğmesi dhl.com\'a değil, kart bilgilerinizi toplayan sahte bir ödeme sayfasına gidiyor.'
              )}
            />
          </div>
        </div>
        <p className="rounded-b-lg bg-slate-50 px-4 py-2 text-[11px] text-slate-400">
          © 2026 DHL International GmbH. {pick(lang, "All rights reserved.", "Tüm hakları saklıdır.")}
        </p>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S14: HTML ekli fatura */
function Scenario14({ lang, activeTrick }: ScenarioProps) {
  return (
    <EmailCard>
      <SenderHeader
        lang={lang}
        active={activeTrick === 2}
        initial={pick(lang, "A", "M")}
        avatarColor="#00897b"
        name={pick(lang, "Accounts | Northwind Supply", "Muhasebe | Ege Tedarik")}
        email={pick(lang, "accounts@northwind-invoices.net", "muhasebe@egetedarik-fatura.net")}
        time={lang === "EN" ? "9:41 AM" : "10:07"}
        tip={pick(
          lang,
          'A supplier you don\'t know and a domain ending in "-invoices.net". Compare it with the addresses of your registered suppliers.',
          'Tanımadığınız bir tedarikçi ve "-fatura.net" ile biten bir alan adı. Kayıtlı tedarikçilerinizin adresleriyle karşılaştırın.'
        )}
      />
      <div className="relative mx-4 mt-4">
        <EmailAttachment
          name={pick(lang, "Invoice_INV-2026-1147.html", "Fatura_FTR-2026-1147.html")}
          size="3 KB"
          active={activeTrick === 0}
        />
        <Tooltip
          show={activeTrick === 0}
          className="left-0 top-full mt-2"
          arrow="top"
          text={pick(
            lang,
            "The invoice is an .html file, not a PDF. HTML attachments can open a fake sign-in page in your browser.",
            "Fatura PDF değil, .html dosyası. HTML ekler açıldığında tarayıcıda sahte bir giriş sayfası gösterebilir."
          )}
        />
      </div>
      <div className="mx-4 mt-4 space-y-3 text-sm text-slate-700">
        <p>{pick(lang, "Hello,", "Merhaba,")}</p>
        <p>{pick(lang, "Please find your overdue invoice attached.", "Ekte vadesi geçmiş faturanızı bulabilirsiniz.")}</p>
        <TipPara
          active={activeTrick === 1}
          tip={pick(
            lang,
            "You never need to sign in with your company account to view an invoice. This is a trap to steal your password.",
            "Bir faturayı görmek için kurumsal hesabınızla oturum açmanız gerekmez. Bu, şifrenizi çalmak için kurulmuş bir tuzak."
          )}
        >
          {lang === "EN" ? (
            <>To view the invoice, open the attached file and <b>sign in with your company email account</b>.</>
          ) : (
            <>Faturayı görüntülemek için ekteki dosyayı açın ve <b>kurumsal e-posta hesabınızla oturum açın</b>.</>
          )}
        </TipPara>
        <TipPara
          up
          active={activeTrick === 3}
          tip={pick(
            lang,
            'The "pay today or interest applies" pressure is meant to make you open the attachment without checking.',
            '"Bugün ödenmezse faiz işler" baskısı sizi ekleri incelemeden açmaya yöneltmek için yazılmış.'
          )}
        >
          {pick(lang, "Late interest will be charged if payment is not made today.", "Ödemenin bugün yapılmaması durumunda gecikme faizi uygulanacaktır.")}
        </TipPara>
        <p>
          {pick(lang, "Kind regards,", "Saygılarımızla,")}
          <br />
          {pick(lang, "Accounts Department", "Muhasebe Departmanı")}
        </p>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S15: Microsoft güvenlik kodu (GÜVENLİ) */
function Scenario15({ lang, activeTrick }: ScenarioProps) {
  const to = useRecipient(lang);
  return (
    <EmailCard>
      <SenderHeader
        lang={lang}
        active={activeTrick === 0}
        initial="M"
        avatarColor="#0078d4"
        name={pick(lang, "Microsoft account team", "Microsoft hesap ekibi")}
        email="account-security-noreply@accountprotection.microsoft.com"
        time={lang === "EN" ? "9:44 AM" : "10:10"}
        tip={pick(
          lang,
          "The sender is accountprotection.microsoft.com — the real domain Microsoft uses for account security notifications.",
          "Gönderen accountprotection.microsoft.com — Microsoft'un hesap güvenliği bildirimleri için kullandığı gerçek alan adı."
        )}
      />
      <div className="mx-4 mt-4 space-y-3 text-sm text-slate-700">
        <p className="text-base text-slate-500">{pick(lang, "Microsoft account", "Microsoft hesabı")}</p>
        <p className="text-3xl font-light text-[#2672ec]">{pick(lang, "Security code", "Güvenlik kodu")}</p>
        <p>
          {lang === "EN" ? (
            <>Please use the following security code for the Microsoft account <span className="text-[#2672ec]">{to.email}</span>.</>
          ) : (
            <>Lütfen <span className="text-[#2672ec]">{to.email}</span> Microsoft hesabı için şu güvenlik kodunu kullanın.</>
          )}
        </p>
        <TipPara
          active={activeTrick === 1}
          tip={pick(
            lang,
            "There's no link to click, just a code. Only use it if YOU started the sign-in, and never share it with anyone.",
            "Tıklanacak bir bağlantı yok, sadece bir kod var. Bu kodu yalnızca oturum açma işlemini SİZ başlattıysanız kullanın ve kimseyle paylaşmayın."
          )}
        >
          {pick(lang, "Security code:", "Güvenlik kodu:")} <b className="tracking-wider">482913</b>
        </TipPara>
        <TipPara
          up
          active={activeTrick === 2}
          tip={pick(
            lang,
            "Real notices don't scare you; they tell you to ignore them if you didn't ask. If someone calls asking for this code, it's a scam.",
            "Gerçek bildirimler sizi korkutmaz; istemediyseniz yok saymanızı söyler. Kodu isteyen biri sizi ararsa bu bir dolandırıcılıktır."
          )}
        >
          {pick(
            lang,
            "If you didn't request this code, you can safely ignore this email. Someone else might have typed your email address by mistake.",
            "Bu kodu siz istemediyseniz bu e-postayı güvenle yok sayabilirsiniz. Başka biri yanlışlıkla e-posta adresinizi yazmış olabilir."
          )}
        </TipPara>
        <p>
          {pick(lang, "Thanks,", "Teşekkürler,")}
          <br />
          {pick(lang, "The Microsoft account team", "Microsoft hesap ekibi")}
        </p>
      </div>
    </EmailCard>
  );
}

/* ---------------------------------------------------------------- S16: Şirket alan adını taklit eden İK e-postası */
function Scenario16({ lang, activeTrick }: ScenarioProps) {
  const to = useRecipient(lang);
  const real = to.domain || pick(lang, "purunity.co", "waternet.com.tr");
  const fake = lookalikeDomain(real);
  return (
    <EmailCard>
      <SenderHeader
        lang={lang}
        active={activeTrick === 0}
        initial={pick(lang, "H", "İ")}
        avatarColor="#6d4c41"
        name={pick(lang, "Human Resources", "İnsan Kaynakları")}
        email={`${pick(lang, "hr", "ik")}@${fake}`}
        time={lang === "EN" ? "9:47 AM" : "10:13"}
        tip={pick(
          lang,
          `The sender's domain is ${fake}, but your company's real domain is ${real}. A one-letter difference is easy to miss when you read quickly.`,
          `Gönderen alan adı ${fake}, şirketinizin gerçek alan adı ise ${real}. Tek harf farkı, hızlı okunduğunda fark edilmez.`
        )}
      />
      <div className="mx-4 mt-4 rounded-lg border border-slate-200">
        <div className="rounded-t-lg bg-[#6d4c41] px-4 py-3 text-sm font-semibold text-white">
          {pick(lang, "Human Resources", "İnsan Kaynakları")}
        </div>
        <div className="space-y-3 p-4 text-sm text-slate-700">
          <p>{pick(lang, `Hi ${to.first},`, `Merhaba ${to.first},`)}</p>
          <p>
            {pick(
              lang,
              "As part of the 2027 salary adjustment, a personal notice prepared for you has been published. You can see your new salary and benefits in the document.",
              "2027 yılı maaş düzenlemesi kapsamında size özel hazırlanan bilgilendirme dokümanı yayımlandı. Yeni maaşınızı ve yan haklarınızı dokümanda görebilirsiniz."
            )}
          </p>
          <TipPara
            active={activeTrick === 1}
            tip={pick(
              lang,
              'A tempting topic like salary plus a "24 hours" limit are used together to get you to click right away.',
              'Maaş gibi merak uyandıran bir konu ve "24 saat" sınırı, sizi hemen tıklamaya yöneltmek için birlikte kullanılmış.'
            )}
          >
            {lang === "EN" ? (
              <>For confidentiality, the document will be available <b>for 24 hours only</b>.</>
            ) : (
              <>Doküman gizlilik nedeniyle <b>yalnızca 24 saat</b> erişime açık kalacaktır.</>
            )}
          </TipPara>
          <div className="relative inline-block">
            <Highlight active={activeTrick === 2}>
              <FakeButton color="#6d4c41" href={`https://${fake}/${pick(lang, "hr/salary-2027", "ik/maas-2027")}/login`} active={activeTrick === 2}>
                {pick(lang, "View document", "Dokümanı görüntüle")}
              </FakeButton>
            </Highlight>
            <Tooltip
              show={activeTrick === 2}
              className="bottom-full left-0 mb-2"
              arrow="bottom"
              text={pick(
                lang,
                `The link also goes to ${fake} and asks you to sign in. Any password you enter there goes to the attacker.`,
                `Bağlantı da ${fake} adresine gidiyor ve sizden oturum açmanızı istiyor. Burada girdiğiniz şifre saldırgana gider.`
              )}
            />
          </div>
          <p>
            {pick(lang, "Kind regards,", "Saygılarımızla,")}
            <br />
            {pick(lang, "Human Resources Department", "İnsan Kaynakları Departmanı")}
          </p>
        </div>
      </div>
    </EmailCard>
  );
}

export const extraScenarioComponents: Record<string, React.FC<ScenarioProps>> = {
  s11: Scenario11,
  s12: Scenario12,
  s13: Scenario13,
  s14: Scenario14,
  s15: Scenario15,
  s16: Scenario16,
};
