const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const eventBus = require('../events/eventBus');

const buildTicketQuery = (req) => {
  const filter = {};
  const { status, priority, category, search } = req.query;

  if (req.user.role !== 'admin') {
    filter.createdBy = req.user._id;
  }

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;

  if (search && search.trim()) {
    filter.$or = [
      { title: { $regex: search.trim(), $options: 'i' } },
      { description: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  return filter;
};

const listTickets = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    const allowedSort = ['createdAt', 'updatedAt', 'priority', 'status', 'title'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';

    const filter = buildTicketQuery(req);
    const total = await Ticket.countDocuments(filter);

    const tickets = await Ticket.find(filter)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ [sortField]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      data: {
        tickets,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

const getTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email');

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    if (
      req.user.role !== 'admin' &&
      String(ticket.createdBy._id) !== String(req.user._id)
    ) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const comments = await Comment.find({ ticket: ticket._id })
      .populate('author', 'name email role')
      .sort({ createdAt: 1 });

    res.json({ success: true, data: { ticket, comments } });
  } catch (err) {
    next(err);
  }
};

const createTicket = async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body;

    const ticket = await Ticket.create({
      title,
      description,
      category: category || 'general',
      priority: priority || 'medium',
      createdBy: req.user._id,
    });

    await ticket.populate('createdBy', 'name email');

    eventBus.emit('TICKET_CREATED', {
      ticketId: ticket._id,
      actorId: req.user._id,
      title: ticket.title,
      category: ticket.category,
      priority: ticket.priority,
    });

    res.status(201).json({
      success: true,
      message: 'Ticket created',
      data: { ticket },
    });
  } catch (err) {
    next(err);
  }
};

const updateTicket = async (req, res, next) => {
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

    if (['resolved', 'closed'].includes(ticket.status) && !isAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Resolved or closed tickets cannot be edited',
      });
    }

    const prevStatus = ticket.status;
    const prevPriority = ticket.priority;
    const changes = {};

    // Regular users may edit content fields only
    if (isOwner && !isAdmin) {
      const { title, description, category, priority } = req.body;
      if (title !== undefined) {
        ticket.title = title;
        changes.title = title;
      }
      if (description !== undefined) {
        ticket.description = description;
        changes.description = true;
      }
      if (category !== undefined) {
        ticket.category = category;
        changes.category = category;
      }
      if (priority !== undefined) {
        ticket.priority = priority;
        changes.priority = priority;
      }
    }

    // Admins can update status, priority, assignment
    if (isAdmin) {
      const { status, priority, assignedTo, title, description, category } = req.body;
      if (title !== undefined) ticket.title = title;
      if (description !== undefined) ticket.description = description;
      if (category !== undefined) ticket.category = category;
      if (priority !== undefined) ticket.priority = priority;
      if (status !== undefined) ticket.status = status;
      if (assignedTo !== undefined) ticket.assignedTo = assignedTo || null;
    }

    await ticket.save();
    await ticket.populate('createdBy', 'name email');
    await ticket.populate('assignedTo', 'name email');

    if (isAdmin && prevStatus !== ticket.status) {
      eventBus.emit('STATUS_CHANGED', {
        ticketId: ticket._id,
        actorId: req.user._id,
        title: ticket.title,
        from: prevStatus,
        to: ticket.status,
        notifyUserId: ticket.createdBy._id || ticket.createdBy,
      });
    } else if (isAdmin && prevPriority !== ticket.priority) {
      eventBus.emit('PRIORITY_CHANGED', {
        ticketId: ticket._id,
        actorId: req.user._id,
        title: ticket.title,
        from: prevPriority,
        to: ticket.priority,
      });
    } else {
      eventBus.emit('TICKET_UPDATED', {
        ticketId: ticket._id,
        actorId: req.user._id,
        title: ticket.title,
        changes,
        notifyUserId: isAdmin ? ticket.createdBy._id || ticket.createdBy : null,
      });
    }

    res.json({
      success: true,
      message: 'Ticket updated',
      data: { ticket },
    });
  } catch (err) {
    next(err);
  }
};

const deleteTicket = async (req, res, next) => {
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

    if (ticket.status !== 'open' && !isAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Only open tickets can be deleted by the owner',
      });
    }

    const title = ticket.title;
    const ticketId = ticket._id;

    await Comment.deleteMany({ ticket: ticketId });
    await ticket.deleteOne();

    eventBus.emit('TICKET_DELETED', {
      ticketId,
      actorId: req.user._id,
      title,
    });

    res.json({ success: true, message: 'Ticket deleted' });
  } catch (err) {
    next(err);
  }
};

const getStats = async (req, res, next) => {
  try {
    const match =
      req.user.role === 'admin' ? {} : { createdBy: req.user._id };

    const [byStatus, byPriority, total, recent] = await Promise.all([
      Ticket.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Ticket.aggregate([{ $match: match }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Ticket.countDocuments(match),
      Ticket.find(match)
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('createdBy', 'name email')
        .select('title status priority createdAt'),
    ]);

    const statusMap = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));
    const priorityMap = Object.fromEntries(byPriority.map((p) => [p._id, p.count]));

    res.json({
      success: true,
      data: {
        total,
        byStatus: {
          open: statusMap.open || 0,
          in_progress: statusMap.in_progress || 0,
          resolved: statusMap.resolved || 0,
          closed: statusMap.closed || 0,
        },
        byPriority: {
          low: priorityMap.low || 0,
          medium: priorityMap.medium || 0,
          high: priorityMap.high || 0,
          urgent: priorityMap.urgent || 0,
        },
        recent,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listTickets,
  getTicket,
  createTicket,
  updateTicket,
  deleteTicket,
  getStats,
};
