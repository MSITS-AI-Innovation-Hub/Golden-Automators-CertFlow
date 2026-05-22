# Changelog

## [1.0.0] — 2026-05-21

Initial PoC release for Mississippi AI Innovation Hub closeout.

### Included
- Full certificate lifecycle pipeline (request → policy → CSR → CA → install → bind → deliver)
- Multi-CA support: GlobalSign, DigiCert, Entrust with automatic failover
- Exception handling queue with retry, timeout extension, CA failover, and override
- Break-glass pause/resume controls with reason logging
- One-click and scheduled certificate renewal
- Amazon Bedrock AI assistant with page-context awareness
- Global activity audit log with live-tail and NDJSON export
- Slack delivery notifications (connected via Integrations page)
- Multi-tenant agency administration (policy tiers, quotas, approver chains)
- Automated demo autopilot mode
- MDA (Mississippi Development Authority) pilot tenant configuration
