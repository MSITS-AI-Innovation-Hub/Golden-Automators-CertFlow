# Innovation Hub PoC Closeout — CertFlow

---

## 2. Project Information

| Field | Value |
|---|---|
| Project Title | CertFlow — PKI Lifecycle Automation for Mississippi State Agencies |
| Agency Partner | Mississippi Development Authority (MDA) |
| Student Team / Institution | Mississippi AI Innovation Hub |
| Hub Project Team | Mississippi AI Innovation Hub |
| Faculty Advisor / Mentor | TBD |
| Project Start Date | 2026 |
| Project End Date | May 2026 |
| Date of Closeout | May 21, 2026 |
| Primary Repository Link | https://github.com/Mississippi-AI-Innovation-Hub/Golden-Automators-CertFlow |
| Demo / Readout Date | May 2026 |
| Document Version | v1.0 |

---

## 3. Executive Summary

This Proof of Concept explored whether an AI-enabled, fully automated pipeline could help Mississippi state agencies eliminate the manual burden of TLS certificate lifecycle management. During the project period, the team developed and demonstrated a full-stack web application with an end-to-end certificate pipeline — from agency request through policy enforcement, CSR generation, CA submission, installation, binding, and delivery — with an integrated exception handling queue, break-glass controls, one-click renewal, Amazon Bedrock AI assistant, and immutable audit log.

The PoC successfully demonstrated that the full certificate lifecycle can be executed in under 60 seconds with zero manual steps for standard requests, compared to the current 1–3 day manual process. Exception scenarios (DNS propagation failures, CAA record mismatches, wildcard approval requirements) are surfaced automatically and resolved through a structured admin queue. The PoC indicates strong feasibility for production continuation, subject to backend infrastructure build-out, CA API integration, and security review.

---

## 4. Agency Problem Addressed

Mississippi state agencies collectively manage hundreds of TLS certificates across diverse web infrastructure. The current process requires:

- Manual CSR generation using OpenSSL or IIS tooling, requiring technical staff knowledge.
- Navigation through CA vendor portals (GlobalSign, DigiCert, or Entrust) with separate accounts per agency.
- Manual certificate installation and IIS/Nginx binding steps, often requiring server access.
- Expiration tracking in spreadsheets or email reminders — a process that regularly fails, causing outages and compliance gaps.
- No centralized audit trail for certificate operations, creating FISMA and CJIS evidence gaps.

The process takes 1–3 days per certificate under normal conditions and longer when DNS validation fails or CA portals have issues. As the CA/B Forum shortens maximum certificate lifetimes (currently 200 days, moving toward 47 days), the manual renewal burden will increase 8x, making automation not optional but necessary.

---

## 5. PoC Objectives

| Objective | Intended Outcome | Status |
|---|---|---|
| Automate the full cert lifecycle | Request to delivery in < 60 seconds with zero manual steps | Completed |
| Surface exception handling | Failed pipeline steps routed to admin queue with remediation options | Completed |
| Demonstrate renewal automation | One-click and scheduled renewal without re-entering form data | Completed |
| Provide audit visibility | Every action logged append-only with actor, timestamp, and payload | Completed |
| AI-assisted operations | Context-aware assistant for cert queries, CSR help, and error diagnosis | Completed |
| Multi-agency administration | Per-tenant policy tiers, quotas, and approver chain management | Completed |
| Cost analysis | Quantify AWS operational cost at MDA's actual certificate volume | Completed |

---

## 6. Scope

### 6.1 Scope Completed

- Full certificate pipeline UI with Step Functions-equivalent stages visualized in real time
- Policy enforcement: domain allowlist, rate limits, wildcard approval, CAA pre-check
- Multi-CA support: GlobalSign, DigiCert, Entrust with failover on CAA mismatch
- Exception queue with retry, extend-timeout, CA failover, and GRC override options
- Break-glass pause/resume with reason logging
- One-click renewal from cert table and cert detail page
- Automatic renewal scheduling with `autoRenewAt` threshold (30 days)
- CertDetail page with tabbed Overview / Logs / Policy views
- Global Activity Log with live-tail toggle and NDJSON export
- Amazon Bedrock AI assistant with page-context awareness and markdown rendering
- Slack delivery notifications gated behind explicit integration connect step
- Admin: Agency Tenants, Integrations, Reports pages
- Autopilot demo mode (~110-second scripted walkthrough)
- Dark/light theme with MS state seal + MDA branding
- AWS cost analysis for MDA's 2-certificate workload ($37.10/month baseline, $0.00052/renewal)

### 6.2 Scope Not Completed

