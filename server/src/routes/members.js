const express = require('express');
const router = express.Router({ mergeParams: true });
const memberController = require('../controllers/memberController');
const { authenticate } = require('../middlewares/auth');
const { requireLeaderOrVice, requireLeader, requireMember } = require('../middlewares/requireRole');

router.use(authenticate);

router.get('/:id/members', requireMember, memberController.getMembers);
router.put('/:id/members/:userId/role', requireLeaderOrVice, memberController.updateRole);
router.delete('/:id/members/:userId', requireLeaderOrVice, memberController.removeMember);
router.post('/:id/members/:userId/score', requireLeaderOrVice, memberController.scoreMemeber);

// Custom roles
router.get('/:id/custom-roles', requireMember, memberController.getCustomRoles);
router.post('/:id/custom-roles', requireLeaderOrVice, memberController.createCustomRole);
router.put('/:id/custom-roles/:roleId', requireLeaderOrVice, memberController.updateCustomRole);
router.delete('/:id/custom-roles/:roleId', requireLeaderOrVice, memberController.deleteCustomRole);

module.exports = router;
