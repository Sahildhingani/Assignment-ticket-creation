const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const eventBus = require('./eventBus');

const writeActivity = async ({ type, ticket, actor, message, metadata = {} }) => {
  try {
    await ActivityLog.create({
      type,
      ticket: ticket || null,
      actor,
      message,
      metadata,
    });
  } catch (err) {
    console.error('Failed to write activity log:', err.message);
  }
};

const notify = async ({ recipient, type, title, message, ticket }) => {
  if (!recipient) return;
  try {
    await Notification.create({
      recipient,
      type,
      title,
      message,
      ticket: ticket || null,
    });
  } catch (err) {
    console.error('Failed to create notification:', err.message);
  }
};

const registerEventHandlers = () => {
  eventBus.on('TICKET_CREATED', async (payload) => {
    await writeActivity({
      type: 'TICKET_CREATED',
      ticket: payload.ticketId,
      actor: payload.actorId,
      message: `Ticket "${payload.title}" was created`,
      metadata: { category: payload.category, priority: payload.priority },
    });
  });

  eventBus.on('TICKET_UPDATED', async (payload) => {
    await writeActivity({
      type: 'TICKET_UPDATED',
      ticket: payload.ticketId,
      actor: payload.actorId,
      message: `Ticket "${payload.title}" was updated`,
      metadata: payload.changes || {},
    });

    if (payload.notifyUserId && String(payload.notifyUserId) !== String(payload.actorId)) {
      await notify({
        recipient: payload.notifyUserId,
        type: 'TICKET_UPDATED',
        title: 'Ticket updated',
        message: `Your ticket "${payload.title}" was updated`,
        ticket: payload.ticketId,
      });
    }
  });

  eventBus.on('STATUS_CHANGED', async (payload) => {
    await writeActivity({
      type: 'STATUS_CHANGED',
      ticket: payload.ticketId,
      actor: payload.actorId,
      message: `Status changed from ${payload.from} to ${payload.to}`,
      metadata: { from: payload.from, to: payload.to },
    });

    if (payload.notifyUserId && String(payload.notifyUserId) !== String(payload.actorId)) {
      await notify({
        recipient: payload.notifyUserId,
        type: 'STATUS_CHANGED',
        title: 'Ticket status changed',
        message: `Status of "${payload.title}" changed to ${payload.to.replace('_', ' ')}`,
        ticket: payload.ticketId,
      });
    }

    if (payload.to === 'resolved') {
      eventBus.emit('TICKET_RESOLVED', payload);
    }
  });

  eventBus.on('PRIORITY_CHANGED', async (payload) => {
    await writeActivity({
      type: 'PRIORITY_CHANGED',
      ticket: payload.ticketId,
      actor: payload.actorId,
      message: `Priority changed from ${payload.from} to ${payload.to}`,
      metadata: { from: payload.from, to: payload.to },
    });
  });

  eventBus.on('TICKET_RESOLVED', async (payload) => {
    await writeActivity({
      type: 'TICKET_RESOLVED',
      ticket: payload.ticketId,
      actor: payload.actorId,
      message: `Ticket "${payload.title}" was marked as resolved`,
    });

    if (payload.notifyUserId) {
      await notify({
        recipient: payload.notifyUserId,
        type: 'TICKET_RESOLVED',
        title: 'Ticket resolved',
        message: `Your ticket "${payload.title}" has been resolved`,
        ticket: payload.ticketId,
      });
    }
  });

  eventBus.on('COMMENT_ADDED', async (payload) => {
    await writeActivity({
      type: 'COMMENT_ADDED',
      ticket: payload.ticketId,
      actor: payload.actorId,
      message: `Comment added on ticket "${payload.title}"`,
      metadata: { commentId: payload.commentId },
    });

    if (payload.notifyUserId && String(payload.notifyUserId) !== String(payload.actorId)) {
      await notify({
        recipient: payload.notifyUserId,
        type: 'COMMENT_ADDED',
        title: 'New comment',
        message: `${payload.actorName} commented on "${payload.title}"`,
        ticket: payload.ticketId,
      });
    }
  });

  eventBus.on('TICKET_DELETED', async (payload) => {
    await writeActivity({
      type: 'TICKET_DELETED',
      ticket: payload.ticketId,
      actor: payload.actorId,
      message: `Ticket "${payload.title}" was deleted`,
    });
  });

  console.log('Event handlers registered');
};

module.exports = { registerEventHandlers };
