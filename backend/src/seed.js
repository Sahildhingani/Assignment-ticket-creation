require('dotenv').config();

const connectDB = require('./config/db');
const User = require('./models/User');
const Ticket = require('./models/Ticket');
const Comment = require('./models/Comment');
const ActivityLog = require('./models/ActivityLog');
const Notification = require('./models/Notification');

const seed = async () => {
  try {
    await connectDB();

    console.log('Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Ticket.deleteMany({}),
      Comment.deleteMany({}),
      ActivityLog.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@helpdesk.com',
      password: 'admin123',
      role: 'admin',
    });

    const user = await User.create({
      name: 'Sahil Dhingani',
      email: 'sahil@example.com',
      password: 'user1234',
      role: 'user',
    });

    const user2 = await User.create({
      name: 'Priya Sharma',
      email: 'priya@example.com',
      password: 'user1234',
      role: 'user',
    });

    const tickets = await Ticket.insertMany([
      {
        title: 'Unable to reset account password',
        description:
          'I keep getting an error when trying to reset my password from the login page. The email never arrives.',
        category: 'account',
        priority: 'high',
        status: 'open',
        createdBy: user._id,
      },
      {
        title: 'Invoice PDF download broken',
        description:
          'Clicking download invoice on the billing page returns a 500 error for invoices from last month.',
        category: 'billing',
        priority: 'medium',
        status: 'in_progress',
        createdBy: user._id,
        assignedTo: admin._id,
      },
      {
        title: 'Dashboard charts not loading on Safari',
        description:
          'Analytics charts spin forever on Safari 17. Works fine on Chrome. Happens on both desktop and iPad.',
        category: 'technical',
        priority: 'urgent',
        status: 'open',
        createdBy: user2._id,
      },
      {
        title: 'Request for dark mode toggle',
        description:
          'Would love a dark mode option in settings. Eyes strain during late night support shifts.',
        category: 'general',
        priority: 'low',
        status: 'resolved',
        createdBy: user2._id,
      },
    ]);

    await Comment.create({
      ticket: tickets[1]._id,
      author: admin._id,
      body: 'Looking into the invoice endpoint now. Can you share an invoice ID that fails?',
    });

    await Comment.create({
      ticket: tickets[1]._id,
      author: user._id,
      body: 'Sure — invoice #INV-2041 fails consistently.',
    });

    await ActivityLog.create([
      {
        type: 'TICKET_CREATED',
        ticket: tickets[0]._id,
        actor: user._id,
        message: `Ticket "${tickets[0].title}" was created`,
      },
      {
        type: 'STATUS_CHANGED',
        ticket: tickets[1]._id,
        actor: admin._id,
        message: 'Status changed from open to in_progress',
        metadata: { from: 'open', to: 'in_progress' },
      },
      {
        type: 'COMMENT_ADDED',
        ticket: tickets[1]._id,
        actor: admin._id,
        message: `Comment added on ticket "${tickets[1].title}"`,
      },
    ]);

    console.log('\nSeed complete.\n');
    console.log('Admin  → admin@helpdesk.com / admin123');
    console.log('User   → sahil@example.com / user1234');
    console.log('User 2 → priya@example.com / user1234\n');

    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
};

seed();
