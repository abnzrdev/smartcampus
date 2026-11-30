export const REASON_CODES = {
  AVAILABLE: 'AVAILABLE',
  START_IN_PAST: 'START_IN_PAST',
  INVALID_DURATION: 'INVALID_DURATION',
  INVALID_START: 'INVALID_START',
  ROOM_BLOCKED: 'ROOM_BLOCKED',
  BOOKING_OVERLAP: 'BOOKING_OVERLAP',
  CHECK_FAILED: 'CHECK_FAILED',
};

export const DURATION_MIN = 1;
export const DURATION_MAX = 120;

// Wrap to avoid host-dependent locale output in messages.
const pad2 = (n) => String(n).padStart(2, '0');
function fmt(d) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function isInvalidDate(v) {
  return !(v instanceof Date) || Number.isNaN(v.getTime());
}

/**
 * Pure availability checker. Never mutates `bookings`.
 *
 * @param {Object} input
 * @param {Date} input.startDateTime      Requested start.
 * @param {number} input.durationMinutes  Requested duration in minutes.
 * @param {boolean} input.isBlocked       Whether the room is manually blocked.
 * @param {{start: Date, end: Date, title: string}[]} input.bookings  Existing bookings.
 * @param {Date} input.now                Current time (injected for testability).
 * @returns {{available: boolean, code: string, message: string}}
 */
export function checkAvailability({ startDateTime, durationMinutes, isBlocked, bookings, now }) {
  const start = startDateTime instanceof Date ? startDateTime : new Date(startDateTime);

  if (typeof isBlocked !== 'boolean') {
    return {
      available: false,
      code: REASON_CODES.CHECK_FAILED,
      message: 'Internal error: room blocked status must be true or false.',
    };
  }

  if (isInvalidDate(now)) {
    return {
      available: false,
      code: REASON_CODES.CHECK_FAILED,
      message: 'Internal error: invalid current time reference.',
    };
  }

  if (!startDateTime && startDateTime !== 0) {
    return {
      available: false,
      code: REASON_CODES.CHECK_FAILED,
      message: 'Internal error: missing start date and time.',
    };
  }

  if (Number.isNaN(start.getTime())) {
    return {
      available: false,
      code: REASON_CODES.INVALID_START,
      message: 'Please provide a valid start date and time.',
    };
  }

  if (!Number.isInteger(durationMinutes) || durationMinutes < DURATION_MIN || durationMinutes > DURATION_MAX) {
    return {
      available: false,
      code: REASON_CODES.INVALID_DURATION,
      message: `Duration must be a whole number between ${DURATION_MIN} and ${DURATION_MAX} minutes.`,
    };
  }

  if (start.getTime() <= now.getTime()) {
    return {
      available: false,
      code: REASON_CODES.START_IN_PAST,
      message: 'Start time must be in the future.',
    };
  }

  if (!Array.isArray(bookings)) {
    return {
      available: false,
      code: REASON_CODES.CHECK_FAILED,
      message: 'Internal error: bookings data unavailable.',
    };
  }

  const end = new Date(start.getTime() + durationMinutes * 60000);

  if (isBlocked) {
    return {
      available: false,
      code: REASON_CODES.ROOM_BLOCKED,
      message: 'Room 304 is currently blocked and cannot be booked.',
    };
  }

  // Overlap: start < existing.end && end > existing.start. Exact adjacency
  // (end == existing.start or start == existing.end) is allowed.
  for (const b of bookings) {
    if (
      !b ||
      typeof b !== 'object' ||
      isInvalidDate(b.start) ||
      isInvalidDate(b.end) ||
      b.end.getTime() <= b.start.getTime()
    ) {
      return {
        available: false,
        code: REASON_CODES.CHECK_FAILED,
        message: 'Internal error: booking data is invalid or incomplete.',
      };
    }
  }

  const clash = bookings.find(
    (b) => start.getTime() < b.end.getTime() && end.getTime() > b.start.getTime()
  );

  if (clash) {
    return {
      available: false,
      code: REASON_CODES.BOOKING_OVERLAP,
      message: `Unavailable: overlaps an existing booking (${fmt(clash.start)}–${fmt(clash.end)}).`,
    };
  }

  return {
    available: true,
    code: REASON_CODES.AVAILABLE,
    message: `Available: Room 304 is free from ${fmt(start)} to ${fmt(end)}.`,
  };
}
