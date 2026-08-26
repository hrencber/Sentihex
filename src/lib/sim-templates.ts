// Hazır phishing simülasyon şablonları. Admin panelde "Yeni Simülasyon" formunda
// açılır menüden seçilir; seçilince konu/gönderen/içerik alanları otomatik dolar.
// bodyHtml içindeki {{link}} yer tutucusu gönderim sırasında token'lı URL ile değişir.

export type SimTemplate = {
  id: string;
  /** Menüde görünen etiket */
  label: string;
  /** Şablon dili (bilgi amaçlı) */
  lang: "TR" | "EN";
  /** Formu otomatik dolduracak alanlar */
  name: string;
  subject: string;
  fromName: string;
  bodyHtml: string;
};

const amazonComTr = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eaeded;padding:24px 0;font-family:'Amazon Ember',Arial,Helvetica,sans-serif">
  <tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #d5d9d9">
      <tr><td style="background:#131921;padding:18px 28px" align="left">
        <span style="font-size:26px;font-weight:700;color:#ffffff;letter-spacing:-0.5px">amazon<span style="color:#ff9900">.com.tr</span></span>
      </td></tr>
      <tr><td style="background:#ff9900;padding:10px 28px" align="center">
        <span style="color:#131921;font-size:14px;font-weight:700">Sana Özel Fırsat</span>
      </td></tr>
      <tr><td style="padding:34px 40px 10px" align="center">
        <p style="margin:0 0 6px;color:#565959;font-size:14px">Merhaba,</p>
        <h1 style="margin:0 0 14px;color:#0f1111;font-size:30px;line-height:1.2;font-weight:800">Sepetinize özel <span style="color:#b12704">%50 indirim</span> kazandınız</h1>
        <p style="margin:0 0 26px;color:#565959;font-size:15px;line-height:1.6">Hesabınıza tanımlanan indirim kuponu <strong>bugün gece yarısı</strong> sona eriyor. Kupon kodunuzu görüntülemek ve siparişinizde kullanmak için aşağıdaki butona tıklayın.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 26px"><tr>
          <td style="border-radius:8px;background:#ffd814;border:1px solid #fcd200">
            <a href="{{link}}" style="display:inline-block;padding:14px 46px;color:#0f1111;font-size:16px;font-weight:700;text-decoration:none">Kupon Kodunu Göster</a>
          </td>
        </tr></table>
        <p style="margin:0 0 6px;color:#565959;font-size:13px">İndirim oranı: <strong style="color:#b12704">%50</strong> &nbsp;·&nbsp; Son geçerlilik: <strong>bugün 23:59</strong></p>
      </td></tr>
      <tr><td style="padding:0 40px"><div style="border-top:1px solid #e7e7e7"></div></td></tr>
      <tr><td style="padding:20px 40px 30px" align="center">
        <p style="margin:0 0 6px;color:#8b9192;font-size:12px;line-height:1.5">Bu e-posta Amazon.com.tr hesabınızla ilişkili adrese gönderilmiştir.</p>
        <p style="margin:0;color:#8b9192;font-size:12px;line-height:1.5">© 2026 Amazon.com.tr · İstanbul, Türkiye · Tüm hakları saklıdır.</p>
      </td></tr>
    </table>
    <p style="margin:16px 0 0;color:#b0b4b4;font-size:11px">Bu iletiyi almak istemiyorsanız ayarlarınızı güncelleyin.</p>
  </td></tr>
</table>`;

const amazonAe = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eaeded;padding:24px 0;font-family:'Amazon Ember',Arial,Helvetica,sans-serif">
  <tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #d5d9d9">
      <tr><td style="background:#131921;padding:18px 28px" align="left">
        <span style="font-size:26px;font-weight:700;color:#ffffff;letter-spacing:-0.5px">amazon<span style="color:#ff9900">.ae</span></span>
      </td></tr>
      <tr><td style="background:#ff9900;padding:10px 28px" align="center">
        <span style="color:#131921;font-size:14px;font-weight:700">حصريًا لك · Exclusive Offer For You</span>
      </td></tr>
      <tr><td style="padding:34px 40px 10px" align="center">
        <p style="margin:0 0 6px;color:#565959;font-size:14px">Hello,</p>
        <h1 style="margin:0 0 14px;color:#0f1111;font-size:30px;line-height:1.2;font-weight:800">You've earned <span style="color:#b12704">50% off</span> your cart</h1>
        <p style="margin:0 0 26px;color:#565959;font-size:15px;line-height:1.6">The discount coupon linked to your account expires <strong>tonight at midnight</strong>. Tap the button below to view your coupon code and apply it to your order.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 26px"><tr>
          <td style="border-radius:8px;background:#ffd814;border:1px solid #fcd200">
            <a href="{{link}}" style="display:inline-block;padding:14px 46px;color:#0f1111;font-size:16px;font-weight:700;text-decoration:none">Show Coupon Code</a>
          </td>
        </tr></table>
        <p style="margin:0 0 6px;color:#565959;font-size:13px">Discount: <strong style="color:#b12704">50%</strong> &nbsp;·&nbsp; Expires: <strong>today 23:59</strong></p>
      </td></tr>
      <tr><td style="padding:0 40px"><div style="border-top:1px solid #e7e7e7"></div></td></tr>
      <tr><td style="padding:20px 40px 30px" align="center">
        <p style="margin:0 0 6px;color:#8b9192;font-size:12px;line-height:1.5">This email was sent to the address associated with your Amazon.ae account.</p>
        <p style="margin:0;color:#8b9192;font-size:12px;line-height:1.5">© 2026 Amazon.ae · Dubai, United Arab Emirates · All rights reserved.</p>
      </td></tr>
    </table>
    <p style="margin:16px 0 0;color:#b0b4b4;font-size:11px">If you no longer wish to receive these emails, update your settings.</p>
  </td></tr>
</table>`;

export const SIM_TEMPLATES: SimTemplate[] = [
  {
    id: "amazon-comtr-tr",
    label: "Amazon.com.tr — %50 İndirim Kuponu (TR)",
    lang: "TR",
    name: "Amazon.com.tr %50 İndirim Kuponu",
    subject: "Sepetinize özel %50 indirim kuponunuz bugün sona eriyor",
    fromName: "Amazon.com.tr",
    bodyHtml: amazonComTr,
  },
  {
    id: "amazon-ae-en",
    label: "Amazon.ae — 50% Discount Coupon (EN)",
    lang: "EN",
    name: "Amazon.ae 50% Discount Coupon",
    subject: "Your exclusive 50% discount coupon expires today",
    fromName: "Amazon.ae",
    bodyHtml: amazonAe,
  },
];
