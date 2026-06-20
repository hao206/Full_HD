const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const focalboardService = require('../services/focalboardService');
const { broadcastNotification } = require('../services/notificationService');

const prisma = new PrismaClient();

// GET /api/admin/stats
const getStats = async (req, res, next) => {
  try {
    const [totalUsers, totalProjects, activeProjects, recentUsers, recentProjects] = await Promise.all([
      prisma.user.count(),
      prisma.project.count(),
      prisma.project.count({ where: { status: 'active' } }),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, username: true, email: true, systemRole: true, createdAt: true, isLocked: true },
      }),
      prisma.project.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          owner: { select: { id: true, username: true } },
          _count: { select: { members: { where: { status: 'approved' } } } },
        },
      }),
    ]);

    res.json({
      stats: { totalUsers, totalProjects, activeProjects },
      recentUsers,
      recentProjects,
    });
  } catch (err) { next(err); }
};

// GET /api/admin/users
const getUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search || '';

    const where = search
      ? { OR: [{ username: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] }
      : {};

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true, username: true, email: true, avatarUrl: true,
          systemRole: true, isLocked: true, createdAt: true,
          _count: { select: { projectMembers: { where: { status: 'approved' } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: (page - 1) * limit,
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, total, page, limit });
  } catch (err) { next(err); }
};

// PUT /api/admin/users/:id/lock
const toggleLock = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return res.status(404).json({ error: 'Người dùng không tồn tại' });
    if (user.systemRole === 'admin') return res.status(403).json({ error: 'Không thể khoá tài khoản admin' });

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isLocked: !user.isLocked },
      select: { id: true, username: true, isLocked: true },
    });

    res.json({
      user: updated,
      message: updated.isLocked ? 'Đã khoá tài khoản' : 'Đã mở khoá tài khoản',
    });
  } catch (err) { next(err); }
};

// PUT /api/admin/users/:id/role
const updateSystemRole = async (req, res, next) => {
  try {
    const { role } = z.object({ role: z.enum(['admin', 'user']) }).parse(req.body);

    // Không được tự hạ quyền mình
    if (req.params.id === req.user.id && role === 'user') {
      return res.status(403).json({ error: 'Không thể tự hạ quyền admin của chính mình' });
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { systemRole: role },
      select: { id: true, username: true, systemRole: true },
    });

    res.json({ user: updated });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

// DELETE /api/admin/users/:id
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(403).json({ error: 'Không thể xoá tài khoản của chính mình' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return res.status(404).json({ error: 'Người dùng không tồn tại' });

    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ message: `Đã xoá tài khoản ${user.username}` });
  } catch (err) { next(err); }
};

// GET /api/admin/projects
const getProjects = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search || '';

    const where = search ? { name: { contains: search, mode: 'insensitive' } } : {};

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        include: {
          owner: { select: { id: true, username: true } },
          _count: { select: { members: { where: { status: 'approved' } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: (page - 1) * limit,
      }),
      prisma.project.count({ where }),
    ]);

    res.json({ projects, total, page, limit });
  } catch (err) { next(err); }
};

// DELETE /api/admin/projects/:id
const deleteProject = async (req, res, next) => {
  try {
    const project = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });

    if (project.focalboardBoardId) {
      await focalboardService.deleteBoard(project.focalboardBoardId);
    }

    await prisma.project.delete({ where: { id: req.params.id } });
    res.json({ message: `Đã xoá project "${project.name}"` });
  } catch (err) { next(err); }
};

// POST /api/admin/broadcast
const broadcast = async (req, res, next) => {
  try {
    const { title, body } = z.object({
      title: z.string().min(1).max(200),
      body: z.string().max(2000).optional(),
    }).parse(req.body);

    const allUsers = await prisma.user.findMany({
      where: { isLocked: false },
      select: { id: true },
    });

    const userIds = allUsers.map((u) => u.id);
    await broadcastNotification(userIds, { title, body, type: 'broadcast' });

    // Push realtime
    const io = req.app.get('io');
    if (io) {
      const notif = { title, body, type: 'broadcast', createdAt: new Date().toISOString() };
      userIds.forEach((uid) => io.to(`user:${uid}`).emit('notification:new', notif));
    }

    res.json({ message: `Đã gửi thông báo đến ${userIds.length} người dùng` });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

module.exports = { getStats, getUsers, toggleLock, updateSystemRole, deleteUser, getProjects, deleteProject, broadcast };
