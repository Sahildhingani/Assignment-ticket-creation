const express = require('express');
const { body } = require('express-validator');
const {
  listTickets,
  getTicket,
  createTicket,
  updateTicket,
  deleteTicket,
  getStats,
} = require('../controllers/ticketController');
const { addComment, listComments } = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} = require('../models/Ticket');

const router = express.Router();

router.use(protect);

router.get('/stats/summary', getStats);

router.get('/', listTickets);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 5, max: 120 }).withMessage('Title must be 5–120 characters'),
    body('description')
      .trim()
      .isLength({ min: 10, max: 5000 })
      .withMessage('Description must be 10–5000 characters'),
    body('category')
      .optional()
      .isIn(TICKET_CATEGORIES)
      .withMessage(`Category must be one of: ${TICKET_CATEGORIES.join(', ')}`),
    body('priority')
      .optional()
      .isIn(TICKET_PRIORITIES)
      .withMessage(`Priority must be one of: ${TICKET_PRIORITIES.join(', ')}`),
  ],
  validate,
  createTicket
);

router.get('/:id', getTicket);

router.put(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 5, max: 120 }),
    body('description').optional().trim().isLength({ min: 10, max: 5000 }),
    body('category').optional().isIn(TICKET_CATEGORIES),
    body('priority').optional().isIn(TICKET_PRIORITIES),
    body('status').optional().isIn(TICKET_STATUSES),
  ],
  validate,
  updateTicket
);

router.delete('/:id', deleteTicket);

router.get('/:id/comments', listComments);

router.post(
  '/:id/comments',
  [body('body').trim().isLength({ min: 1, max: 2000 }).withMessage('Comment is required')],
  validate,
  addComment
);

module.exports = router;
