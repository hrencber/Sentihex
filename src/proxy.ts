import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import type { Role } from "@/generated/prisma/client";

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || "phishing-awareness-secret-key-2024"
);

// /sim ve /api/sim: phishing simülasyonu takip uçları — alıcılar giriş yapmamış olur.
// /api/cron kendi CRON_SECRET kontrolünü yapar; proxy burada route'a ulaşmasına izin verir.
const publicPaths = ["/login", "/reset-password", "/sim", "/api/sim", "/api/cron"];
const adminPaths = ["/admin"];

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (publicPaths.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const token = req.cookies.get("pa_session")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    const { payload } = await jwtVerify(token, SECRET);
    // 2FA zorunluluğundan önce açılmış (mfa iddiası olmayan) oturumlar geçersiz
    if (payload.mfa !== true) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    const role = payload.role as Role;

    if (adminPaths.some((p) => pathname.startsWith(p)) && role === "USER") {
      return NextResponse.redirect(new URL("/trainings", req.url));
    }

    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", req.url));
  }
}

export const config = {
  // Statik dosyaları (uzantısı olan yollar) ve _next varlıklarını dışla
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/video-progress|.*\\..*).*)"],
};
