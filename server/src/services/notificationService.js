const { PrismaClient } = require('@prisma/client');
const cron = require('node-cron');

const prisma = new PrismaClient();

/**
 * Tạo thông báo cho một user
 */
async function createNotification(userId, { projectId = null, title, body = null, type = null }) {
  try {
    return await prisma.notification.create({
      data: { userId, projectId, title, body, type },
    });
  } catch (err) {
    console.error('❌ createNotification error:', err.message);
  }
}

/**
 * Gửi thông báo cho nhiều user
 */
async function broadcastNotification(userIds, notificationData) {
  try {
    const notifications = userIds.map((userId) => ({
      userId,
      projectId: notificationData.projectId || null,
      title: notificationData.title,
      body: notificationData.body || null,
      type: notificationData.type || null,
    }));

    await prisma.notification.createMany({ data: notifications, skipDuplicates: false });
  } catch (err) {
    console.error('❌ broadcastNotification error:', err.message);
  }
}

/**
 * Push notification realtime qua Socket.IO
 */
function pushRealtimeNotification(io, userId, notification) {
  if (io) {
    io.to(`user:${userId}`).emit('notification:new', notification);
  }
}

/**
 * Cron job: chạy mỗi ngày 8h sáng để nhắc deadline project
 */
function startDeadlineCron() {
  // Chạy lúc 08:00 mỗi ngày
  cron.schedule('0 8 * * *', async () => {
    console.log('⏰ [CRON] Checking deadline reminders...');

    try {
      const projects = await prisma.project.findMany({
        where: {
          status: 'active',
          overallDeadline: { not: null },
        },
        include: {
          members: {
            where: { status: 'approved' },
            include: { user: true },
          },
        },
      });

      const today = new Date();

      for (const project of projects) {
        const deadline = new Date(project.overallDeadline);
        const daysLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));

        if (daysLeft === project.deadlineReminderDays || daysLeft === 1) {
          const memberUserIds = project.members.map((m) => m.userId);

          await broadcastNotification(memberUserIds, {
            projectId: project.id,
            title: `⏰ Deadline sắp đến: ${project.name}`,
            body: `Dự án "${project.name}" còn ${daysLeft} ngày đến deadline (${deadline.toLocaleDateString('vi-VN')})`,
            type: 'deadline_warn',
          });

          console.log(`  ✅ Nhắc deadline project "${project.name}" cho ${memberUserIds.length} thành viên`);
        }
      }
    } catch (err) {
      console.error('❌ [CRON] Deadline cron error:', err.message);
    }
  });

  console.log('✅ Deadline reminder cron started (08:00 daily)');
}

module.exports = { createNotification, broadcastNotification, pushRealtimeNotification, startDeadlineCron };