| Scope Item | Completion Level | Reason / Notes |
|---|---|---|
| Production AWS backend | Not completed | PoC scope — frontend mock only |
| Real CA API integration | Not completed | PoC scope — responses simulated |
| Cognito authentication | Not completed | Hardcoded demo identity used |
| Infrastructure as code (CDK/Terraform) | Not completed | Time constraint — architecture documented |
| Automated test suite | Not completed | Validated via live demo walkthrough |

### 6.3 Out of Scope Boundaries Maintained

- No production deployment occurred.
- No real agency certificate data was used or stored.
- No live CA API calls were made.
- No production AWS accounts were modified.
- No real private keys were generated or handled.

---

## 7. Solution Overview

CertFlow is a web-based PKI operations dashboard and automation engine. Primary users during the PoC were MDA IT administrators and ITS platform administrators. The core workflow is:

1. Agency IT submits a certificate request (domain + justification — all other fields auto-filled).
2. CertFlow runs a policy check pipeline automatically.
3. If policy passes: CSR is generated, submitted to CA, cert retrieved, installed, bound, and delivered within seconds.
4. If policy fails: request routes to the exception queue where an admin can retry, escalate, or override.
5. Approaching-expiration certs trigger one-click or fully automatic renewal with no user input.

The interface is a React SPA with a dark-themed dashboard. The backend pipeline (mocked in this PoC) is designed as an AWS Step Functions state machine with Lambda at each step.

---

## 8. Demonstrated Capabilities

| Capability | What Was Demonstrated | Validation Method | Result |
|---|---|---|---|
| Automated cert pipeline | Full 10-step pipeline from request to delivery | Autopilot walkthrough | Demonstrated |
| Policy enforcement | Wildcard blocked → exception queue | Live demo | Demonstrated |
| DNS failure handling | Auto-retry with countdown; manual retry option | Live demo | Demonstrated |
| CAA mismatch + failover | CA failover to DigiCert on CAA restriction | Live demo | Demonstrated |
| Break-glass controls | Pause all automation with reason; resume | Live demo (UI-driven) | Demonstrated |
| One-click renewal | Renew expiring cert, zero form fields | Autopilot walkthrough | Demonstrated |
| AI assistant | Cert expiry query, CSR autofill, error diagnosis | Manual interaction | Demonstrated |
| Audit log | Per-cert and global activity feed with filter + export | Autopilot walkthrough | Demonstrated |
| Slack integration | Connect → cert delivery fires toast | Autopilot walkthrough | Demonstrated |
| Cost analysis | $37.10/mo baseline at MDA's 2-cert workload | Presented to stakeholders | Demonstrated |

---

## 9. Technical Architecture Summary

### 9.1 Architecture Overview

See `docs/architecture.md` for the full component map. In summary: React SPA → API Gateway → Lambda (CRUD) + Step Functions (pipeline) → DynamoDB + Secrets Manager + CA APIs + Amazon Bedrock.

### 9.2 Architecture Diagram

See `docs/images/` for architecture diagrams. The pipeline flow is also visualized interactively in the application's PipelineFlowchart component.

### 9.3 Technology Stack

| Layer | Technology / Service | Purpose |
|---|---|---|
| Frontend / UI | React 19, TypeScript, Vite, Tailwind CSS | Certificate dashboard and operations UI |
| State management | Zustand, TanStack Query | Local state, server state caching |
| Backend / APIs | AWS Lambda, API Gateway | CRUD operations and streaming |
| Pipeline orchestration | AWS Step Functions | Certificate lifecycle state machine |
| AI / ML | Amazon Bedrock (Nova Pro) | AI assistant inference |
| Data / Storage | DynamoDB, S3 Object Lock | Certificate records, audit log, WORM archive |
| Secrets | AWS Secrets Manager | Certificate private key storage |
| Infrastructure / Hosting | AWS (us-east-1) | All backend services |
| Authentication | Amazon Cognito (architected) | User identity and RBAC |

---

## 10. Data Sources, Constraints, and Governance Notes

| Dataset | Format | Source / Owner | Data Type | Notes |
|---|---|---|---|---|
| Certificate records | In-memory JS objects | Synthetic (seed.ts) | Synthetic | 11 certs, 10 agencies — no real cert material |
| Certificate requests | In-memory JS objects | Synthetic (seed.ts) | Synthetic | 5 requests including exception states |
| Audit log events | In-memory JS objects | Synthetic (seed.ts) | Synthetic | ~30 events per cert |
| Agency tenant data | In-memory JS objects | Synthetic (seed.ts) | Synthetic | Cost/quota figures are illustrative estimates |
| AWS cost figures | Calculated | AWS public pricing (April 2026) | Public | Based on real MDA cert volume (2 certs) |

---

## 11. Deliverables Produced

