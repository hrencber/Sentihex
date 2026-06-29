import { cache } from "react";
import { getSession, type SessionPayload } from "@/lib/session";

/**
 * Oturumu JWT'den okur. JWT, HMAC-SHA256 ile imzalanmıştır ve kullanıcının
 * güncel bilgilerini içerir (userId, email, name, role, language, companyId,
 * companyName). Admin kullanıcı düzenleme işlemleri (setLanguage, kullanıcı
 * güncelleme) oturum çerezini yenilediği için JWT her zaman günceldir.
 *
 * Daha önce bu fonksiyon her çağrıldığında DB'den kullanıcı verisini taze
 * olarak çekiyordu. Bu, Neon'a yapılan her network round-trip'i yaklaşık
 * 150 ms ekliyordu ve sayfa yüklemelerinin %99'unda gereksizdi çünkü JWT
 * verisi zaten günceldi. Kaldırıldı — bunun yerine doğrudan JWT kullanılıyor.
 *
 * React.cache() ile sarılıdır, böylece aynı render geçişinde layout
 * ve sayfa tarafından iki kez çağrıldığında JWT çözümlemesi tekrarlanmaz.
 */
async function getFreshSessionImpl(): Promise<SessionPayload | null> {
  return getSession();
}

/**
 * Request-scoped memoized version.
 * Within a single request, multiple calls return the same memoized result.
 * Eliminates duplicate JWT decode across layout + page within one render pass.
 */
export const getFreshSession = cache(getFreshSessionImpl);
