// Minimal service worker — yalnızca PWA kurulabilirliği için.
//
// Bilinçli olarak `fetch` olayını DİNLEMEZ: tüm istekler doğrudan tarayıcıdan
// ağa gider. Eski sürüm sayfa gezinmelerini araya girip önbelleğe alıyordu;
// geçici bir ağ/çerez/yönlendirme sorununda kullanıcıya "This site can't be
// reached (ERR_FAILED)" gösterebiliyor ve kişisel veri içeren sayfaları
// (admin paneli vb.) cihazda saklıyordu. Chrome/Edge artık kurulabilirlik
// için fetch handler istemiyor.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Eski sürümün önbelleğe aldığı tüm sayfaları/varlıkları temizle
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});
