const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { authenticate } = require('../middlewares/auth');
const { requireLeaderOrVice, requireMember } = require('../middlewares/requireRole');

router.use(authenticate);

router.get('/:id/chat-settings', requireMember, chatController.getChatSettings);
router.put('/:id/chat-settings', requireLeaderOrVice, chatController.updateChatSettings);
router.delete('/:id/chat', requireLeaderOrVice, chatController.clearChat);

module.exports = router;
