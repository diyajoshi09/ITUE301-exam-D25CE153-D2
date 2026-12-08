const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    console.log(
      `[${new Date().toISOString()}] [REMINDER] start -> SMS reminder queued for ${appointmentNo} (Dr. ${doctorName}, ${date} at ${timeSlot})`
    );

    await delay(2000);

    console.log(
      `[${new Date().toISOString()}] [REMINDER] done -> SMS reminder sent for ${appointmentNo}`
    );
  } catch (err) {
    console.error(
      `[${new Date().toISOString()}] [REMINDER] error -> Failed to send reminder:`,
      err.message
    );
  }
});

appointmentEvents.on('error', (err) => {
  console.error(
    `[${new Date().toISOString()}] [REMINDER] emitter error:`,
    err.message
  );
});
