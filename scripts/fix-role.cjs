const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
(async () => {
  try {
    // Check before
    const before = await prisma.user.findUnique({
      where: { email: "admin@sirket.com" },
      select: { id: true, email: true, role: true },
    });
    console.log("BEFORE:", JSON.stringify(before));

    // Update
    const result = await prisma.user.updateMany({
      where: { email: "admin@sirket.com" },
      data: { role: "FOUNDER" },
    });
    console.log(`UPDATED: ${result.count} row(s)`);

    // Check after
    const after = await prisma.user.findUnique({
      where: { email: "admin@sirket.com" },
      select: { id: true, email: true, role: true },
    });
    console.log("AFTER:", JSON.stringify(after));
  } catch (e) {
    console.error("ERROR:", e);
  } finally {
    await prisma.$disconnect();
  }
})();
