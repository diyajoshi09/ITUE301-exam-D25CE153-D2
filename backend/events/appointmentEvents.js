const EventEmitter = require('events');

class AppointmentEmitter extends EventEmitter {}

module.exports = new AppointmentEmitter();
