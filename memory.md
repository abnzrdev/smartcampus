# Project memory

## Product intent & audience

- Single-page web app to check Room 304 availability against fixed bookings, a chosen start time, duration, and blocked status.
- Includes an automated acceptance test suite (T1–T8) runnable in-page.
- Audience: campus users needing quick room availability checks.

## Brand personality & voice

- Practical, instructional, concise.
- UI copy uses plain reason messages alongside machine reason codes.

## Visual design & UX direction

- Responsive single-page layout.
- Result shown as a large green (Available) / red (Unavailable) indicator.
- Inputs: start date/time picker, duration field, Room Blocked toggle.
- Tests rendered as a Pass/Fail table at the bottom.
- Inline validation messages; bookings list never mutated by checks.

## Decisions, constraints & rationale

- Vanilla HTML/CSS/JS only (framework: DEFAULT_TO_DEV).
- Core checking logic isolated in a standalone module with no DOM access, so tests and UI both consume it.
- Removed leftover starter files.
- Fixed bookings for "tomorrow": 10:00–11:30 and 14:00–15:00.
- Duration constraints: whole numbers, 1–120 minutes.
- Reason codes: AVAILABLE, BOOKING_OVERLAP, ROOM_BLOCKED, INVALID_DURATION, START_IN_PAST.
- Boundary rule: a slot ending exactly at a booking start is Available (adjacent, not overlapping).
- Validation blocks check on: past start time; missing/zero/negative/non-whole/over-120 duration.
- Publishing via Bolt Cloud hosting (one-click Publish → free .bolt.host link).

## Open questions & assumptions

- Bookings are hardcoded to "tomorrow" — no backend or persistence assumed.
- Only Room 304 modeled; multi-room expansion not yet addressed.
- "Tomorrow" is computed at runtime; timezone behavior not specified.