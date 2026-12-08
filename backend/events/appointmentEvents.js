const EventEmitter = require('events');

/**
 * Custom EventEmitter subclass for MediSlot appointment domain events.
 */
class AppointmentEventEmitter extends EventEmitter {}

// Export a single shared emitter instance across the application
const appointmentEvents = new AppointmentEventEmitter();

module.exports = appointmentEvents;
