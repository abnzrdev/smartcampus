export const REASON_CODES = {
  AVAILABLE: 'AVAILABLE',
  START_IN_PAST: 'START_IN_PAST',
  INVALID_DURATION: 'INVALID_DURATION',
  ROOM_BLOCKED: 'ROOM_BLOCKED',
  BOOKING_OVERLAP: 'BOOKING_OVERLAP',
};

export const DURATION_MIN = 1;
export const DURATION_MAX = 120;

function fmt(d) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
  const duration = Number(durationMinutes);

  if (Number.isNaN(start.getTime())) {
    return {
      available: false,
      code: REASON_CODES.INVALID_DURATION,
      message: 'Please provide a valid start date and time.',
    };
  }

  if (!Number.isFinite(duration) || duration < DURATION_MIN || duration > DURATION_MAX) {
    return {
      available: false,
      code: REASON_CODES.INVALID_DURATION,
      message: `Duration must be between ${DURATION_MIN} and ${DURATION_MAX} minutes.`,
    };
  }

  if (start.getTime() <= now.getTime()) {
    return {
      available: false,
      code: REASON_CODES.START_IN_PAST,
      message: 'Start time must be in the future.',
    };
  }

  const end = new Date(start.getTime() + duration * 60000);

  if (isBlocked) {
    return {
      available: false,
      code: REASON_CODES.ROOM_BLOCKED,
      message: 'Room 304 is currently blocked and cannot be booked.',
    };
  }

  // Overlap: start < existing.end && end > existing.start. Exact adjacency
  // (end == existing.start or start == existing.end) is allowed.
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
