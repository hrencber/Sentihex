# Sentihex — Proje Özeti

> Başka bir bilgisayarda çalışmaya devam etmek için hazırlanmış özet (2026-12-20).
> **Bu dosyada hiçbir şifre, anahtar veya gizli değer yoktur.** Gizli değerler `.env*` dosyalarında ve Vercel'de durur.

## Ne bu proje?

Sentihex (eski adı OmniHex), şirket çalışanlarına yönelik **güvenlik farkındalık eğitim portalı ve phishing simülasyon platformu**.

- Canlı: **https://sentihex.com** — Staging: **https://staging.sentihex.com** (Vercel SSO korumalı)
- Repo: **github.com/hrencber/Sentihex** (private)
- Müşteri şirketleri: **Waternet** (Türkçe, `waternet.com.tr`) ve **Purunity** (İngilizce, `purunity.co`)

Ana parçalar:

| Alan | Açıklama |
|---|---|
| Phishing Awareness | Video + quiz (16 senaryo, geçme oranı %70), sertifika |
| Eğitim portalı | Departman bazlı video eğitimleri (TR / EN / BOTH), eğitim bazlı son tarih ve sertifika |
| Phishing simülasyonu | Kampanya oluşturma, mail gönderme, açılma/tıklama/form takibi |
| Admin paneli | Overview, Companies, Users, Reports, Trainings, Quiz Scenarios, Simulations, Audit Log, Settings |
| Video şablonları | `video-templates/` — eğitim videosu çekmek için statik Gmail/Outlook HTML'leri (uygulamanın parçası değil) |

## Teknoloji

- **Next.js 16.2** (App Router, `src/proxy.ts` = middleware) — ⚠️ Bu sürüm eski Next.js'ten farklı; kod yazmadan önce `node_modules/next/dist/docs/` okunmalı (bkz. `AGENTS.md`).
- **React 19**, Tailwind 4, TypeScript
- **Prisma 7** + `@prisma/adapter-pg`, veritabanı **Neon Postgres**
- **Vercel** (hosting, Blob storage — private store `sentihex-blob`)
- Mail: nodemailer, `noreply@sentihex.com` (cPanel, `host35.server.ae:465`)
- 2FA: TOTP (`otpauth`, `qrcode`) — FOUNDER/ADMIN için zorunlu, USER için isteğe bağlı

## Klasör yapısı (önemli yerler)

```
src/app/(user)/        çalışan sayfaları (dashboard, video, quiz, trainings, certificate)
src/app/admin/         admin paneli
src/app/api/           API route'ları (quiz/submit, sim, cron, certificate, ...)
src/components/scenarios/  quiz senaryo görselleri (index.tsx = s1–s10, extra.tsx = s11–s16)
src/lib/scenarios-meta.ts  quiz senaryo metinleri, doğru cevaplar, ipucu sayıları
src/lib/quiz.ts            PASS_RATIO = 0.7, quiz etiketleri
src/lib/phishing-quiz.ts   admin'in quiz ayarları (aç/kapa, metin override, geçme %)
prisma/schema.prisma       veritabanı şeması, prisma/migrations/
video-templates/_kaynak/   video şablonlarının kaynak kodu (build.mjs ile üretilir)
```

## Branch'ler ve deploy

| Branch | Ne olur |
|---|---|
| `production` | Push → Vercel **canlı** deploy (sentihex.com) |
| `staging` | Push → staging.sentihex.com (ayrı Neon `staging` DB branch'i) |

Çalışma düzeni: `production`'a commit + push → staging'e de istenirse `git checkout staging && git merge production && git push`.
Staging'de bir tema commit'i (`7d4d608`, kurumsal palet) var, production'da **yok** — bu bilinçli (kullanıcı isteği: tema sadece staging'de).

## Veritabanları (Neon, proje `Sentihex`)

| Ortam | Branch | Nereden kullanılır |
|---|---|---|
| Canlı | `production` | `.env` / `.env.local`, Vercel Production |
| Staging | `staging` | Vercel Preview (sadece `staging` git branch'i) |
| Lokal geliştirme | `dev-2fa` | `.env.development.local` (`npm run dev` bunu kullanır) |

⚠️ **Prisma CLI sadece `.env`'yi (CANLI DB) okur.** `prisma migrate` çalıştırırken dikkat; başka branch için `DIRECT_URL`'i elle verin.
Canlı DB'de değişiklik yalnızca açık istekle yapılır.

## Yeni bilgisayarda kurulum

1. **Node.js 24** kurun (bu bilgisayarda v24.22.3), Git kurun.
2. Projeyi alın:
   - GitHub'dan: `git clone https://github.com/hrencber/Sentihex.git`
   - veya bu klasörü kopyalayın (`node_modules` ve `.next` temizlendi, kopyalamak hızlı).
3. **Ortam değişkenleri** (`.env`, `.env.local`, `.env.development.local`) git'te **yok**:
   - Klasörü kopyaladıysanız zaten içinde gelir.
   - Clone yaptıysanız: eski bilgisayardan bu üç dosyayı güvenli bir yolla (USB vb.) taşıyın, ya da `npm i -g vercel` → `vercel login` → `vercel link` (ekip `purunitydev`, proje `sentihex`) → `vercel env pull .env.local --environment=development`.
4. `npm install` (otomatik olarak `prisma generate` da çalışır).
5. `npm run dev` → http://localhost:3000
6. Video şablonları önizleme: `node video-templates/_kaynak/serve.mjs` → http://localhost:4321

Faydalı araçlar (global): `gh` (GitHub CLI), `vercel`, `neonctl`. Her birine yeni bilgisayarda yeniden giriş yapmak gerekir.

## Komutlar

```
npm run dev            geliştirme sunucusu
npm run build          prisma generate + next build
npm run lint           eslint
npx tsc --noEmit       tip kontrolü
node video-templates/_kaynak/build.mjs   video şablonlarını yeniden üret (60 HTML + index)
```

## Bilinmesi gerekenler

- **Risk skoru ters:** eğitimi tamamlayan = 100, diğerleri = 0. Yüksek skor = düşük risk.
- **Sertifika dili şirkete göre:** Waternet → TR + Waternet logosu, Purunity → EN + Purunity logosu.
- **Quiz:** 16 soru, %70 geçme (16 soruda 12 doğru). Admin → Eğitimler → Phishing Awareness'tan geçme yüzdesi ve soru metinleri değiştirilebilir; kaydedilen değer koddaki varsayılanın önüne geçer.
- **Quiz alıcı satırı:** e-postalarda alıcı olarak giriş yapmış çalışanın kendi adı/adresi görünür. 16. soru (İK) çalışanın şirket alan adından tek harf farklı sahte alan adı üretir.
- **Staging** SMTP ve Blob store'u canlı ile ortak — staging'den gerçek mail gidebilir.
- **FOUNDER 2FA sıfırlama** sadece veritabanından yapılabilir (admin panelinde FOUNDER detay sayfası yok).
- Test hesabı: `admin@sentihex.com` (FOUNDER). Şifresi kullanıcıda, hiçbir dosyaya yazılmaz.
- Mail DNS kayıtları **my.aeserver.com → DNS Management**'tan yönetilir (cPanel Zone Editor değil).

Ayrıntılı geçmiş için: `CHAT_OZETI.md`. Eski raporlar: `ARCHITECTURE_REVIEW.md`, `SECURITY_REPORT.md`, `TECH_DEBT_REPORT.md`, `PERFORMANCE_REPORT.md`, `PROJECT_BACKLOG.md`.
