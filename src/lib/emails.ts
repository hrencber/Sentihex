import { deadlineFormatted } from "@/lib/config";
import { isSmtpAvailable } from "@/lib/smtp";
import {
  renderBrandedEmail,
  sendMail,
  APP_URL,
  type Branding,
} from "@/lib/mail";

type CompanyInfo = {
  id?: string;
  name: string;
  logoUrl: string | null;
  primaryColor: string | null;
  emailFrom: string | null;
  deadline: Date;
} | null;

function companyToBranding(company: CompanyInfo): Branding {
  return {
    companyName: company?.name ?? null,
    logoUrl: company?.logoUrl ?? null,
    primaryColor: company?.primaryColor ?? null,
    emailFrom: company?.emailFrom ?? null,
    companyId: company?.id ?? null,
  };
}

/**
 * Yeni eklenen kullanıcıya giriş bilgileri + eğitim linki içeren
 * hoş geldin e-postası gönderir. SMTP yoksa sessizce çıkar.
 */
export async function sendWelcomeEmail(opts: {
  name: string;
  email: string;
  password: string;
  language: string;
  company: CompanyInfo;
}): Promise<void> {
  if (!(await isSmtpAvailable(opts.company?.id))) return;

  const isEN = opts.language === "EN";
  const branding = companyToBranding(opts.company);

  const deadline = opts.company ? new Date(opts.company.deadline) : null;
  const deadlineStr = deadline ? deadlineFormatted(deadline, isEN ? "en" : "tr") : "—";

  const orgName = opts.company?.name?.trim();

  // Bilgilendirici, aciliyetsiz konu — phishing filtreleri "verify/urgent/click"
  // gibi ifadelerden ve aciliyet tonundan tetiklenir.
  const subject = isEN
    ? `Your security training account${orgName ? ` at ${orgName}` : ""}`
    : `Güvenlik eğitimi hesabınız${orgName ? ` — ${orgName}` : ""}`;

  const heading = isEN ? `Hello ${opts.name},` : `Merhaba ${opts.name},`;

  const credBoxLabel = isEN ? "Account details" : "Hesap bilgileri";
  const emailLabel = isEN ? "Username" : "Kullanıcı adı";
  const passwordLabel = isEN ? "Initial password" : "İlk giriş şifresi";
  const deadlineLabel = isEN ? "Suggested completion" : "Önerilen tamamlama tarihi";

  const intro = isEN
    ? `<p style="margin:0 0 12px">${
        orgName ? `${orgName} has` : "Your organization has"
      } set up a short internal security awareness course for you. It takes only a few minutes — a brief video and a short knowledge check.</p>
       <p style="margin:0 0 12px">An account has been created for you on the internal learning portal. Your details are below.</p>`
    : `<p style="margin:0 0 12px">${
        orgName ? `${orgName}` : "Kurumunuz"
      } sizin için kısa bir kurum içi güvenlik farkındalık kursu hazırladı. Yalnızca birkaç dakika sürer — kısa bir video ve küçük bir bilgi kontrolü.</p>
       <p style="margin:0 0 12px">Kurum içi öğrenme portalında sizin için bir hesap oluşturuldu. Bilgileriniz aşağıdadır.</p>`;

  const credBox = `
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:4px 0 14px">
      <tr><td style="padding:14px 16px">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.4px">${credBoxLabel}</p>
        <p style="margin:0 0 4px;font-size:14px;color:#334155">${emailLabel}: <strong>${opts.email}</strong></p>
        <p style="margin:0 0 4px;font-size:14px;color:#334155">${passwordLabel}: <strong>${opts.password}</strong></p>
        <p style="margin:0;font-size:14px;color:#334155">${deadlineLabel}: <strong>${deadlineStr}</strong></p>
      </td></tr>
    </table>`;

  const outro = isEN
    ? `<p style="margin:0;font-size:13px;color:#64748b">You can change this password from your profile after signing in. If you have any questions, please contact your IT department.</p>`
    : `<p style="margin:0;font-size:13px;color:#64748b">Giriş yaptıktan sonra bu şifreyi profilinizden değiştirebilirsiniz. Sorularınız için BT departmanınıza başvurabilirsiniz.</p>`;

  const preheader = isEN
    ? `Your account for the security awareness training portal is ready.`
    : `Güvenlik farkındalık eğitim portalı hesabınız hazır.`;

  const { html, text } = renderBrandedEmail({
    branding,
    heading,
    bodyHtml: intro + credBox + outro,
    preheader,
    ctaLabel: isEN ? "Open the learning portal" : "Öğrenme portalını aç",
    ctaUrl: `${APP_URL}/login`,
  });

  await sendMail({
    to: opts.email,
    subject,
    html,
    text,
    branding,
    replyTo: opts.company?.emailFrom || undefined,
    autoSubmittedHeader: "auto-generated",
    // Sistem maili: her zaman platform SMTP'sinden (noreply@sentihex.com) gider,
    // şirketin kendi SMTP'si (varsa) kullanılmaz — o sadece phishing simülasyonu içindir.
    forceSystemSmtp: true,
  });
}

/**
 * Eğitimi tamamlamamış bir kullanıcıya son tarih hatırlatması gönderir.
 * Hem manuel "hatırlatma gönder" hem de zamanlanmış (7/3/1 gün) cron kullanır.
 * daysLeft verilirse aciliyet vurgulanır.
 */
