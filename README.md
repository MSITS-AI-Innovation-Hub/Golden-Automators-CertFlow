# CertFlow — PKI Lifecycle Automation for Mississippi State Agencies

> **Proof of Concept** · Mississippi AI Innovation Hub · Mississippi Development Authority (MDA)

---

## Overview

CertFlow is a Proof of Concept prototype that automates the full TLS certificate lifecycle for Mississippi state agencies. It addresses the operational burden of manual certificate management — missed expirations tracked in spreadsheets, multi-step CSR and CA submission workflows, and manual install/bind sequences across agency infrastructure — by replacing that process with a fully automated, event-driven pipeline on AWS.

The PoC demonstrates end-to-end automation from certificate request through policy check, CSR generation, CA submission, installation, binding, and delivery, with a built-in AI assistant, exception handling queue, and audit log — all surfaced through a web-based operations dashboard.

---

## Agency Problem

Mississippi state agencies collectively manage hundreds of TLS certificates across diverse infrastructure. The existing process is:

- **Manual and error-prone** — CSR generation, CA portal navigation, and cert installation require multiple hand-off steps between agency IT staff.
- **Expiration-prone** — certificates are tracked in spreadsheets; expiration alerts are easily missed, causing outages.
- **Slow** — a new cert can take 1–3 days through manual channels; CertFlow targets under 60 seconds.
- **Undocumented** — no immutable audit trail exists for certificate operations, creating FISMA/CJIS compliance gaps.

CertFlow was explored to determine whether an AI-enabled, automated pipeline could reduce this burden while improving compliance posture.

---

## PoC Scope and Demonstrated Capabilities

| Capability | Description |
|---|---|
| Automated request pipeline | Full lifecycle from request to delivery in under 60 seconds |
| Policy enforcement | Domain allowlist, rate-limit, wildcard-approval, and CAA pre-check rules enforced automatically |
| Multi-CA support | GlobalSign, DigiCert, and Entrust with automatic failover on CAA mismatch |
| Exception queue | Failed requests surface in an admin queue with remediation options (retry, extend timeout, failover CA, override) |
| Break-glass controls | Pause/resume all automation instantly with a reason log |
| One-click renewal | Certs approaching expiration can be renewed without re-entering a form |
| AI assistant | Amazon Bedrock-powered assistant for certificate queries, CSR field autofill, and error diagnosis |
| Audit log | Every action is logged append-only with actor, timestamp, and payload; exportable as NDJSON |
| Slack integration | Delivery notifications posted to agency Slack channels on cert issuance |
| Multi-tenant admin | Agency tenant management with per-tenant policy tiers, quotas, and approver chains |

**Pilot scope:** 10 of 150 Mississippi executive-branch agencies, with MDA (Mississippi Development Authority) as the lead tenant.

---

## Architecture Overview

```
Browser (React/Vite)
        │
        ▼
  API Gateway (REST)
        │
   ┌────┴────┐
   │         │
Lambda     Step Functions State Machine
(CRUD)     (Certificate Pipeline)
   │         │
   │    ┌────┴──────────────────────┐
   │    │  CheckPolicy → GenerateCSR → SubmitToCA → RetrieveCert  │
   │    │  → BundlePFX → InstallCert → BindSite → Deliver         │
   │    └───────────────────────────┘
   │         │
DynamoDB  Secrets Manager (keys)
           ACM (AWS Certificate Manager)
           Amazon Bedrock (AI assistant)
```

The frontend is a React 19 + TypeScript SPA. The backend pipeline runs as an AWS Step Functions state machine with Lambda handlers at each step. Certificate private keys are sealed in AWS Secrets Manager. All audit events are written to DynamoDB with an S3 Object Lock export path for long-term immutable retention.

> **Note:** The current repository contains the full frontend implementation. The backend pipeline is mocked in `frontend/src/mocks/` to enable standalone demonstration without live AWS credentials.

---

## Repository Structure