| Deliverable | Description | Format |
|---|---|---|
| Source code repository | Full frontend application with mock backend | GitHub |
| Architecture documentation | Component map and deployment notes | Markdown |
| Setup documentation | Install, run, and configuration instructions | Markdown |
| Demo deck | CertFlow presentation for stakeholders | PPTX |
| Autopilot demo | Built-in scripted demo mode (~110 seconds) | In-app feature |
| AWS cost analysis | Real cost breakdown at MDA's certificate volume | Presentation slide |
| PoC closeout document | This document | Markdown / DOCX |

---

## 12. Testing, Evaluation, and Results Summary

| Metric / Test Area | Target | Observed Result | Notes |
|---|---|---|---|
| Pipeline completion time | < 60 seconds | ~8–12 seconds (mocked) | Real CA latency ~20–30s additional |
| Exception routing | All 3 exception types surfaced | All 3 demonstrated | DNS, CAA, wildcard |
| Break-glass response | Immediate UI state change | Immediate | React state-driven |
| Renewal without form | Zero user input after click | Confirmed | Domain/metadata reused from existing cert |
| Audit log completeness | All actions logged | All seeded events visible | Filter + export functional |
| AI assistant relevance | Contextual to current page | Confirmed | Page context injected into prompt |

---

## 13. Lessons Learned

### 13.1 Technical
- AWS Step Functions is well-suited to PKI pipelines — each step maps cleanly to a state, and the error/catch semantics handle CA timeouts gracefully.
- Mock-first development (frontend mocks before backend) allowed rapid UI iteration and a credible demo without requiring live CA accounts.
- Break-glass controls must drive actual React state (not just an API call) for the visual state change to be reliable in a demo context.

### 13.2 Operational
- Certificate renewal frequency will increase dramatically under the CA/B Forum 47-day limit — automation is no longer a nice-to-have.
- The exception queue concept resonated strongly with stakeholders; they recognized the "human in the loop for edge cases" model as appropriate for state government.

### 13.3 Project Execution
- Scoping to a single pilot agency (MDA) with real domain names made the demo more credible and specific.
- Building an autopilot demo mode early paid off — it made every stakeholder review consistent and removed live-demo risk.

---

## 14. Known Issues, Risks, and Limitations

- Backend pipeline is entirely mocked; real CA latency and error rates are not captured.
- No authentication — demo runs as a hardcoded admin identity.
- Slack integration fires a browser-side toast only; no real Slack API call is made.
- Pipeline timing is simulated; real Step Functions execution adds ~200–500ms overhead per step.
- No automated test suite — regression risk exists if code is extended.

---

## 15. Security, Privacy, and Governance Notes

- No real certificate material, private keys, or agency data appears anywhere in the repository.
- The PoC uses hardcoded mock credentials only; no real AWS credentials are committed.
- A production deployment would require: Cognito RBAC review, Secrets Manager key rotation policy, S3 Object Lock retention policy, VPC isolation for Lambda, and a formal FISMA boundary assessment.
- Break-glass controls include reason logging — sufficient for PoC audit trail, but a production system would require integration with a SIEM (e.g., Splunk) for alerting.
- Human approval is required for wildcard certificates — this governance checkpoint is enforced at the policy layer and cannot be bypassed without explicit GRC override.

---

## 16. Production Readiness Disclaimer

This project was completed as a Proof of Concept within a limited project period and controlled development context. The resulting code, workflows, documentation, and artifacts are intended to demonstrate feasibility. The solutions are not production ready by default and should not be interpreted as a security hardened, policy approved, and operationally supported implementation.

Production consideration would require a separate review for architecture, cybersecurity, privacy, accessibility, performance, maintainability, support ownership, governance, and agency operational fit.

---

## 17. Recommended Next Steps

| Recommended Next Step | Why It Is Needed | Priority |
|---|---|---|
| Build AWS backend (Step Functions + Lambda + DynamoDB) | PoC backend is mocked — real pipeline needed for production | High |
| Integrate real CA APIs (GlobalSign Atlas, DigiCert, Entrust) | Core automation value depends on real CA connectivity | High |
| Implement Cognito authentication and RBAC | No real access control exists in the PoC | High |
| Security and privacy review | Required before handling real certificate material | High |
| Expand pilot from 1 to 10 agencies | Validate multi-tenancy isolation and per-agency policy enforcement | Medium |
| Build Infrastructure as Code (CDK or Terraform) | Reproducible deployment across environments | Medium |
| Add automated test suite | No regression safety net currently exists | Medium |
| Implement bulk renewal | Required as cert lifetimes shorten to 47 days | Medium |
| ServiceNow integration | Aligns with existing ITSM workflows at larger agencies | Low |
| HSM-backed key generation | Elevated security requirement for high-security agency tiers | Low |
