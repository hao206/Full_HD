const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { authenticate } = require('../middlewares/auth');
const { requireLeaderOrVice, requireLeader, requireMember } = require('../middlewares/requireRole');

// Tất cả routes cần đăng nhập
router.use(authenticate);

// ─── Project CRUD ─────────────────────────────────────────
router.get('/', projectController.getMyProjects);
router.post('/', projectController.createProject);
router.get('/:id', requireMember, projectController.getProject);
router.put('/:id', requireLeaderOrVice, projectController.updateProject);
router.delete('/:id', requireLeader, projectController.deleteProject);

// ─── Join & Requests ──────────────────────────────────────
router.post('/join', projectController.joinByCode);
router.get('/:id/pending', requireLeaderOrVice, projectController.getPendingRequests);
router.post('/:id/approve/:userId', requireLeaderOrVice, projectController.approveRequest);
router.post('/:id/reject/:userId', requireLeaderOrVice, projectController.rejectRequest);

// ─── Project code ─────────────────────────────────────────
router.post('/:id/regenerate-code', requireLeader, projectController.regenerateCode);

module.exports = router;
