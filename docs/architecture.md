# CertFlow — Architecture

## Overview

CertFlow is a serverless, event-driven PKI automation platform built on AWS. The frontend is a React SPA that communicates with an API Gateway endpoint. All certificate lifecycle operations are executed by an AWS Step Functions state machine with Lambda handlers at each step.

## Component Map

```
┌─────────────────────────────────────────────────────────────┐
│                    Browser (React SPA)                       │
│  Dashboard · Exceptions · CertDetail · Activity · Admin     │
└─────────────────┬───────────────────────────────────────────┘
                  │ HTTPS / REST
                  ▼
┌─────────────────────────────────────────────────────────────┐
│               Amazon API Gateway                             │
└────┬────────────────────────────────┬────────────────────────┘
     │                                │
     ▼                                ▼
┌─────────────┐              ┌────────────────────────────────┐
│  Lambda     │              │  Step Functions State Machine  │
│  (CRUD ops) │              │  Certificate Pipeline          │
│             │              │  ┌──────────────────────────┐  │
│  getCerts   │              │  │ CheckPolicy              │  │
│  getRequest │              │  │ → CAAPrecheck            │  │
│  listLogs   │              │  │ → GenerateCSR            │  │
│  etc.       │              │  │ → SubmitToCA             │  │
└──────┬──────┘              │  │ → RetrieveCert           │  │
       │                     │  │ → BundlePFX              │  │
       ▼                     │  │ → InstallCert            │  │
┌─────────────┐              │  │ → BindSite               │  │
│  DynamoDB   │              │  │ → FortiManagerSync       │  │
│             │◄─────────────│  │ → VerifiedLive           │  │
│  certs      │              │  │ → Deliver                │  │
│  requests   │              │  └──────────────────────────┘  │
│  audit-log  │              └────────────────────────────────┘
└─────────────┘                          │
                                         ▼
                              ┌──────────────────────┐
                              │  AWS Secrets Manager  │
                              │  (private keys)       │
                              └──────────────────────┘
                                         │
                              ┌──────────────────────┐
                              │  CA APIs             │
                              │  GlobalSign Atlas    │
                              │  DigiCert            │
                              │  Entrust             │
                              └──────────────────────┘
```

## AI Assistant

The built-in AI assistant is powered by **Amazon Bedrock**. The frontend sends the user's message plus a structured page-context object (current page, domain, agency) to a Lambda function that invokes the Bedrock model and streams the response back via API Gateway WebSocket.

## Audit Log

Every pipeline event, admin action, and exception resolution is written to the `certflow-audit-log` DynamoDB table. An S3 export Lambda copies completed records to an S3 bucket with **Object Lock (WORM)** enabled for immutable long-term retention, supporting FISMA / CJIS evidence requirements.

## Authentication

User authentication uses **Amazon Cognito** with group-based role mapping:
- `MDA-CertAdmins` → agency cert admin (can submit requests, view own certs)
- `ITS-Admins` → platform admin (full access including exception queue and tenant management)

## PoC vs Production

In the current PoC, the backend pipeline is mocked in `frontend/src/mocks/`. The architecture described above reflects the intended production design and was used as the basis for the AWS cost analysis.
