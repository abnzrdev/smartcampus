import './style.css'
import {
  checkAvailability,
  REASON_CODES,
  DURATION_MIN,
  DURATION_MAX,
} from './availability.js'

const app = document.querySelector('#app')

function tomorrowAt(hours, minutes) {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(hours, minutes, 0, 0)
  return d
}

function toLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function fmtDate(d) {
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
}

function fmtTime(d) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

// Fictional fixed bookings for tomorrow.
const bookings = [
  { title: 'Lecture — CS101', start: tomorrowAt(10, 0), end: tomorrowAt(11, 30) },
  { title: 'Lab session — PHY210', start: tomorrowAt(14, 0), end: tomorrowAt(15, 0) },
]

const bookingsSnapshot = JSON.stringify(
  bookings.map((b) => ({ title: b.title, start: b.start.getTime(), end: b.end.getTime() }))
)

app.innerHTML = `
  <div class="page">
    <header class="header">
      <p class="eyebrow">Smart Campus</p>
      <h1>Room Availability Checker</h1>
      <p class="subtitle">Room 304 · Main Building · Check a slot for tomorrow or any future time.</p>
    </header>

    <section class="card" aria-labelledby="bookings-heading">
      <h2 id="bookings-heading">Existing bookings for tomorrow (${fmtDate(tomorrowAt(0, 0))})</h2>
      <ul class="booking-list">
        ${bookings
          .map(
            (b) => `
          <li class="booking-item">
            <span class="booking-dot" aria-hidden="true"></span>
            <span class="booking-time">${fmtTime(b.start)} – ${fmtTime(b.end)}</span>
            <span class="booking-title">${b.title}</span>
          </li>`
          )
          .join('')}
      </ul>
    </section>

    <section class="card" aria-labelledby="form-heading">
      <h2 id="form-heading">Check a slot</h2>
      <form id="check-form" novalidate>
        <div class="field">
          <label for="start-input">Start date &amp; time</label>
          <input type="datetime-local" id="start-input" value="${toLocalInputValue(tomorrowAt(12, 0))}" />
          <p class="field-error" id="start-error" role="alert" hidden></p>
        </div>

        <div class="field">
          <label for="duration-input">Duration (minutes)</label>
          <input type="number" id="duration-input" min="1" max="120" step="1" value="60" inputmode="numeric" />
          <p class="field-hint">Between ${DURATION_MIN} and ${DURATION_MAX} minutes.</p>
          <p class="field-error" id="duration-error" role="alert" hidden></p>
        </div>

        <div class="field field-switch">
          <label class="switch-label" for="blocked-input">
            <span>Room Blocked</span>
            <span class="switch">
              <input type="checkbox" id="blocked-input" role="switch" />
              <span class="switch-track" aria-hidden="true"></span>
            </span>
            <span class="switch-state" id="blocked-state">Open</span>
          </label>
        </div>

        <button type="submit" class="btn-primary">Check Availability</button>
      </form>

      <div id="result" class="result" hidden>
        <span id="result-badge" class="badge"></span>
        <p id="result-code" class="result-code"></p>
        <p id="result-message" class="result-message"></p>
      </div>
    </section>

    <section class="card" aria-labelledby="tests-heading">
      <div class="tests-header">
        <h2 id="tests-heading">Run 8 Acceptance Tests (T1–T8)</h2>
        <button type="button" id="run-tests" class="btn-secondary">Run all tests</button>
      </div>
      <table class="tests-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Scenario</th>
            <th scope="col">Expected</th>
            <th scope="col">Actual</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody id="tests-body">
          <tr><td colspan="5" class="tests-empty">Run the tests to see results.</td></tr>
        
        </tbody>
      </table>
    </section>
  </div>
`

// ---------- UI logic ----------

const form = document.querySelector('#check-form')
const startInput = document.querySelector('#start-input')
const durationInput = document.querySelector('#duration-input')
const blockedInput = document.querySelector('#blocked-input')
const blockedState = document.querySelector('#blocked-state')
const startError = document.querySelector('#start-error')
const durationError = document.querySelector('#duration-error')
const result = document.querySelector('#result')
const resultBadge = document.querySelector('#result-badge')
const resultCode = document.querySelector('#result-code')
const resultMessage = document.querySelector('#result-message')

function showError(el, input, message) {
  el.textContent = message
  el.hidden = false
  input.classList.add('invalid')
}

function clearError(el, input) {
  el.hidden = true
  el.textContent = ''
  input.classList.remove('invalid')
}

function validate() {
  let ok = true

  const start = new Date(startInput.value)
  if (!startInput.value || Number.isNaN(start.getTime())) {
    showError(startError, startInput, 'Please pick a start date and time.')
    ok = false
  } else if (start.getTime() <= Date.now()) {
    showError(startError, startInput, 'Start time must be in the future.')
    ok = false
  } else {
    clearError(startError, startInput)
  }

  const duration = Number(durationInput.value)
  if (durationInput.value.trim() === '' || !Number.isFinite(duration)) {
    showError(durationError, durationInput, 'Please enter a duration in minutes.')
    ok = false
  } else if (!Number.isInteger(duration) || duration < DURATION_MIN || duration > DURATION_MAX) {
    showError(
      durationError,
      durationInput,
      `Duration must be a whole number between ${DURATION_MIN} and ${DURATION_MAX} minutes.`
    )
    ok = false
  } else {
    clearError(durationError, durationInput)
  }

  return ok
}

blockedInput.addEventListener('change', () => {
  blockedState.textContent = blockedInput.checked ? 'Blocked' : 'Open'
  blockedState.classList.toggle('blocked', blockedInput.checked)
})

