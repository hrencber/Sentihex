"use client";

import { useEffect } from "react";

/** Service worker'ı kaydeder (PWA kurulabilirliği + çevrimdışı dayanıklılık). */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    // Geliştirme sırasında da kaydedilir; üretimde de çalışır.
    const onLoad = () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.warn("Service worker kaydı başarısız:", err);
      });
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad);
    return () => window.removeEventListener("load", onLoad);
  }, []);

  return null;
}
