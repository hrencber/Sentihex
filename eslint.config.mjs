import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Türkçe metinlerde kesme işareti (Quiz'e, Excel'den) çok yaygın — gürültüyü kapat
      "react/no-unescaped-entities": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Eğitim videosu için statik HTML şablonları (uygulamanın parçası değil)
    "video-templates/**",
  ]),
]);

export default eslintConfig;
