export default {
  getBookings: function () {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const start1 = new Date(d);
    const end1 = new Date(d);
    const start2 = new Date(d);
    const end2 = new Date(d);
    start1.setHours(10, 0, 0, 0);
    end1.setHours(11, 30, 0, 0);
    start2.setHours(14, 0, 0, 0);
    end2.setHours(15, 0, 0, 0);
    return [{ start: start1, end: end1 }, { start: start2, end: end2 }];
  },
  checkAvailability: function () {
    try {
      const rawStart = DatePicker1.selectedDate;
      const rawDuration = Input1.text;
      const blocked = Switch1.isSwitchedOn;
      const now = new Date();
      if (!rawStart) return "CHECK_FAILED: Missing start date.";
      const start = new Date(rawStart);
      if (!Number.isFinite(start.getTime())) return "INVALID_START: Invalid start date.";
      const duration = typeof rawDuration === "string" && rawDuration.trim() !== ""
        ? Number(rawDuration) : typeof rawDuration === "number" ? rawDuration : NaN;
      if (!Number.isInteger(duration) || duration < 1 || duration > 120)
        return "INVALID_DURATION: Enter a whole number between 1 and 120.";
      if (!Number.isFinite(now.getTime()) || typeof blocked !== "boolean")
        return "CHECK_FAILED: Invalid application data.";
      if (start <= now) return "START_IN_PAST: Start time must be in the future.";
      const bookings = JSObject1.getBookings();
      if (!Array.isArray(bookings)) return "CHECK_FAILED: Missing booking data.";
      for (const b of bookings) {
        if (!b || !b.start || !b.end) return "CHECK_FAILED: Invalid booking data.";
        const bs = new Date(b.start);
        const be = new Date(b.end);
        if (!Number.isFinite(bs.getTime()) || !Number.isFinite(be.getTime()) || bs >= be)
          return "CHECK_FAILED: Invalid booking data.";
      }
      if (blocked) return "ROOM_BLOCKED: Room 304 is currently blocked.";
      const end = new Date(start.getTime() + duration * 60000);
      if (!Number.isFinite(end.getTime())) return "CHECK_FAILED: Invalid end time.";
      for (const b of bookings) {
        if (start < new Date(b.end) && end > new Date(b.start))
          return "BOOKING_OVERLAP: Conflicts with an existing booking.";
      }
      return "AVAILABLE: Room 304 is free for your selected slot.";
    } catch (error) {
      return "CHECK_FAILED: Unable to check availability.";
    }
  }
}