startInput.addEventListener('input', () => {
  if (!startError.hidden) validate()
})
durationInput.addEventListener('input', () => {
  if (!durationError.hidden) validate()
})

form.addEventListener('submit', (e) => {
  e.preventDefault()
  if (!validate()) {
    result.hidden = true
    return
  }

  const outcome = checkAvailability({
    startDateTime: new Date(startInput.value),
    durationMinutes: Number(durationInput.value),
    isBlocked: blockedInput.checked,
    bookings,
    now: new Date(),
  })

  renderResult(outcome)
})

function renderResult(outcome) {
  result.hidden = false
  result.classList.remove('result-available', 'result-unavailable')
  result.classList.add(outcome.available ? 'result-available' : 'result-unavailable')

  resultBadge.textContent = outcome.available ? 'Available' : 'Unavailable'
  resultBadge.classList.toggle('badge-available', outcome.available)
  resultBadge.classList.toggle('badge-unavailable', !outcome.available)

  resultCode.textContent = `Reason code: ${outcome.code}`
  resultMessage.textContent = outcome.message
}

// ---------- Acceptance tests T1–T8 ----------

const testNow = tomorrowAt(8, 0)
const T = (h, m) => {
  const d = new Date(testNow)
  d.setHours(h, m, 0, 0)
  return d
}

const testCases = [
  {
    id: 'T1',
    name: 'Valid free slot (12:00, 60 min)',
    run: () =>
      checkAvailability({
        startDateTime: T(12, 0),
        durationMinutes: 60,
        isBlocked: false,
        bookings,
        now: testNow,
      }),
    expect: (r) => r.available === true && r.code === REASON_CODES.AVAILABLE,
    expected: 'Available (AVAILABLE)',
  },
  {
    id: 'T2',
    name: 'Overlap existing booking (10:30, 60 min)',
    run: () =>
      checkAvailability({
        startDateTime: T(10, 30),
        durationMinutes: 60,
        isBlocked: false,
        bookings,
        now: testNow,
      }),
    expect: (r) => r.available === false && r.code === REASON_CODES.BOOKING_OVERLAP,
    expected: 'Unavailable (BOOKING_OVERLAP)',
  },
  {
    id: 'T3',
    name: 'Blocked room (12:00, 60 min, blocked)',
    run: () =>
      checkAvailability({
        startDateTime: T(12, 0),
        durationMinutes: 60,
        isBlocked: true,
        bookings,
        now: testNow,
      }),
    expect: (r) => r.available === false && r.code === REASON_CODES.ROOM_BLOCKED,
    expected: 'Unavailable (ROOM_BLOCKED)',
  },
  {
    id: 'T4',
    name: 'Duration = 0 minutes',
    run: () =>
      checkAvailability({
        startDateTime: T(12, 0),
        durationMinutes: 0,
        isBlocked: false,
        bookings,
        now: testNow,
      }),
    expect: (r) => r.available === false && r.code === REASON_CODES.INVALID_DURATION,
    expected: 'Unavailable (INVALID_DURATION)',
  },
  {
    id: 'T5',
    name: 'Duration = 121 minutes',
    run: () =>
      checkAvailability({
        startDateTime: T(12, 0),
        durationMinutes: 121,
        isBlocked: false,
        bookings,
        now: testNow,
      }),
    expect: (r) => r.available === false && r.code === REASON_CODES.INVALID_DURATION,
    expected: 'Unavailable (INVALID_DURATION)',
  },
  {
    id: 'T6',
    name: 'Past start time (07:00, before now = 08:00)',
    run: () =>
      checkAvailability({
        startDateTime: T(7, 0),
        durationMinutes: 60,
        isBlocked: false,
        bookings,
        now: testNow,
      }),
    expect: (r) => r.available === false && r.code === REASON_CODES.START_IN_PAST,
    expected: 'Unavailable (START_IN_PAST)',
  },
  {
    id: 'T7',
    name: 'Adjacent slot starting 11:30 (30 min)',
    run: () =>
      checkAvailability({
        startDateTime: T(11, 30),
        durationMinutes: 30,
        isBlocked: false,
        bookings,
        now: testNow,
      }),
    expect: (r) => r.available === true && r.code === REASON_CODES.AVAILABLE,
    expected: 'Available (AVAILABLE)',
  },
  {
    id: 'T8',
    name: 'Bookings array unchanged after all tests',
    run: () => {
      // Re-run every scenario through the checker, then compare snapshots.
      testCases.slice(0, 7).forEach((tc) => tc.run())
      const after = JSON.stringify(
        bookings.map((b) => ({ title: b.title, start: b.start.getTime(), end: b.end.getTime() }))
      )
      return { available: after === bookingsSnapshot, code: after === bookingsSnapshot ? 'UNCHANGED' : 'MUTATED', message: '' }
    },
    expect: (r) => r.available === true,
    expected: 'Bookings unchanged',
  },
]

document.querySelector('#run-tests').addEventListener('click', () => {
  const tbody = document.querySelector('#tests-body')
  tbody.innerHTML = testCases
    .map((tc) => {
      const actual = tc.run()
      const pass = tc.expect(actual)
      const actualText = tc.id === 'T8' ? (pass ? 'Unchanged' : 'Mutated') : `${actual.available ? 'Available' : 'Unavailable'} (${actual.code})`
      return `
        <tr>
          <td data-label="Test">${tc.id}</td>
          <td data-label="Scenario">${tc.name}</td>
          <td data-label="Expected">${tc.expected}</td>
          <td data-label="Actual">${actualText}</td>
          <td data-label="Result"><span class="badge ${pass ? 'badge-available' : 'badge-unavailable'}">${pass ? 'Pass' : 'Fail'}</span></td>
        </tr>`
    })
    .join('')
})
