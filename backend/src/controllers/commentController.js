const Comment = require('../models/Comment');
const Ticket = require('../models/Ticket');
const eventBus = require('../events/eventBus');

const addComment = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    const isOwner = String(ticket.createdBy) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (ticket.status === 'closed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot comment on a closed ticket',
      });
    }

    const comment = await Comment.create({
      ticket: ticket._id,
      author: req.user._id,
      body: req.body.body,
    });

    await comment.populate('author', 'name email role');

    const notifyUserId = isAdmin
      ? ticket.createdBy
      : null; // optionally notify admins later

    eventBus.emit('COMMENT_ADDED', {
      ticketId: ticket._id,
      commentId: comment._id,
      actorId: req.user._id,
      actorName: req.user.name,
      title: ticket.title,
      notifyUserId,
    });

    res.status(201).json({
      success: true,
      message: 'Comment added',
      data: { comment },
    });
  } catch (err) {
    next(err);
  }
};

const listComments = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    const isOwner = String(ticket.createdBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const comments = await Comment.find({ ticket: ticket._id })
      .populate('author', 'name email role')
      .sort({ createdAt: 1 });

    res.json({ success: true, data: { comments } });
  } catch (err) {
    next(err);
  }
};

module.exports = { addComment, listComments };
