const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Kiểm tra role của user trong một project cụ thể
 * @param {...string} roles - Danh sách role được phép (leader, vice, member)
 */
const requireProjectRole = (...roles) => {
  return async (req, res, next) => {
    try {
      const projectId = req.params.id || req.params.projectId;
      const userId = req.user.id;

      if (!projectId) {
        return res.status(400).json({ error: 'Project ID không hợp lệ' });
      }

      // Admin hệ thống có toàn quyền
      if (req.user.systemRole === 'admin') {
        req.projectMember = { projectRole: 'admin' };
        return next();
      }

      const member = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: { projectId, userId },
        },
        include: {
          project: true,
        },
      });

      if (!member || member.status !== 'approved') {
        return res.status(403).json({ error: 'Bạn không có quyền truy cập project này' });
      }

      if (!roles.includes(member.projectRole)) {
        return res.status(403).json({
          error: `Thao tác này yêu cầu vai trò: ${roles.join(' hoặc ')}`,
        });
      }

      req.projectMember = member;
      req.project = member.project;
      next();
    } catch (err) {
      next(err);
    }
  };
};

/**
 * Kiểm tra user là leader HOẶC vice của project
 */
const requireLeaderOrVice = requireProjectRole('leader', 'vice');

/**
 * Kiểm tra user là leader của project
 */
const requireLeader = requireProjectRole('leader');

/**
 * Kiểm tra user là thành viên của project (bất kỳ role nào)
 */
const requireMember = async (req, res, next) => {
  try {
    const projectId = req.params.id || req.params.projectId;
    const userId = req.user.id;

    if (req.user.systemRole === 'admin') {
      req.projectMember = { projectRole: 'admin' };
      return next();
    }

    const member = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId, userId },
      },
      include: { project: true },
    });

    if (!member || member.status !== 'approved') {
      return res.status(403).json({ error: 'Bạn không phải thành viên của project này' });
    }

    req.projectMember = member;
    req.project = member.project;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { requireProjectRole, requireLeaderOrVice, requireLeader, requireMember };
