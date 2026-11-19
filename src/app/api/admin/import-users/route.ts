import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveDepartmentFields } from "@/lib/departments";
import bcrypt from "bcryptjs";
import * as XLSX from "xlsx";
import { sendWelcomeEmail } from "@/lib/emails";
import { createAccountSetupToken } from "@/lib/setup-token";
import { authorizeApiAdmin } from "@/lib/auth/authorization";

export async function POST(req: NextRequest) {
  const session = await authorizeApiAdmin();
  if (session instanceof NextResponse) return session;

  const formData = await req.formData();
  const file = formData.get("file") as File;
  const companyId = formData.get("companyId") as string;
  if (!file) return NextResponse.json({ error: "Dosya gerekli." }, { status: 400 });
  if (!companyId) return NextResponse.json({ error: "Şirket seçimi gerekli." }, { status: 400 });

  // Hedef şirketi doğrula
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    return NextResponse.json({ error: "Seçilen şirket bulunamadı." }, { status: 400 });
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<{
    name: string;
    email: string;
    department?: string;
    password: string;
    language?: string;
  }>(sheet);

  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];
  const welcomeQueue: { userId: string; name: string; email: string; language: string }[] = [];

  for (const row of rows) {
    if (!row.name || !row.email || !row.password) {
      errors.push(`Satır atlandı: eksik alan — ${JSON.stringify(row)}`);
      skipped++;
      continue;
    }

    const existing = await prisma.user.findUnique({ where: { email: row.email } });
    if (existing) {
      skipped++;
      continue;
    }

    // Departman zorunlu: TR/EN adı ya da anahtarıyla eşleşmeli
    const deptFields = await resolveDepartmentFields(row.department ? String(row.department) : null);
    if (!deptFields.departmentId) {
      errors.push(`Satır atlandı: geçersiz/eksik departman "${row.department ?? ""}" — ${row.email}`);
      skipped++;
      continue;
    }

    try {
      const hashed = await bcrypt.hash(String(row.password), 10);
      const lang = String(row.language ?? "").trim().toUpperCase();
      const normalizedLang = lang === "EN" || lang === "İNGİLİZCE" || lang === "INGILIZCE" ? "EN" : "TR";
      const created = await prisma.user.create({
        data: {
          name: String(row.name),
          email: String(row.email),
          password: hashed,
          ...deptFields,
          language: normalizedLang,
          role: "USER",
          companyId,
        },
        select: { id: true },
      });
      welcomeQueue.push({
        userId: created.id,
        name: String(row.name),
        email: String(row.email),
        language: normalizedLang,
      });
      imported++;
    } catch (e) {
      errors.push(`${row.email}: ${(e as Error).message}`);
      skipped++;
    }
  }

  // İçe aktarılan kullanıcılara hoş geldin e-postalarını yanıttan sonra gönder
  if (welcomeQueue.length > 0) {
    const companyInfo = {
      name: company.name,
      logoUrl: company.logoUrl,
      primaryColor: company.primaryColor,
      emailFrom: company.emailFrom,
      deadline: company.deadline,
      id: company.id,
    };
    after(async () => {
      for (const u of welcomeQueue) {
        try {
          const setupToken = await createAccountSetupToken(u.userId);
          await sendWelcomeEmail({
            name: u.name,
            email: u.email,
            setupToken,
            language: u.language,
            company: companyInfo,
          });
        } catch (e) {
          console.error(`Hoş geldin e-postası gönderilemedi (${u.email}):`, e);
        }
      }
    });
  }

  return NextResponse.json({ imported, skipped, errors });
}
