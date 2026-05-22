# CertFlow — Data Notes

## Summary

This repository does not include any real agency data, real certificates, private keys, or production configuration. All data visible in the application is synthetically generated.

## Synthetic Data Sources

| Data Type | Location | Description |
|---|---|---|
| Certificate records | `frontend/src/mocks/seed.ts` | 11 synthetic certs across 10 mock agencies |
| Certificate requests | `frontend/src/mocks/seed.ts` | 5 synthetic requests including exception states |
| Audit log events | `frontend/src/mocks/seed.ts` | ~30 synthetic events per cert |
| Agency tenants | `frontend/src/mocks/seed.ts` | 10 mock agency tenants with synthetic quotas and costs |
| Integration status | `frontend/src/mocks/seed.ts` | Mock integration statuses (ServiceNow, Splunk, Slack, etc.) |
| Pipeline steps | `frontend/src/mocks/api.ts` | Simulated pipeline progression with realistic timing |

## Domain Names

Mock certificate domains use real MDA public domain patterns (`mississippi.org`, `grants.mississippi.org`, `portal.mississippi.org`) for demo realism. These domains are used only as label strings — no actual TLS certificates, DNS records, or cryptographic material for these domains is included anywhere in the repository.

## No Real Certificates

No actual X.509 certificates, private keys, CSRs, PFX bundles, or CA-issued material of any kind appears in this repository. The certificate fingerprints, serial numbers, and issuer strings shown in the UI are deterministically generated from seed strings using a simple hash function.

## Cost Data

AWS cost figures shown in the Reports page are based on a real cost analysis of MDA's 2-certificate workload at published AWS public pricing (April 2026). They are illustrative estimates, not invoiced amounts.
