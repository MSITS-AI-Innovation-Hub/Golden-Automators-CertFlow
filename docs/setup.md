# CertFlow — Setup and Deployment

## Local Development (Mock Mode)

No AWS credentials required. All backend calls are intercepted by the mock layer in `frontend/src/mocks/`.

### Prerequisites

| Requirement | Version |
|---|---|
| Node.js | 20 or higher |
| npm | 10 or higher |
| Git | Any recent version |

### Steps

```bash
# 1. Clone
git clone https://github.com/Mississippi-AI-Innovation-Hub/Golden-Automators-CertFlow.git
cd Golden-Automators-CertFlow

# 2. Install
cd frontend
npm install

# 3. Run
npm run dev
```

App is available at `http://localhost:5173`.

### Build for Production Preview

```bash
cd frontend
npm run build
npm run preview
```

---

## Environment Configuration

Copy `.env.example` to `.env.local` in the `frontend/` directory. For mock-only mode, no variables are required. For live AWS backend connectivity:

| Variable | Description |
|---|---|
| `VITE_API_ENDPOINT` | API Gateway URL |
| `VITE_COGNITO_USER_POOL_ID` | Cognito User Pool ID |
| `VITE_COGNITO_CLIENT_ID` | Cognito App Client ID |
| `BEDROCK_MODEL_ID` | Amazon Bedrock model (default: `amazon.nova-pro-v1:0`) |

---

## AWS Infrastructure (Production)

The backend infrastructure is designed for AWS and would be deployed via CDK or Terraform. Required services:

- **Step Functions** — certificate pipeline state machine
- **Lambda** — individual pipeline step handlers
- **DynamoDB** — certificates, requests, audit log tables
- **Secrets Manager** — certificate private key storage
- **API Gateway** — REST API + WebSocket (AI assistant streaming)
- **Cognito** — user authentication and group-based RBAC
- **S3 + Object Lock** — immutable audit log archive
- **Amazon Bedrock** — AI assistant model inference

> Infrastructure as code is not included in this PoC repository. The mock layer fully simulates backend behavior for demonstration purposes.

---

## Known Setup Issues

- On Windows, ensure Node.js is added to PATH before running `npm` commands.
- If port 5173 is in use, Vite will automatically try 5174, 5175, etc.
- The autopilot demo requires a 1920×1080 or larger viewport for best layout results.
