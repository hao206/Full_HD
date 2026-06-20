const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const focalboardService = require('../services/focalboardService');
const { createNotification } = require('../services/notificationService');

const prisma = new PrismaClient();

// GET /api/projects/:id/members
const getMembers = async (req, res, next) => {
  try {
    const members = await prisma.projectMember.findMany({
      where: { projectId: req.params.id, status: 'approved' },
      include: {
        user: { select: { id: true, username: true, email: true, avatarUrl: true, bio: true } },
      },
      orderBy: { joinedAt: 'asc' },
    });
    res.json({ members });
  } catch (err) {
    next(err);
  }
};

// PUT /api/projects/:id/members/:userId/role
const updateRole = async (req, res, next) => {
  try {
    const { id: projectId, userId } = req.params;
    const { role, customRoleName } = z.object({
      role: z.enum(['leader', 'vice', 'member', 'custom']),
      customRoleName: z.string().max(50).optional(),
    }).parse(req.body);

    // Không thể đổi role của leader (chỉ leader mới có thể chuyển quyền)
    const target = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      include: { project: true },
    });

    if (!target) return res.status(404).json({ error: 'Thành viên không tồn tại' });

    // Vice không thể thay đổi role của leader
    if (target.projectRole === 'leader' && req.projectMember.projectRole === 'vice') {
      return res.status(403).json({ error: 'Nhóm phó không thể thay đổi vai trò của nhóm trưởng' });
    }

    // Nếu role mới là leader → chuyển leader cũ thành member
    if (role === 'leader') {
      const currentLeader = await prisma.projectMember.findFirst({
        where: { projectId, projectRole: 'leader', status: 'approved' },
      });
      if (currentLeader && currentLeader.userId !== userId) {
        await prisma.projectMember.update({
          where: { id: currentLeader.id },
          data: { projectRole: 'member' },
        });
        // Cập nhật owner của project
        await prisma.project.update({
          where: { id: projectId },
          data: { ownerId: userId },
        });
      }
    }

    const updated = await prisma.projectMember.update({
      where: { projectId_userId: { projectId, userId } },
      data: {
        projectRole: role,
        customRoleName: role === 'custom' ? customRoleName : null,
      },
    });

    // Sync Focalboard role
    if (target.project.focalboardBoardId) {
      await focalboardService.updateMemberRole(
        target.project.focalboardBoardId,
        userId,
        focalboardService.mapRoleToFocalboard(role)
      );
    }

    res.json({ member: updated });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

// DELETE /api/projects/:id/members/:userId
const removeMember = async (req, res, next) => {
  try {
    const { id: projectId, userId } = req.params;

    const target = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      include: { project: true, user: true },
    });

    if (!target || target.status !== 'approved') {
      return res.status(404).json({ error: 'Thành viên không tồn tại' });
    }

    // Không thể xoá leader
    if (target.projectRole === 'leader') {
      return res.status(403).json({ error: 'Không thể xoá nhóm trưởng. Hãy chuyển quyền trước.' });
    }

    // Vice không thể xoá vice khác
    if (target.projectRole === 'vice' && req.projectMember.projectRole === 'vice') {
      return res.status(403).json({ error: 'Nhóm phó không thể xoá nhóm phó khác' });
    }

    await prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });

    // Sync Focalboard
    if (target.project.focalboardBoardId) {
      await focalboardService.removeMemberFromBoard(target.project.focalboardBoardId, userId);
    }

    // Thông báo cho thành viên bị xoá
    const io = req.app.get('io');
    const notif = await createNotification(userId, {
      projectId,
      title: `Bạn đã bị xoá khỏi "${target.project.name}"`,
      body: `Bạn không còn là thành viên của dự án "${target.project.name}".`,
      type: 'kicked',
    });
    if (io && notif) io.to(`user:${userId}`).emit('notification:new', notif);

    res.json({ message: 'Đã xoá thành viên' });
  } catch (err) {
    next(err);
  }
};

// POST /api/projects/:id/members/:userId/score
const scoreMemeber = async (req, res, next) => {
  try {
    const { id: projectId, userId } = req.params;
    const { score, scoreNote } = z.object({
      score: z.number().min(0).max(10),
      scoreNote: z.string().max(1000).optional(),
    }).parse(req.body);

    const updated = await prisma.projectMember.update({
      where: { projectId_userId: { projectId, userId } },
      data: { score, scoreNote: scoreNote || null },
    });

    // Thông báo cho người được chấm điểm
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    const io = req.app.get('io');
    const notif = await createNotification(userId, {
      projectId,
      title: `Bạn được chấm điểm trong "${project?.name}"`,
      body: `Điểm đánh giá của bạn: ${score}/10${scoreNote ? ` — ${scoreNote}` : ''}`,
      type: 'submission',
    });
    if (io && notif) io.to(`user:${userId}`).emit('notification:new', notif);

    res.json({ member: updated });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

// GET /api/projects/:id/custom-roles
const getCustomRoles = async (req, res, next) => {
  try {
    const roles = await prisma.customRole.findMany({
      where: { projectId: req.params.id },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ roles });
  } catch (err) { next(err); }
};

// POST /api/projects/:id/custom-roles
const createCustomRole = async (req, res, next) => {
  try {
    const { roleName, permissions } = z.object({
      roleName: z.string().min(1).max(50),
      permissions: z.record(z.boolean()).optional().default({}),
    }).parse(req.body);

    const role = await prisma.customRole.create({
      data: { projectId: req.params.id, roleName, permissions },
    });
    res.status(201).json({ role });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

// PUT /api/projects/:id/custom-roles/:roleId
const updateCustomRole = async (req, res, next) => {
  try {
    const { roleName, permissions } = z.object({
      roleName: z.string().min(1).max(50).optional(),
      permissions: z.record(z.boolean()).optional(),
    }).parse(req.body);

    const role = await prisma.customRole.update({
      where: { id: req.params.roleId },
      data: { ...(roleName && { roleName }), ...(permissions && { permissions }) },
    });
    res.json({ role });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

// DELETE /api/projects/:id/custom-roles/:roleId
const deleteCustomRole = async (req, res, next) => {
  try {
    await prisma.customRole.delete({ where: { id: req.params.roleId } });
    res.json({ message: 'Đã xoá vai trò' });
  } catch (err) { next(err); }
};

module.exports = {
  getMembers, updateRole, removeMember, scoreMemeber,
  getCustomRoles, createCustomRole, updateCustomRole, deleteCustomRole,
};
