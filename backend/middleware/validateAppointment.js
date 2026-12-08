const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS, VISIT_TYPES } = require('../config/constants');

const parseUtcMidnight = (dateInput) => {
  if (!dateInput) return null;
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [year, month, day] = dateInput.trim().split('-').map(Number);
    const utcMs = Date.UTC(year, month - 1, day);
    const d = new Date(utcMs);
    if (
      d.getUTCFullYear() !== year ||
      d.getUTCMonth() !== month - 1 ||
      d.getUTCDate() !== day
    ) {
      return null;
    }
    return d;
  }
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );
};

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Validation error: doctorId must be a valid ObjectId',
    });
  }

  const normalizedDate = parseUtcMidnight(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'Validation error: date must be a valid date (YYYY-MM-DD)',
    });
  }

  const now = new Date();
  const todayUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  if (normalizedDate.getTime() < todayUtcMidnight) {
    return res.status(400).json({
      success: false,
      message: 'Validation error: date cannot be in the past',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Validation error: timeSlot must be one of ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  const resolvedVisitType = visitType === undefined ? 'in-person' : visitType;
  if (!VISIT_TYPES.includes(resolvedVisitType)) {
    return res.status(400).json({
      success: false,
      message: `Validation error: visitType must be one of ${VISIT_TYPES.join(', ')}`,
    });
  }

  req.normalizedDate = normalizedDate;
  req.resolvedVisitType = resolvedVisitType;
  return next();
};

module.exports = validateAppointment;
