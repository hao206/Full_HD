const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding CampusForge database...');

  // ─── Tạo admin mặc định ──────────────────────────────────
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin12';
  const adminUsername = process.env.ADMIN_USERNAME || 'admin12';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@campusforge.vn';

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      username: adminUsername,
      email: adminEmail,
      passwordHash,
      systemRole: 'admin',
      bio: 'Quản trị viên hệ thống CampusForge',
    },
  });

  console.log(`✅ Admin tạo thành công: ${admin.username} (${admin.email})`);
  console.log(`   Mật khẩu: ${adminPassword}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed thất bại:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
