import { test, describe, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  checkAvailability,
  REASON_CODES,
  DURATION_MIN,
  DURATION_MAX,
} from './availability.js'

const { AVAILABLE, START_IN_PAST, INVALID_DURATION, INVALID_START, ROOM_BLOCKED, BOOKING_OVERLAP, CHECK_FAILED } = REASON_CODES

const NOW = new Date('2026-12-01T08:00:00')
const D = (h, m = 0) => new Date(`2026-12-01T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`)
const BAD = new Date('not-a-date')

const BASE_BOOKINGS = [
  { title: 'Morning', start: D(10, 0), end: D(11, 30) },
  { title: 'Afternoon', start: D(14, 0), end: D(15, 0) },
]

let bookings
beforeEach(() => {
  bookings = BASE_BOOKINGS.map((b) => ({ ...b, start: new Date(b.start), end: new Date(b.end) }))
})

const check = (overrides = {}) =>
  checkAvailability({
    startDateTime: D(12, 0),
    durationMinutes: 60,
    isBlocked: false,
    bookings,
    now: NOW,
    ...overrides,
  })

describe('T1–T8 acceptance behavior (core)', () => {
  test('T1: valid free slot is available', () => {
    const r = check()
    assert.equal(r.available, true)
    assert.equal(r.code, AVAILABLE)
  })

  test('T2: overlap is rejected', () => {
    const r = check({ startDateTime: D(10, 30) })
    assert.equal(r.available, false)
    assert.equal(r.code, BOOKING_OVERLAP)
  })

  test('T3: blocked room is rejected', () => {
    const r = check({ isBlocked: true })
    assert.equal(r.available, false)
    assert.equal(r.code, ROOM_BLOCKED)
  })

  test('T4: duration 0 rejected', () => {
    const r = check({ durationMinutes: 0 })
    assert.equal(r.available, false)
    assert.equal(r.code, INVALID_DURATION)
  })

  test('T5: duration 121 rejected', () => {
    const r = check({ durationMinutes: 121 })
    assert.equal(r.available, false)
    assert.equal(r.code, INVALID_DURATION)
  })

  test('T6: past start rejected', () => {
    const r = check({ startDateTime: D(7, 0) })
    assert.equal(r.available, false)
    assert.equal(r.code, START_IN_PAST)
  })

  test('T7: adjacent slot 11:30 start allowed', () => {
    const r = check({ startDateTime: D(11, 30), durationMinutes: 30 })
    assert.equal(r.available, true)
    assert.equal(r.code, AVAILABLE)
  })

  test('T8: bookings unchanged after repeated checks', () => {
    const snapshot = JSON.stringify(bookings)
    check()
    check({ startDateTime: D(10, 30) })
    check({ isBlocked: true })
    check({ durationMinutes: 0 })
    assert.equal(JSON.stringify(bookings), snapshot)
  })
})

describe('Regression fixes for review findings', () => {
  test('F1: fractional duration 1.5 rejected', () => {
    const r = check({ durationMinutes: 1.5 })
    assert.equal(r.available, false)
    assert.equal(r.code, INVALID_DURATION)
  })

  test('F2: invalid start date returns INVALID_START', () => {
    const r = check({ startDateTime: BAD })
    assert.equal(r.available, false)
    assert.equal(r.code, INVALID_START)
  })

  test('F3: null bookings return CHECK_FAILED instead of throwing', () => {
    const r = check({ bookings: null })
    assert.equal(r.available, false)
    assert.equal(r.code, CHECK_FAILED)
  })

  test('F4: invalid now returns CHECK_FAILED, never AVAILABLE', () => {
    const r = check({ now: BAD })
    assert.equal(r.available, false)
    assert.equal(r.code, CHECK_FAILED)
  })

  test('F5: malformed booking dates return CHECK_FAILED, never false AVAILABLE', () => {
    const r = check({ bookings: [{ title: 'x', start: 'oops', end: D(11, 30) }] })
    assert.equal(r.available, false)
    assert.equal(r.code, CHECK_FAILED)
  })
})

describe('Boundary and robustness cases', () => {
  test('duration exactly 1 minute accepted', () => {
    assert.equal(check({ durationMinutes: DURATION_MIN }).code, AVAILABLE)
  })

  test('duration exactly 120 minutes accepted', () => {
    assert.equal(check({ durationMinutes: DURATION_MAX }).code, AVAILABLE)
  })

  test('missing duration rejected', () => {
    const r = check({ durationMinutes: undefined })
    assert.equal(r.available, false)
    assert.equal(r.code, INVALID_DURATION)
  })

  test('missing start rejected with CHECK_FAILED', () => {
    const r = check({ startDateTime: undefined })
    assert.equal(r.available, false)
    assert.equal(r.code, CHECK_FAILED)
  })

  test('start exactly equal to now rejected as START_IN_PAST', () => {
    const r = check({ startDateTime: new Date(NOW) })
    assert.equal(r.available, false)
    assert.equal(r.code, START_IN_PAST)
  })

  test('slot ending exactly at booking start (adjacency before) allowed', () => {
    const r = check({ startDateTime: D(8, 30), durationMinutes: 90 })
    assert.equal(r.code, AVAILABLE)
  })

  test('slot starting exactly at booking end (adjacency after) allowed', () => {
    const r = check({ startDateTime: D(15, 0), durationMinutes: 60 })
    assert.equal(r.code, AVAILABLE)
  })

  test('non-boolean isBlocked rejected as CHECK_FAILED', () => {
    const r = check({ isBlocked: 'yes' })
    assert.equal(r.available, false)
    assert.equal(r.code, CHECK_FAILED)
  })

  test('bookings array itself never mutated by any check', () => {
    const snapshot = JSON.stringify(bookings)
    const inputs = [
      { durationMinutes: 1.5 },
      { startDateTime: BAD },
      { bookings: null },
      { now: BAD },
      { isBlocked: true },
    ]
    for (const input of inputs) {
      check(input)
    }
    assert.equal(JSON.stringify(bookings), snapshot)
  })

  test('one invalid booking among valid ones blocks the check (fail-safe)', () => {
    const mixed = [...BASE_BOOKINGS, { title: 'bad', start: BAD, end: D(18, 0) }]
    const r = check({ bookings: mixed, startDateTime: D(16, 0), durationMinutes: 60 })
    assert.equal(r.code, CHECK_FAILED)
    assert.equal(r.available, false)
  })
})
