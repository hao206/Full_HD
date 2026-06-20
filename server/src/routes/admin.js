const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, requireAdmin } = require('../middlewares/auth');

router.use(authenticate, requireAdmin);

router.get('/stats', adminController.getStats);
router.get('/users', adminController.getUsers);
router.put('/users/:id/lock', adminController.toggleLock);
router.put('/users/:id/role', adminController.updateSystemRole);
router.delete('/users/:id', adminController.deleteUser);
router.get('/projects', adminController.getProjects);
router.delete('/projects/:id', adminController.deleteProject);
router.post('/broadcast', adminController.broadcast);

module.exports = router;
