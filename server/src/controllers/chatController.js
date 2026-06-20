const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const { getRedis } = require('../socket/chatHandler');

const prisma = new PrismaClient();

// GET /api/projects/:id/chat-settings
const getChatSettings = async (req, res, next) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      select: { chatTtlSeconds: true, chatEnabled: true },
    });
    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });
    res.json({ chatTtlSeconds: project.chatTtlSeconds, chatEnabled: project.chatEnabled });
  } catch (err) { next(err); }
};

// PUT /api/projects/:id/chat-settings
const updateChatSettings = async (req, res, next) => {
  try {
    const { chatTtlSeconds, chatEnabled } = z.object({
      chatTtlSeconds: z.number().int().positive().optional(),
      chatEnabled: z.boolean().optional(),
    }).parse(req.body);

    const updated = await prisma.project.update({
      where: { id: req.params.id },
      data: {
        ...(chatTtlSeconds !== undefined && { chatTtlSeconds }),
        ...(chatEnabled !== undefined && { chatEnabled }),
      },
      select: { chatTtlSeconds: true, chatEnabled: true },
    });

    res.json(updated);
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

// DELETE /api/projects/:id/chat
const clearChat = async (req, res, next) => {
  try {
    const redis = getRedis();
    if (!redis) return res.status(503).json({ error: 'Chat service không khả dụng' });

    // Xoá tất cả tin nhắn của project này
    const pattern = `chat:${req.params.id}:*`;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }

    // Thông báo realtime cho tất cả người trong room
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${req.params.id}`).emit('chat:cleared', {
        clearedBy: req.user.username,
        clearedAt: new Date().toISOString(),
      });
    }

    res.json({ message: `Đã xoá ${keys.length} tin nhắn`, count: keys.length });
  } catch (err) { next(err); }
};

module.exports = { getChatSettings, updateChatSettings, clearChat };
