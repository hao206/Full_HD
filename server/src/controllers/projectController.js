const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const { v4: uuidv4 } = require('uuid');
const focalboardService = require('../services/focalboardService');
const { createNotification } = require('../services/notificationService');

const prisma = new PrismaClient();

/** Generate mã project CF-XXXX-XXXX */
function generateProjectCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const part = (len) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `CF-${part(4)}-${part(4)}`;
}

const createProjectSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().max(2000).optional(),
  overallDeadline: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().nullable(),
});

const updateProjectSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  description: z.string().max(2000).optional().nullable(),
  overallDeadline: z.string().optional().nullable(),
  status: z.enum(['active', 'completed', 'archived']).optional(),
  deadlineReminderDays: z.number().int().min(1).max(30).optional(),
  chatTtlSeconds: z.number().int().optional(),
  chatEnabled: z.boolean().optional(),
});

// GET /api/projects — Projects của user hiện tại
const getMyProjects = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const memberships = await prisma.projectMember.findMany({
      where: { userId, status: 'approved' },
      include: {
        project: {
          include: {
            owner: { select: { id: true, username: true, avatarUrl: true } },
            members: { where: { status: 'approved' }, select: { id: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const projects = memberships.map((m) => ({
      ...m.project,
      myRole: m.projectRole,
      customRoleName: m.customRoleName,
      memberCount: m.project.members.length,
    }));

    res.json({ projects });
  } catch (err) {
    next(err);
  }
};

// POST /api/projects — Tạo project mới
const createProject = async (req, res, next) => {
  try {
    const data = createProjectSchema.parse(req.body);
    const userId = req.user.id;

    // Generate unique project code
    let projectCode;
    let isUnique = false;
    while (!isUnique) {
      projectCode = generateProjectCode();
      const existing = await prisma.project.findUnique({ where: { projectCode } });
      if (!existing) isUnique = true;
    }

    // Tạo project trong DB
    const project = await prisma.project.create({
      data: {
        name: data.name,
        description: data.description || null,
        ownerId: userId,
        projectCode,
        overallDeadline: data.overallDeadline ? new Date(data.overallDeadline) : null,
      },
    });

    // Gán user là leader
    await prisma.projectMember.create({
      data: {
        projectId: project.id,
        userId,
        projectRole: 'leader',
        status: 'approved',
        joinedAt: new Date(),
      },
    });

    // Tạo Focalboard board
    const boardResult = await focalboardService.createBoardForProject(project.id, project.name);
    if (boardResult.boardId) {
      await prisma.project.update({
        where: { id: project.id },
        data: { focalboardBoardId: boardResult.boardId },
      });
    }

    const fullProject = await prisma.project.findUnique({
      where: { id: project.id },
      include: {
        owner: { select: { id: true, username: true, avatarUrl: true } },
      },
    });

    res.status(201).json({ project: fullProject });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0].message });
    }
    next(err);
  }
};

// GET /api/projects/:id — Chi tiết project
const getProject = async (req, res, next) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        owner: { select: { id: true, username: true, avatarUrl: true } },
        members: {
          include: {
            user: { select: { id: true, username: true, email: true, avatarUrl: true } },
          },
          orderBy: { joinedAt: 'asc' },
        },
        phases: { orderBy: { orderIndex: 'asc' } },
        customRoles: true,
      },
    });

    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });

    res.json({ project });
  } catch (err) {
    next(err);
  }
};

// PUT /api/projects/:id — Cập nhật project
const updateProject = async (req, res, next) => {
  try {
    const data = updateProjectSchema.parse(req.body);

    const updated = await prisma.project.update({
      where: { id: req.params.id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.overallDeadline !== undefined && {
          overallDeadline: data.overallDeadline ? new Date(data.overallDeadline) : null,
        }),
        ...(data.status && { status: data.status }),
        ...(data.deadlineReminderDays && { deadlineReminderDays: data.deadlineReminderDays }),
        ...(data.chatTtlSeconds !== undefined && { chatTtlSeconds: data.chatTtlSeconds }),
        ...(data.chatEnabled !== undefined && { chatEnabled: data.chatEnabled }),
      },
    });

    res.json({ project: updated });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0].message });
    }
    next(err);
  }
};

// DELETE /api/projects/:id — Xoá project
const deleteProject = async (req, res, next) => {
  try {
    const project = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!project) return res.status(404).json({ error: 'Project không tồn tại' });

    // Chỉ owner mới xoá được
    if (project.ownerId !== req.user.id && req.user.systemRole !== 'admin') {
      return res.status(403).json({ error: 'Chỉ nhóm trưởng mới có thể xoá project' });
    }

    // Xoá Focalboard board
    if (project.focalboardBoardId) {
      await focalboardService.deleteBoard(project.focalboardBoardId);
    }

    await prisma.project.delete({ where: { id: req.params.id } });
    res.json({ message: 'Đã xoá project thành công' });
  } catch (err) {
    next(err);
  }
};

