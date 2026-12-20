# Claude Sohbet Özeti

> Claude Code ile yapılan çalışmaların özeti (son güncelleme 2026-12-20). Yeni bilgisayarda Claude'a bağlam vermek için:
> "`PROJE_OZETI.md` ve `CHAT_OZETI.md` dosyalarını oku" demeniz yeterli.
> Şifre/anahtar içermez.

## Önceki oturumlarda yapılanlar (kısa)

- OmniHex → **Sentihex** rebrand, domain ve mail altyapısı (SPF/DKIM/DMARC), GitHub/Vercel taşıma.
- Herkese 2FA → sonra yalnızca FOUNDER/ADMIN için zorunlu, USER için isteğe bağlı.
- **Eğitim portalı**: departmanlar, iki dilli eğitimler (TR/EN/BOTH), eğitim bazlı son tarih ve sertifika.
- Admin paneli yeniden düzenlendi (Trainings, Quiz Scenarios, Simulations hub).
- Quiz sonuç sayfası: yanlış cevap, doğru cevap ve nedeni gösteriliyor; kullanıcı bazlı ilerleme sıfırlama.
- `production` / `staging` branch'leri, staging.sentihex.com + ayrı Neon staging DB.
- Kurumsal tema (palet, Poppins, logo) **sadece staging'de** (`7d4d608`), production'a alınmadı.

## Bu oturum (2026-12): Phishing eğitim videosu şablonları

**İstek:** Gerçek Gmail (TR) ve yeni Outlook (EN) ekran görüntülerine birebir benzeyen HTML şablonlar; quiz'e uygun senaryolar; video çekmek için.

**Sonuç:** `video-templates/` klasörü
- 15 senaryo × Gmail/Outlook × TR/EN = **60 bağımsız HTML** + `index.html`
- Sadece e-posta alanı görünür (konu, gönderen, alıcı, gövde, yanıt düğmeleri) — tam uygulama arayüzü yok, video için kırpılmış görünüm.
- Kaynak: `video-templates/_kaynak/` (`scenarios.js`, `scenarios-new.js`, `runtime.js`, `gmail.*`, `outlook.*`, `shared.css`) → `node build.mjs` ile üretilir.
- Zip: `video-templates/sentihex-video-senaryolari.zip` (git'e girmez, build sonrası yeniden oluşturulabilir).
- Kısayollar: → / Boşluk sonraki ipucu, ← önceki, 0 / Esc temiz görünüm, L dil değiştir, ? yardım. URL: `?step=N`, `?name=`, `?email=`.

**Kullanıcının koyduğu kurallar:**
- Türkçe dosyalar her zaman **waternet.com.tr**, format `ad.soyad@` → **Ayşe Kaya <ayse.kaya@waternet.com.tr>**
- İngilizce dosyalar her zaman **purunity.co**, format `baş harf + soyad@` → **John Sparkman <jsparkman@purunity.co>**
- Alıcı satırında asla "ben/me" yazmaz; her zaman Ad Soyad + adres.
- Outlook'ta gönderen satırında isim + adres birlikte görünür.
- Gönderen adı ile adresi mantıklı olmalı (ör. "Google" adı + cocacola@outlook.com gibi saçma eşleşmeler düzeltildi). Bilinçli bırakılanlar: Coca-Cola'nın rastgele toplu mail adresi, `googlehelpdesk@gmail.com`, 10–15 arası senaryoların saldırgan adresleri.

**Senaryolar:** 01 Google Doküman paylaşımı · 02 Coca-Cola hediye · 03 PayPal fatura · 04 OneDrive (gerçek) · 05 sahte Google şifre uyarısı · 06 devlet destekli saldırı · 07 ücretsiz Pixel daveti · 08 gerçek Google uyarısı · 09 gerçek GitHub şifre sıfırlama · 10 Microsoft 365 şifre süresi · 11 genel müdür hediye kartı · 12 DHL gümrük ücreti · 13 HTML ekli fatura · 14 Microsoft güvenlik kodu (gerçek) · 15 İK benzer alan adı.

## Bu oturum: Canlı quiz videolarla eşitlendi (`3eb4b29`)

- Soru 1, 3, 6, 9: gönderen ve linkler videodaki hâline getirildi (ör. sahte Google uyarısı artık `google.guvenlik.ekibi@outlook.com` → `google-hesap-kurtarma.helpdesk.ae`; PayPal göndereni "PayPal", 4 ipucu).
- **6 yeni soru (s11–s16):** Microsoft 365 şifre süresi, CEO hediye kartı, DHL gümrük, HTML ekli fatura, Microsoft güvenlik kodu (Güvenli), İK benzer alan adı. Quiz toplam **16 soru**.
- Alıcı satırı: "Ben" yerine giriş yapan çalışanın adı ve adresi.
- İpuçlarının kart kenarında kesilmesi düzeltildi (eski sorularda da vardı); bağlantı ipuçları yukarı açılır, URL çubuğu görünür kalır.
- Quiz süresi ve giriş metni 10 → **15 dakika**.
- Geçme oranı **%70 kalacak** (kullanıcı isteği) — kodda `PASS_RATIO = 0.7`, değiştirilmedi.

## Deploy durumu (2026-12-20)

- `production` = `3eb4b29` → sentihex.com (deploy başarılı)
- `staging` = `680ba9d` (production merge edildi, tema korunuyor) → staging.sentihex.com (deploy başarılı)

## Açık konular / kontrol edilmesi gerekenler

- Admin panelinden daha önce kaydedilmiş quiz metin override'ları veya farklı bir geçme yüzdesi varsa, koddaki yeni değerlerin önüne geçer. Canlı DB okunamadığı için kontrol edilmedi → Admin → Eğitimler / Quiz Senaryoları → Phishing Awareness'tan bakın.
- DB'deki eski `Company.emailFrom` / `CompanySmtp` kayıtlarında eski bir gönderen adresi kalmış olabilir.
- Vercel'de `NEXT_PUBLIC_BASE_URL` canlı değerinin `https://sentihex.com` olduğu teyit edilmedi.
- ESLint'te bilinen 1 eski uyarı: `reset-password.ts` içinde kullanılmayan `lang`.
