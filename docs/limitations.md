# CertFlow — Limitations and PoC Boundaries

## Production Readiness

This is a Proof of Concept. The following gaps exist between the current state and a production-ready system:

## Backend

- **Pipeline is mocked.** AWS Step Functions, Lambda, DynamoDB, Secrets Manager, and ACM are not implemented. The frontend mock layer simulates all API calls.
- **No real CA integration.** GlobalSign Atlas, DigiCert, and Entrust API connections are not built. CA responses are simulated with realistic timing and error scenarios.
- **No real private key management.** Key generation and Secrets Manager sealing are simulated. A production system requires HSM-backed key generation or at minimum KMS-envelope encryption.

## Authentication and Authorization

- **No real authentication.** A hardcoded demo identity (`certs@mda.ms.gov`) is used throughout. Cognito User Pool and group-based RBAC are architected but not implemented.
- **No session management.** There are no real access tokens, refresh flows, or session expiry.

## Multi-Tenancy

- **Single pipeline.** The demo pipeline only exercises the MDA tenant. Per-tenant isolation (separate IAM roles, separate Step Functions executions, tenant-scoped DynamoDB access) is not implemented.
- **10 mock tenants.** The admin console shows 10 agencies but they are all read-only seed data.

## Infrastructure

- **No IaC included.** CDK or Terraform for the production AWS stack is not part of this repository.
- **No CI/CD pipeline.** Automated deployment, testing, or build validation is not configured.
- **No real Slack webhook.** The Slack notification integration dispatches a browser-side toast only; no actual Slack API call is made.

## Testing

- **No automated test suite.** There are no unit tests, integration tests, or end-to-end tests. Validation was done through live demo walkthrough.

## Scope Items Not Implemented

| Item | Notes |
|---|---|
| Bulk renewal | Deferred — select multiple certs and renew all |
| Self-service agency onboarding | Separate product flow, not in PoC scope |
| Continuous CA reconciliation | Nightly Lambda comparing issued list — deferred |
| HSM-backed keys | Fundamental architectural addition — out of PoC scope |
| ServiceNow / ITSM ticket bridge | Documented as future integration |
| Notification preference UI | Per-agency email/Slack routing configuration |
| Cross-account IAM model | Multi-account deployment pattern |
