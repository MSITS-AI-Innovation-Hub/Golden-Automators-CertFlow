# CertFlow — Testing and Evaluation

## Validation Approach

The PoC was validated through live demo walkthroughs with stakeholders. A scripted autopilot mode was built into the application to provide a consistent, reproducible demonstration path.

## Test Coverage

| Test Area | Method | Result |
|---|---|---|
| End-to-end certificate pipeline | Autopilot demo walkthrough | Pipeline completes in ~8–12 seconds (mocked) |
| Policy enforcement — domain allowlist | Submit request for allowlisted domain | Passes, proceeds to CSR |
| Policy enforcement — wildcard | Submit `*.internal.mississippi.org` | Routes to exception queue with POLICY_WILDCARD |
| DNS propagation failure | Pre-seeded `grants.mississippi.org` exception | Exception surfaced; retry and extend-timeout options work |
| CAA mismatch | Pre-seeded `bizdev.mississippi.org` exception | Exception surfaced; CA failover to DigiCert works |
| Break-glass pause | Click Pause → enter reason → confirm | Automation state flips to PAUSED; pipeline halts |
| Break-glass resume | Click Resume | State returns to ENABLED |
| One-click renewal | Click renew on cert with ≤60 days left | Pipeline runs without form entry |
| AI assistant | Ask about cert expiry and CSR fields | Contextual responses rendered with markdown |
| Audit log | Navigate to Activity page + cert Logs tab | Events listed in reverse chronological order; filter by kind works |
| Slack toast | Connect Slack in Integrations → trigger delivery | Toast appears within pipeline completion |
| Admin — tenant management | View Agencies page | Tenants listed with policy tier, quota, and cost data |
| Admin — reports | View Reports page | KPIs, monthly chart, and by-agency breakdown render correctly |
| Dark/light theme | Toggle via Settings | All components respect theme tokens |

## Autopilot Demo

The application includes a built-in autopilot mode (`frontend/src/mocks/autopilot-script.ts`) that drives a ~110-second scripted walkthrough of all major features. This was used as the primary validation and demo delivery mechanism.

## Known Test Gaps

- No performance testing under concurrent load.
- No accessibility (WCAG) audit.
- No security penetration testing.
- No cross-browser testing beyond Chrome/Edge.
- Pipeline timing is entirely simulated; real CA latency not measured.
