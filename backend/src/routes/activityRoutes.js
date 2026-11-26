const express = require('express');
const {
  listActivity,
  listNotifications,
  markNotificationsRead,
} = require('../controllers/activityController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', listActivity);
router.get('/notifications', listNotifications);
router.patch('/notifications/read', markNotificationsRead);

module.exports = router;
