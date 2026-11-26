const EventEmitter = require('events');

class AppEventBus extends EventEmitter {}

const eventBus = new AppEventBus();

// Avoid MaxListeners warnings during heavy ticket activity
eventBus.setMaxListeners(20);

module.exports = eventBus;
