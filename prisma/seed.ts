import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  // Varsayılan şirket (multi-tenancy temeli)
  const company = await prisma.company.upsert({
    where: { name: "Demo Şirket" },
    update: {},
    create: {
      name: "Demo Şirket",
      primaryColor: "#2563eb",
      deadline: new Date("2026-07-30T23:59:59"),
    },
  });
  console.log(`✓ Şirket: ${company.name}`);

  // Admin kullanıcı — global yönetici, bir şirkete bağlı değil (companyId null)
  const adminPassword = await bcrypt.hash("Admin123!", 10);
  await prisma.user.upsert({
    where: { email: "admin@sirket.com" },
    update: { role: "FOUNDER" },
    create: {
      name: "System Administrator",
      email: "admin@sirket.com",
      password: adminPassword,
      role: "FOUNDER",
      language: "TR",
    },
  });
  console.log("✓ Admin kullanıcı: admin@sirket.com / Admin123!");

  // Test çalışanı — Demo Şirket'e bağlı
  const empPassword = await bcrypt.hash("Test123!", 10);
  await prisma.user.upsert({
    where: { email: "test@sirket.com" },
    update: { companyId: company.id },
    create: {
      name: "Test Kullanıcı",
      email: "test@sirket.com",
      password: empPassword,
      role: "USER",
      department: "IT",
      language: "TR",
      companyId: company.id,
    },
  });
  console.log("✓ Test çalışan: test@sirket.com / Test123!");

  // Backfill: şirketi olmayan tüm çalışanları varsayılan şirkete ata
  const backfilled = await prisma.user.updateMany({
    where: { role: "USER", companyId: null },
    data: { companyId: company.id },
  });
  if (backfilled.count > 0) {
    console.log(`✓ ${backfilled.count} çalışan Demo Şirket'e atandı (backfill)`);
  }

  console.log("ℹ Quiz senaryoları artık kodda (src/components/scenarios) — seed gerekmez.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
