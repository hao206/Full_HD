const express = require('express');
const router = express.Router();
const phaseController = require('../controllers/phaseController');
const { authenticate } = require('../middlewares/auth');
const { requireLeaderOrVice, requireMember } = require('../middlewares/requireRole');

router.use(authenticate);

router.get('/:id/phases', requireMember, phaseController.getPhases);
router.post('/:id/phases', requireLeaderOrVice, phaseController.createPhase);
router.put('/:id/phases/:phaseId', requireLeaderOrVice, phaseController.updatePhase);
router.delete('/:id/phases/:phaseId', requireLeaderOrVice, phaseController.deletePhase);
router.patch('/:id/phases/reorder', requireLeaderOrVice, phaseController.reorderPhases);

module.exports = router;