// POST /api/projects/join — Tham gia bằng mã
const joinByCode = async (req, res, next) => {
  try {
    const { projectCode } = z.object({ projectCode: z.string().min(1) }).parse(req.body);
    const userId = req.user.id;

    const project = await prisma.project.findUnique({ where: { projectCode } });
    if (!project) return res.status(404).json({ error: 'Mã project không hợp lệ' });
    if (project.status !== 'active') return res.status(400).json({ error: 'Project này không còn nhận thành viên mới' });

    // Kiểm tra đã tham gia chưa
    const existing = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: project.id, userId } },
    });

    if (existing) {
      if (existing.status === 'approved') return res.status(409).json({ error: 'Bạn đã là thành viên của project này' });
      if (existing.status === 'pending') return res.status(409).json({ error: 'Yêu cầu của bạn đang chờ phê duyệt' });
    }

    await prisma.projectMember.create({
      data: { projectId: project.id, userId, status: 'pending' },
    });

    // Thông báo cho nhóm trưởng & phó
    const leaders = await prisma.projectMember.findMany({
      where: {
        projectId: project.id,
        status: 'approved',
        projectRole: { in: ['leader', 'vice'] },
      },
    });

    const io = req.app.get('io');
    for (const leader of leaders) {
      const notif = await createNotification(leader.userId, {
        projectId: project.id,
        title: `Yêu cầu tham gia mới: ${project.name}`,
        body: `${req.user.username} muốn tham gia dự án "${project.name}"`,
        type: 'join_request',
      });
      if (io && notif) {
        io.to(`user:${leader.userId}`).emit('notification:new', notif);
      }
    }

    res.status(201).json({
      message: 'Gửi yêu cầu thành công! Chờ nhóm trưởng phê duyệt.',
      project: { id: project.id, name: project.name },
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0].message });
    }
    next(err);
  }
};

// GET /api/projects/:id/pending — Danh sách yêu cầu chờ
const getPendingRequests = async (req, res, next) => {
  try {
    const pending = await prisma.projectMember.findMany({
      where: { projectId: req.params.id, status: 'pending' },
      include: {
        user: { select: { id: true, username: true, email: true, avatarUrl: true, bio: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ pending });
  } catch (err) {
    next(err);
  }
};

// POST /api/projects/:id/approve/:userId
const approveRequest = async (req, res, next) => {
  try {
    const { id: projectId, userId } = req.params;

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      include: { project: true, user: true },
    });

    if (!member || member.status !== 'pending') {
      return res.status(404).json({ error: 'Yêu cầu không tồn tại hoặc đã được xử lý' });
    }

    const updated = await prisma.projectMember.update({
      where: { projectId_userId: { projectId, userId } },
      data: { status: 'approved', joinedAt: new Date() },
    });

    // Sync lên Focalboard
    if (member.project.focalboardBoardId) {
      await focalboardService.addMemberToBoard(
        member.project.focalboardBoardId,
        userId,
        focalboardService.mapRoleToFocalboard(updated.projectRole)
      );
    }

    // Thông báo cho người được phê duyệt
    const io = req.app.get('io');
    const notif = await createNotification(userId, {
      projectId,
      title: `Bạn đã được chấp nhận vào "${member.project.name}"`,
      body: `Chào mừng bạn đến với dự án "${member.project.name}"! Bạn có thể bắt đầu làm việc ngay bây giờ.`,
      type: 'join_request',
    });
    if (io && notif) io.to(`user:${userId}`).emit('notification:new', notif);

    res.json({ message: 'Đã phê duyệt thành viên', member: updated });
  } catch (err) {
    next(err);
  }
};

// POST /api/projects/:id/reject/:userId
const rejectRequest = async (req, res, next) => {
  try {
    const { id: projectId, userId } = req.params;

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      include: { project: true },
    });

    if (!member || member.status !== 'pending') {
      return res.status(404).json({ error: 'Yêu cầu không tồn tại' });
    }

    await prisma.projectMember.update({
      where: { projectId_userId: { projectId, userId } },
      data: { status: 'rejected' },
    });

    // Thông báo từ chối
    const io = req.app.get('io');
    const notif = await createNotification(userId, {
      projectId,
      title: `Yêu cầu tham gia "${member.project.name}" bị từ chối`,
      body: `Yêu cầu tham gia dự án "${member.project.name}" của bạn chưa được chấp nhận.`,
      type: 'join_request',
    });
    if (io && notif) io.to(`user:${userId}`).emit('notification:new', notif);

    res.json({ message: 'Đã từ chối yêu cầu' });
  } catch (err) {
    next(err);
  }
};

// POST /api/projects/:id/regenerate-code
const regenerateCode = async (req, res, next) => {
  try {
    let projectCode;
    let isUnique = false;
    while (!isUnique) {
      projectCode = generateProjectCode();
      const existing = await prisma.project.findUnique({ where: { projectCode } });
      if (!existing) isUnique = true;
    }

    const updated = await prisma.project.update({
      where: { id: req.params.id },
      data: { projectCode },
    });

    res.json({ projectCode: updated.projectCode });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMyProjects, createProject, getProject, updateProject, deleteProject,
  joinByCode, getPendingRequests, approveRequest, rejectRequest, regenerateCode,
};
