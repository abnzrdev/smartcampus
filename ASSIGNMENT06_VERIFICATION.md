# Assignment #06 — Engineering evidence

Smart Campus Room 304 · 30 November 2026

## Implementation and verification

The final Bolt export contains a deterministic availability checker, a separate 23-test Node suite and the original eight-case in-page suite. The original project was retained on main; the updated implementation is on assignment-06. The low-code implementation is documented in appsmith/.

| Finding | Baseline observation | Repair | Regression result |
|---|---|---|---|
| F1 | 1.5-minute request returned AVAILABLE | Integer duration validation | Passed |
| F2 | Invalid date returned INVALID_DURATION | INVALID_START | Passed |
| F3 | Null bookings caused TypeError | Array guard, CHECK_FAILED | Passed |
| F4 | Invalid current time returned AVAILABLE | Date guard, CHECK_FAILED | Passed |
| F5 | Malformed booking dates returned AVAILABLE | Per-booking validation, CHECK_FAILED | Passed |

All five baseline findings were reproduced; the final Bolt export was independently rerun with Node v22.16.0, npm 10.9.2: 23 tests, 23 passed, zero failures, no skipped tests (128.4034 ms). The five regression cases, eight original acceptance cases and ten boundary/robustness cases all passed. Build success was reported by Bolt (~96–101 ms); a separate build in the report environment was unavailable because Vite was not installed. The browser acceptance screenshot shows 8/8 passes.

The Appsmith availability logic was executed locally against the same fixed 1 December 2026 fixture, now 08:00, with widget values and booking provider stubbed. All eight common cases passed; this is a core comparison, not a live-platform execution. The Appsmith browser screenshots separately demonstrate ten functional scenarios and unchanged regenerated booking schedules.

## Security and release

Source inspection: numeric/date validation, fixed booking schedule, text result rendering, no booking writes or API credentials in the feature. The page uses innerHTML for developer-controlled templates; introducing user-controlled values would require safe rendering. Bolt reported two development-tooling audit vulnerabilities (one moderate, one high), involving Vite/esbuild, with a breaking upgrade deferred. No formal DAST scan was run; manual browser validation checks were observed. Platform access controls were not independently audited.

Release: Ready with conditions, for fictional-data educational demonstrations only. No real campus reservations, personal records or production security assurance. Authoritative server-side scheduling and validation are the next priority.

## Timing

Student retrospective estimates: Bolt 20–30 minutes; Appsmith approximately 60 minutes (learning widgets and debugging). Separate setup, implementation, debugging and human testing times were not instrumented.

## Run

npm ci
npm test
npm run dev
npm run build

## Demonstrations

- Bolt: https://smart-campus-room-av-x82i.bolt.host
- Appsmith: https://abnzr.appsmith.com/app/my-first-application/page1-6b08106a7923b5dd7966d7ee?environment=production

The complete original Bolt-generated evidence record is retained in the supplied ZIP. This file summarizes verified evidence and report scope.
