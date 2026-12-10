// Video şablonlarını üretir:  node video-templates/_kaynak/build.mjs
// Çıktı: video-templates/{gmail,outlook}/{tr,en}/NN-ad.html + video-templates/index.html
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "..");
const read = (f) => readFileSync(join(SRC, f), "utf8");

const scenariosJs = read("scenarios.js") + "\n" + read("scenarios-new.js");
const runtimeJs = read("runtime.js");
const sharedCss = read("shared.css");
const clients = {
  gmail: { js: read("gmail.js"), css: read("gmail.css"), label: "Gmail" },
  outlook: { js: read("outlook.js"), css: read("outlook.css"), label: "Outlook" },
};

// Senaryo listesini (dosya adları için) Node içinde oku
const sandbox = { window: {} };
vm.runInNewContext(scenariosJs, sandbox);
const list = sandbox.window.SCENARIOS.list;

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">`;
const ICONS = `<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20,400,0..1,0&display=block" rel="stylesheet">`;

const fileName = (s, lang) => `${s.no}-${s.slug[lang]}.html`;

function page(client, s, lang) {
  const c = clients[client];
  return `<!DOCTYPE html>
<html lang="${lang.toLowerCase()}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${s.subject[lang].replace(/</g, "&lt;")}</title>
${FONTS}
${client === "gmail" ? ICONS : ""}
<style>
${sharedCss}
${c.css}
</style>
</head>
<body>
<div id="app"></div>
<script>window.SCENARIO_ID=${JSON.stringify(s.id)};window.DEFAULT_LANG=${JSON.stringify(lang)};</script>
<script>
${scenariosJs}
</script>
<script>
${c.js}
</script>
<script>
${runtimeJs}
</script>
</body>
</html>
`;
}

for (const client of Object.keys(clients)) {
  rmSync(join(OUT, client), { recursive: true, force: true });
  for (const lang of ["TR", "EN"]) {
    const dir = join(OUT, client, lang.toLowerCase());
    mkdirSync(dir, { recursive: true });
    for (const s of list) writeFileSync(join(dir, fileName(s, lang)), page(client, s, lang));
  }
}

/* ------------------------------------------------ index.html */
const row = (s) => {
  const v = s.verdict === "PHISHING"
    ? '<span class="v bad">Kimlik avı / Phishing</span>'
    : '<span class="v good">Güvenli / Legitimate</span>';
  const links = ["gmail", "outlook"].map((cl) =>
    ["TR", "EN"].map((lg) => `<a href="${cl}/${lg.toLowerCase()}/${fileName(s, lg)}">${clients[cl].label} ${lg}</a>`).join("")
  ).join("");
  const src = s.id.startsWith("s") ? `Quiz ${s.id.slice(1)}. soru` : s.reference ? "Gerçek e-posta" : "Yeni senaryo";
  return `<tr${s.reference ? ' class="ref"' : ""}><td class="no">${s.no}</td><td><b>${s.title.TR}</b><small>${s.title.EN}</small></td><td class="src">${src}</td><td>${v}</td><td class="n">${s.flags.length}</td><td class="links">${links}</td></tr>`;
};

