const { PrismaClient } = require('@prisma/client');
const { v4: uuidv4 } = require('uuid');
const Redis = require('ioredis');

const prisma = new PrismaClient();
let redis = null;

// Khởi tạo Redis (graceful — nếu không có Redis thì chat bị tắt)
try {
  if (process.env.REDIS_URL) {
    redis = new Redis(process.env.REDIS_URL, {
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 2000)),
      enableOfflineQueue: false,
    });

    redis.on('connect', () => console.log('✅ Redis connected'));
    redis.on('error', (err) => {
      console.error('⚠️  Redis error (chat disabled):', err.message);
      redis = null;
    });
  } else {
    console.log('⚠️  REDIS_URL not set — ephemeral chat disabled');
  }
} catch (err) {
  console.error('⚠️  Redis init failed:', err.message);
}

/** Export để chatController dùng */
function getRedis() {
  return redis;
}

/**
 * Lấy danh sách tin nhắn hiện có trong room từ Redis
 */
async function getRoomMessages(projectId) {
  if (!redis) return [];
  try {
    const pattern = `chat:${projectId}:*`;
    const keys = await redis.keys(pattern);
    if (keys.length === 0) return [];

    const messages = await Promise.all(
      keys.map(async (key) => {
        const data = await redis.get(key);
        return data ? JSON.parse(data) : null;
      })
    );

    return messages
      .filter(Boolean)
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  } catch (err) {
    console.error('Redis getRoomMessages error:', err.message);
    return [];
  }
}

/**
 * Khởi tạo Socket.IO event handlers cho chat
 */
function initChatHandler(io) {
  io.on('connection', async (socket) => {
    const userId = socket.handshake.auth?.userId;
    const username = socket.handshake.auth?.username;

    if (userId) {
      // Join personal room cho notifications
      socket.join(`user:${userId}`);
    }

    // ─── Join project chat room ─────────────────────────────
    socket.on('chat:join', async ({ projectId }) => {
      if (!projectId || !userId) return;

      try {
        // Verify thành viên
        const member = await prisma.projectMember.findUnique({
          where: { projectId_userId: { projectId, userId } },
          include: { project: true },
        });

        if (!member || member.status !== 'approved') {
          socket.emit('chat:error', { message: 'Bạn không có quyền truy cập phòng chat này' });
          return;
        }

        socket.join(`project:${projectId}`);

        const project = member.project;

        // Gửi settings cho client
        socket.emit('chat:settings', {
          ttlSeconds: project.chatTtlSeconds,
          chatEnabled: project.chatEnabled,
        });

        // Gửi lịch sử hiện có (nếu Redis có dữ liệu)
        if (redis && project.chatEnabled) {
          const history = await getRoomMessages(projectId);
          socket.emit('chat:history', history);
        }

        socket.emit('chat:joined', { projectId, memberRole: member.projectRole });
      } catch (err) {
        console.error('chat:join error:', err.message);
        socket.emit('chat:error', { message: 'Lỗi khi vào phòng chat' });
      }
    });

    // ─── Send message ───────────────────────────────────────
    socket.on('chat:message', async ({ projectId, content }) => {
      if (!projectId || !userId || !content?.trim()) return;

      try {
        // Verify thành viên & lấy settings
        const member = await prisma.projectMember.findUnique({
          where: { projectId_userId: { projectId, userId } },
          include: { project: true, user: { select: { username: true, avatarUrl: true } } },
        });

        if (!member || member.status !== 'approved') return;
        if (!member.project.chatEnabled) {
          socket.emit('chat:error', { message: 'Chat đã bị tắt cho project này' });
          return;
        }

        const msgId = uuidv4();
        const message = {
          id: msgId,
          projectId,
          senderId: userId,
          senderName: member.user.username,
          senderAvatar: member.user.avatarUrl,
          senderRole: member.projectRole,
          customRoleName: member.customRoleName,
          content: content.trim(),
          timestamp: new Date().toISOString(),
        };

        // Lưu vào Redis với TTL
        if (redis) {
          const key = `chat:${projectId}:${msgId}`;
          const ttl = member.project.chatTtlSeconds || 86400;
          await redis.set(key, JSON.stringify(message), 'EX', ttl);
        }

        // Broadcast cho tất cả người trong room
        io.to(`project:${projectId}`).emit('chat:message', message);
      } catch (err) {
        console.error('chat:message error:', err.message);
        socket.emit('chat:error', { message: 'Lỗi khi gửi tin nhắn' });
      }
    });

    // ─── Leave room ─────────────────────────────────────────
    socket.on('chat:leave', ({ projectId }) => {
      if (projectId) socket.leave(`project:${projectId}`);
    });

    // ─── Disconnect ─────────────────────────────────────────
    socket.on('disconnect', () => {
      // Socket.IO tự xoá khỏi rooms khi disconnect
    });
  });

  console.log('✅ Socket.IO chat handler initialized');
}

module.exports = { initChatHandler, getRedis };
