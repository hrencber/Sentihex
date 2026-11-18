import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Geliştirici göstergesini (sol alttaki "N") gizle — normal kullanıcılar görmemeli
  devIndicators: false,
  // Sunucu tarafı sertifika PDF'i logoları (ve varsa Poppins fontunu) diskten okur;
  // bu dosyaları ilgili sunucu fonksiyonlarının paketine dahil et.
  outputFileTracingIncludes: {
    "/api/certificate": ["./public/certificate/**/*", "./src/assets/fonts/**/*"],
    "/api/quiz/submit": ["./public/certificate/**/*", "./src/assets/fonts/**/*"],
  },
};

export default nextConfig;
