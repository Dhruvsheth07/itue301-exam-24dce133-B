const appointmentEvents = require('../events/appointmentEvents');

let isRegistered = false;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Asynchronous listener simulating an SMS reminder dispatch (2 seconds)
 * without blocking the HTTP booking response or crashing on errors.
 */
async function handleAppointmentBooked(payload) {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const startTime = new Date().toISOString();
    console.log(
      `[${startTime}] [REMINDER] start | appointmentNo=${appointmentNo} doctor=${doctorName} date=${date} slot=${timeSlot}`
    );

    await delay(2000);

    const doneTime = new Date().toISOString();
    console.log(
      `[${doneTime}] [REMINDER] done | appointmentNo=${appointmentNo} doctor=${doctorName}`
    );
  } catch (err) {
    console.error(
      `[${new Date().toISOString()}] [REMINDER] failed: ${err.message}`
    );
  }
}

/**
 * Registers the appointment-booked listener exactly once at server startup.
 */
function registerReminderListener() {
  if (isRegistered) {
    return;
  }

  appointmentEvents.on('appointment-booked', handleAppointmentBooked);
  appointmentEvents.on('error', (err) => {
    console.error(
      `[${new Date().toISOString()}] [REMINDER] emitter error: ${err.message}`
    );
  });

  isRegistered = true;
}

module.exports = {
  registerReminderListener,
  handleAppointmentBooked,
};
