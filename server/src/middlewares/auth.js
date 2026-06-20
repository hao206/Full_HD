const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Middleware xác thực JWT
 * Kiểm tra Authorization header: Bearer <token>
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Cần đăng nhập để thực hiện thao tác này' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        username: true,
        email: true,
        avatarUrl: true,
        systemRole: true,
        isLocked: true,
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'Tài khoản không tồn tại' });
    }

    if (user.isLocked) {
      return res.status(403).json({ error: 'Tài khoản đã bị khoá. Liên hệ quản trị viên để được hỗ trợ.' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Token không hợp lệ' });
    }
    next(err);
  }
};

/**
 * Middleware yêu cầu quyền admin hệ thống
 */
const requireAdmin = (req, res, next) => {
  if (req.user?.systemRole !== 'admin') {
    return res.status(403).json({ error: 'Chỉ quản trị viên mới có quyền thực hiện thao tác này' });
  }
  next();
};

module.exports = { authenticate, requireAdmin };