```
.
├── README.md
├── LICENSE
├── .gitignore
├── .env.example
├── CHANGELOG.md
├── frontend/               # React + TypeScript + Vite application
│   ├── src/
│   │   ├── components/     # UI components (pages, layout, shared)
│   │   ├── mocks/          # Mock API, seed data, autopilot demo script
│   │   ├── store/          # Zustand state management
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Utilities (markdown, cn, autopilot-motion)
│   │   └── types/          # TypeScript type definitions
│   ├── public/             # Static assets
│   └── package.json
└── docs/
    ├── architecture.md     # Detailed architecture notes
    ├── setup.md            # Installation and run instructions
    ├── data-notes.md       # Data sourcing and mock data notes
    ├── testing.md          # Validation approach and results
    ├── limitations.md      # Known gaps and PoC boundaries
    ├── closeout.md         # Hub PoC closeout summary
    └── images/             # Architecture diagrams and screenshots
```

---

## Setup

### Prerequisites

- Node.js 20+
- npm 10+

### Install and Run

```bash
# Clone the repository
git clone https://github.com/Mississippi-AI-Innovation-Hub/Golden-Automators-CertFlow.git
cd Golden-Automators-CertFlow

# Install frontend dependencies
cd frontend
npm install

# Start development server
npm run dev
```

App runs at `http://localhost:5173` by default.

### Configuration

Copy `.env.example` to `.env` and supply values if connecting to a live AWS backend:

```bash
cp .env.example .env
```

The default configuration runs entirely with mock data — no AWS credentials are required to run the demo.

---

## Data Notes

This repository does not include any real agency data. All certificate records, request histories, audit logs, and tenant data visible in the application are synthetically generated in `frontend/src/mocks/seed.ts`. Domain names used in mock data reflect real MDA public domains (`mississippi.org`) for demo realism but contain no actual certificate material.

---

## Usage / Demo

After starting the dev server, the full application is available at `http://localhost:5173`. To run the automated demo:

1. Open the app in a browser.
2. Click the **Autopilot** button in the top-right corner.
3. The demo walks through: certificate inventory, one-click renewal, new request + pipeline, exception handling, break-glass controls, Slack integration, and the activity audit log.

Manual exploration: all routes are accessible from the sidebar — Dashboard, Activity, Exceptions, Agencies, Integrations, Reports.

---

## Testing and Evaluation

The PoC was validated through live demo walkthrough with stakeholders. Key results:

| Test Area | Target | Result |
|---|---|---|
| End-to-end pipeline (mock) | < 60 seconds | ~8–12 seconds (mock) |
| Exception handling | All 3 exception types surfaced and resolvable | Demonstrated |
| Break-glass pause/resume | Immediate visual state change | Demonstrated |
| Renewal without form | Zero-touch one-click renewal | Demonstrated |
| Audit log completeness | All actions logged with actor + timestamp | Demonstrated |
| AI assistant response | Contextual to current page/cert | Demonstrated |

See `docs/testing.md` for full notes.

---

## Limitations

- **Backend is mocked.** The production Step Functions pipeline, Lambda handlers, and DynamoDB tables are not included in this repository. The frontend mocks simulate all API responses.
- **No real CA integration.** GlobalSign, DigiCert, and Entrust connections are simulated.
- **No authentication.** The demo uses a hardcoded identity (`certs@mda.ms.gov`). Cognito/Entra ID integration is architected but not implemented in the PoC.
- **Single-tenant demo.** The admin view shows 10 mock tenants but the pipeline only exercises the MDA tenant.
- **No automated test suite.** Validation was done through live demo walkthrough, not unit or integration tests.

See `docs/limitations.md` for the complete list.

---

## Disclaimer

This repository contains code and supporting materials developed as part of a Mississippi Artificial Intelligence Innovation Hub Proof of Concept project. The contents are provided for prototype demonstration purposes. They are not production ready by default and may include simplified workflows, incomplete security guardrails, placeholder integrations, or reduced controls appropriate only for a Proof-of-Concept environment.

---

## License

MIT License — see [LICENSE](LICENSE) for full terms.

---

## Contributors

Developed by the Mississippi AI Innovation Hub team in partnership with the Mississippi Development Authority (MDA).

Built for the MS AI Innovation Hub · Per Executive Order 1584 · Powered by Amazon Web Services.