export async function sendDeadlineReminderEmail(opts: {
  name: string;
  email: string;
  language: string;
  company: CompanyInfo;
  deadline: Date;
  daysLeft?: number;
  videoPct?: number;
}): Promise<void> {
  if (!(await isSmtpAvailable(opts.company?.id))) return;

  const isEN = opts.language === "EN";
  const branding = companyToBranding(opts.company);
  const deadlineStr = deadlineFormatted(opts.deadline, isEN ? "en" : "tr");

  // Videoya başlamış ama bitirmemişse "kaldığın yerden devam et" notu
  const pct = opts.videoPct ?? 0;
  const progressNote =
    pct > 0 && pct < 100
      ? isEN
        ? `<p style="margin:0 0 10px;color:#475569">You're <strong>${Math.round(
            pct
          )}%</strong> through the video — pick up where you left off.</p>`
        : `<p style="margin:0 0 10px;color:#475569">Videoyu <strong>%${Math.round(
            pct
          )}</strong> izlediniz — kaldığınız yerden devam edin.</p>`
      : "";

  // Aciliyet/tehdit tonu yok — sadece bilgilendirici, sakin bir gün bilgisi
  const daysNote =
    opts.daysLeft === undefined
      ? ""
      : isEN
      ? `<p style="margin:0 0 10px;color:#475569">Suggested completion date: <strong>${deadlineStr}</strong>${
          opts.daysLeft >= 0 ? ` (about ${opts.daysLeft} day${opts.daysLeft === 1 ? "" : "s"} from now)` : ""
        }.</p>`
      : `<p style="margin:0 0 10px;color:#475569">Önerilen tamamlama tarihi: <strong>${deadlineStr}</strong>${
          opts.daysLeft >= 0 ? ` (yaklaşık ${opts.daysLeft} gün)` : ""
        }.</p>`;

  const subject = isEN
    ? "A quick reminder about your security training"
    : "Güvenlik eğitiminiz için kısa bir hatırlatma";

  const heading = isEN ? `Hello ${opts.name},` : `Merhaba ${opts.name},`;
  const bodyHtml = isEN
    ? `<p style="margin:0 0 10px">This is a friendly reminder that your short internal security awareness course is still open.</p>
       ${progressNote}${daysNote}<p style="margin:0;color:#475569">It only takes a few minutes whenever you have time.</p>`
    : `<p style="margin:0 0 10px">Kurum içi kısa güvenlik farkındalık kursunuzun hâlâ açık olduğunu hatırlatmak isteriz.</p>
       ${progressNote}${daysNote}<p style="margin:0;color:#475569">Uygun olduğunuzda yalnızca birkaç dakikanızı alır.</p>`;

  const preheader = isEN
    ? `Your security awareness training is still open.`
    : `Güvenlik farkındalık eğitiminiz hâlâ açık.`;

  const { html, text } = renderBrandedEmail({
    branding,
    heading,
    bodyHtml,
    preheader,
    ctaLabel: isEN ? "Open the learning portal" : "Öğrenme portalını aç",
    ctaUrl: APP_URL,
  });

  await sendMail({
    to: opts.email,
    subject,
    html,
    text,
    branding,
    replyTo: opts.company?.emailFrom || undefined,
    autoSubmittedHeader: "auto-generated",
    forceSystemSmtp: true,
  });
}

/**
 * Şifre sıfırlama bağlantısı içeren e-posta gönderir.
 * Token süresi 15 dakika ile sınırlıdır ve tek kullanımlıktır.
 */
export async function sendPasswordResetEmail(opts: {
  name: string;
  email: string;
  token: string;
  language: string;
  company: CompanyInfo;
}): Promise<void> {
  if (!(await isSmtpAvailable(opts.company?.id))) return;

  const isEN = opts.language === "EN";
  const branding = companyToBranding(opts.company);
  const resetUrl = `${APP_URL}/reset-password?token=${opts.token}`;

  const subject = isEN
    ? "Password Reset — Security Awareness Training"
    : "Şifre Sıfırlama — Güvenlik Farkındalık Eğitimi";

  const heading = isEN ? `Hello ${opts.name},` : `Merhaba ${opts.name},`;

  const bodyHtml = isEN
    ? `<p style="margin:0 0 12px">A password reset was requested for your account.</p>
       <p style="margin:0 0 12px">Click the button below to set a new password. This link expires in <strong>15 minutes</strong> and can only be used once.</p>`
    : `<p style="margin:0 0 12px">Hesabınız için bir şifre sıfırlama talebinde bulunuldu.</p>
       <p style="margin:0 0 12px">Yeni bir şifre belirlemek için aşağıdaki butona tıklayın. Bu bağlantının süresi <strong>15 dakika</strong> içinde dolar ve yalnızca bir kez kullanılabilir.</p>`;

  const ignoreNote = isEN
    ? "If you did not request a password reset, please ignore this email."
    : "Eğer şifre sıfırlama talebinde bulunmadıysanız, bu e-postayı dikkate almayın.";

  const preheader = isEN
    ? `A password reset was requested for your account.`
    : `Hesabınız için bir şifre sıfırlama talebinde bulunuldu.`;

  const { html, text } = renderBrandedEmail({
    branding,
    heading,
    bodyHtml,
    preheader,
    ctaLabel: isEN ? "Reset Password" : "Şifre Sıfırla",
    ctaUrl: resetUrl,
    footerNote: ignoreNote,
  });

  await sendMail({
    to: opts.email,
    subject,
    html,
    text,
    branding,
    replyTo: opts.company?.emailFrom || undefined,
    autoSubmittedHeader: "auto-generated",
    forceSystemSmtp: true,
  });
}
