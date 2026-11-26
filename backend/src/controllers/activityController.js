const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const Ticket = require('../models/Ticket');

const listActivity = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);

    let filter = {};

    if (req.user.role !== 'admin') {
      const ownTickets = await Ticket.find({ createdBy: req.user._id }).select('_id');
      const ids = ownTickets.map((t) => t._id);
      filter = {
        $or: [{ actor: req.user._id }, { ticket: { $in: ids } }],
      };
    }

    if (req.query.ticketId) {
      filter.ticket = req.query.ticketId;
    }

    const total = await ActivityLog.countDocuments(filter);
    const activities = await ActivityLog.find(filter)
      .populate('actor', 'name email role')
      .populate('ticket', 'title status')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      data: {
        activities,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (err) {
    next(err);
  }
};

const listNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .populate('ticket', 'title status')
      .sort({ createdAt: -1 })
      .limit(30);

    const unread = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });

    res.json({
      success: true,
      data: { notifications, unread },
    });
  } catch (err) {
    next(err);
  }
};

const markNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { $set: { read: true } }
    );
    res.json({ success: true, message: 'Notifications marked as read' });
  } catch (err) {
    next(err);
  }
};

module.exports = { listActivity, listNotifications, markNotificationsRead };