const index = `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><title>Sentihex — Video şablonları</title>
<style>
body{margin:0;padding:40px;background:#f6f8fb;color:#0f172a;font:15px/1.55 "Segoe UI",Roboto,Arial,sans-serif}
h1{margin:0;font-size:26px}
.sub{margin:6px 0 26px;color:#475569}
table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,.08)}
th{padding:12px 14px;background:#0f172a;color:#e2e8f0;text-align:left;font-size:13px;font-weight:600}
td{padding:12px 14px;border-top:1px solid #eef2f7;vertical-align:middle}
td small{display:block;color:#64748b;font-size:12px}
tr.ref td{background:#fafcff}
.no{font-weight:700;color:#64748b;width:40px}
.n{text-align:center;width:70px}
.src{font-size:13px;color:#475569;white-space:nowrap}
.v{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}
.v.bad{background:#fef2f2;color:#b91c1c}.v.good{background:#f0fdf4;color:#15803d}
.links a{display:inline-block;margin:2px 4px 2px 0;padding:5px 10px;border-radius:8px;background:#eef4ff;color:#1d4ed8;text-decoration:none;font-size:13px;font-weight:600;white-space:nowrap}
.links a:hover{background:#dbe7ff}
.keys{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:26px}
.box{padding:16px 18px;border-radius:14px;background:#fff;box-shadow:0 1px 3px rgba(15,23,42,.08)}
.box h3{margin:0 0 8px;font-size:15px}
kbd{display:inline-block;min-width:22px;padding:1px 7px;border-radius:6px;border:1px solid #cbd5e1;border-bottom-width:2px;background:#f8fafc;font:12px Consolas,monospace;text-align:center}
code{font:13px Consolas,monospace;background:#f1f5f9;padding:1px 5px;border-radius:5px}
ul{margin:0;padding-left:18px}
</style></head><body>
<h1>Sentihex — Phishing eğitim videosu şablonları</h1>
<p class="sub">15 senaryo; her biri Gmail ve Outlook e-posta görünümünde, Türkçe ve İngilizce ayrı dosya. Sayfalar yalnızca açık e-posta alanını gösterir (konu, gönderen, alıcı, gövde). Alıcı: Türkçe dosyalarda Ayşe Kaya, İngilizce dosyalarda John Sparkman. Gmail (waternet.com.tr) ad.soyad@ formatında, Outlook (purunity.co) adın baş harfi + soyad formatında: ayse.kaya@waternet.com.tr, akaya@purunity.co, john.sparkman@waternet.com.tr, jsparkman@purunity.co.</p>
<table>
<thead><tr><th>No</th><th>Senaryo</th><th>Kaynak</th><th>Doğru cevap</th><th>İpucu</th><th>Dosyalar</th></tr></thead>
<tbody>${list.map(row).join("")}</tbody>
</table>
<div class="keys">
  <div class="box"><h3>Kayıt sırasında kısayollar</h3><ul>
    <li><kbd>→</kbd> / <kbd>Space</kbd> sonraki ipucu, son adımda sonuç kartı</li>
    <li><kbd>←</kbd> önceki ipucu</li>
    <li><kbd>0</kbd> / <kbd>Esc</kbd> temiz görünüm</li>
    <li><kbd>L</kbd> Türkçe ↔ İngilizce</li>
    <li><kbd>?</kbd> kısayol yardımı (kayıtta kapalı tutun)</li></ul></div>
  <div class="box"><h3>Kayıt ipuçları</h3><ul>
    <li>Tarayıcıyı tam ekran yapın (<kbd>F11</kbd>); e-posta alanı sayfanın ortasında durur, kayıtta bu alanı kırpın. Okunurluk için %125 yakınlaştırma önerilir.</li>
    <li>Bağlantıların üzerine gelince gerçek adres sol altta görünür; tıklamak hiçbir yere gitmez.</li>
    <li>Gmail'de <i>Alıcı: ben ▾</i>, Outlook'ta gönderen adına tıklayınca gönderen ayrıntıları açılır.</li>
    <li>Fontlar ve Gmail ikonları internetten yüklenir; kayıt sırasında çevrimiçi olun.</li></ul></div>
  <div class="box"><h3>URL parametreleri</h3><ul>
    <li><code>?step=2</code> doğrudan 2. ipucuyla açar</li>
    <li><code>?name=Ad%20Soyad&amp;email=ad@waternet.com.tr</code> alıcıyı değiştirir</li>
    <li>Saatler sayfanın açıldığı ana göre hesaplanır ("12 dakika önce" gibi).</li></ul></div>
</div>
</body></html>
`;
writeFileSync(join(OUT, "index.html"), index);
console.log(`${list.length} senaryo × 2 istemci × 2 dil = ${list.length * 4} dosya + index.html`);
