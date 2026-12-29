<div align="center">

# 🎙️ VyaparVoice

### **Cloud-Native B2B Wholesale E-Commerce & Multilingual AI Voice Billing Platform**

[![MERN Stack](https://img.shields.io/badge/Stack-MERN-orange?style=for-the-badge)](https://www.mongodb.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Express 5](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-Orchestrated-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white)](https://kubernetes.io/)
[![Terraform](https://img.shields.io/badge/Terraform-IaC-7B42BC?style=for-the-badge&logo=terraform&logoColor=white)](https://www.terraform.io/)
[![AWS](https://img.shields.io/badge/AWS-VPC%20%7C%20S3%20%7C%20SQS%20%7C%20SNS%20%7C%20IAM-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white)](https://aws.amazon.com/)

**VyaparVoice** unifies a full-scale **B2B Wholesale Storefront**, a **Multilingual AI Voice Billing POS** (Marathi, Hindi, English), and an **Admin Operations Console**—containerized with **Docker**, orchestrated on **Kubernetes**, and integrated with **AWS (VPC, S3, SQS, SNS, IAM)** provisioned via modular **Terraform**.

</div>

---

## ✨ Platform Highlights

- **Three Role-Based Portals**:
  1. **Citizen / Retailer Storefront** (`customer`): Multilingual search (English/Marathi/Hindi), MOQ-enforced cart, UPI checkout & payment proof upload, live Socket.IO order tracking, and self-service cancellation.
  2. **Counter Voice Billing POS** (`billing`): Continuous speech recognition in **Marathi (`mr-IN`)**, **Hindi (`hi-IN`)**, and **English (`en-IN`)**, Levenshtein fuzzy matcher, disambiguation cards, automated unit conversion (`bag`, `tin`, `dozen`, `packet`, `gram ↔ kg`), and 42-column thermal receipt generation.
  3. **Admin Control Center** (`admin`): Unified Web + POS revenue dashboard, inventory & multilingual alias editor, bulk CSV/JSON import, UPI verification, voice NLP transcript analytics, and staff management.
- **Cloud-Native & Pluggable AWS Architecture**:
  - **Containerized Multi-Tier Stack**: Multi-stage Vite → Nginx frontend (`client/Dockerfile`) and hardened non-root Node.js API (`server/Dockerfile`) with `/health` probes.
  - **Kubernetes Orchestration**: Declarative manifests (`k8s/`) with `Namespace`, `ConfigMap`, `Secret`, `ClusterIP`/`LoadBalancer` Services, and readiness/liveness probes.
  - **Terraform Infrastructure as Code**: Modular AWS provisioning (`terraform/`) for a multi-AZ VPC, private S3 bucket, SQS event queue + Dead-Letter Queue (DLQ), SNS alerts topic, and least-privilege IAM policy.
  - **Zero Lock-In Fallbacks**: Environment-driven AWS integration (`STORAGE_PROVIDER=s3`, `SQS_QUEUE_URL`, `SNS_TOPIC_ARN`) falls back cleanly to Cloudinary/base64 and in-memory events when AWS infrastructure is torn down (`terraform destroy`).

---

## 🏗️ System & Cloud Architecture

```mermaid
flowchart TB
    User(["Browser / Shop Counter / Admin"])

    subgraph K8s ["Kubernetes Cluster (Docker Desktop / Local)"]
        LB["Service: client (LoadBalancer :80)"]
        subgraph ClientPod ["Pod: vyaparvoice-client (Nginx 1.27)"]
            SPA["React 19 + Tailwind SPA\n(Voice NLP + Storefront + Admin)"]
            Proxy["Nginx Reverse Proxy\n(/api/* & /socket.io/*)"]
        end
        SrvSvc["Service: server (ClusterIP :5000)"]
        subgraph ServerPod ["Pod: vyaparvoice-server (Node 20 Alpine)"]
            API["Express 5 REST API\n(JWT Auth + RBAC + Rate Limit)"]
            WS["Socket.IO Real-Time Engine"]
            AWSMod["Pluggable AWS Adapter\n(server/src/config/aws.js)"]
        end
        CM[("ConfigMap & Secrets")]
    end

    subgraph CloudData ["Managed Database"]
        Atlas[("MongoDB Atlas\n6 Mongoose Models")]
    end

    subgraph AWS ["AWS Cloud (ap-south-1 — Provisioned via Terraform)"]
        VPC["VPC (10.0.0.0/16)\n2 AZs: Public/Private Subnets + IGW + SG"]
        S3[("Amazon S3\nMedia & UPI Proofs\n(Private + SSE)")]
        SQS["Amazon SQS\nOrder/Bill Event Queue\n+ Dead-Letter Queue"]
        SNS["Amazon SNS\nOrder & POS Alerts Topic"]
        IAM["IAM Least-Privilege User\n(S3 + SQS + SNS Policy)"]
    end

    User -->|HTTP / WebSocket| LB --> SPA
    SPA --> Proxy --> SrvSvc --> API
    API <--> WS
    API <--> Atlas
    CM -.-> ServerPod
    API --> AWSMod
    AWSMod -->|PutObject| S3
    AWSMod -->|SendMessage| SQS
    AWSMod -->|Publish| SNS
    IAM -.->|Least-Privilege Policy| S3
    IAM -.-> SQS
    IAM -.-> SNS
```

---

## 📸 Application & Cloud Showcase

### Application Portals

| Landing & Role Portal | Wholesale Product Catalog |
| :---: | :---: |
| ![Landing Portal](docs/images/landing-portal.png) | ![Wholesale Catalog](docs/images/wholesale-catalog.png) |
| **Multilingual AI Voice Billing POS** | **Admin Unified Operations Dashboard** |
| ![AI Voice Billing POS](docs/images/voice-billing-pos.png) | ![Admin Dashboard](docs/images/admin-dashboard.png) |

### AWS Infrastructure Verification (Provisioned via Terraform, Consumed by Kubernetes)

| Amazon S3 — Live Upload from Kubernetes Pod (`provider: s3`) | Amazon SQS — Async Event Queue & Dead-Letter Queue |
| :---: | :---: |
| ![AWS S3 Bucket](docs/images/aws-s3-bucket.png) | ![AWS SQS Queues](docs/images/aws-sqs-queues.png) |

---

## 🎙️ Multilingual Voice NLP Pipeline

VyaparVoice's real-time NLP engine (`client/src/utils/voiceParser.js`) handles mixed Marathi, Hindi, Hinglish, and English voice commands:

1. **Intent & Command Detection**: `cancel last` / `mageel kaadh` / `मागचा काढ` removes the last line item; `remove [item]` / `हटाओ [item]` removes a specific item; `clear bill` / `बिल क्लिअर` resets the bill.
2. **Multilingual Number & Unit Parsing**: Normalizes spoken Devanagari and Romanized numbers (`ek`/`एक` → `1`, `ardha`/`अर्धा` → `0.5`, `dhed`/`दीड` → `1.5`, `shambhar`/`शंभर` → `100`) and converts units (`kilo`/`किलो` → `kg`, `darjan`/`डझन` → `dozen`, `bora`/`पोतं` → `bag`, `tin`, `packet`).
3. **Levenshtein Fuzzy Matching & Disambiguation**: Matches transcripts against canonical product names and multilingual aliases with a `0.45` similarity threshold, surfacing interactive disambiguation cards when top matches are close.
4. **Transcript Analytics**: Logs utterance match rates, confidence scores, and language distribution to MongoDB (`TranscriptLog`).

---

## 📁 Repository Structure

```text
vyaparvoice/
├── client/                         # React 19 + Vite + Tailwind + Zustand Frontend
│   ├── Dockerfile                  # Multi-stage Vite build -> Nginx 1.27 Alpine
│   ├── nginx.conf                  # SPA routing + /api & /socket.io reverse proxy
│   └── src/                        # Storefront, Voice POS, Admin Console & voiceParser.js
├── server/                         # Express 5 + Mongoose 9 + Socket.IO Backend
│   ├── Dockerfile                  # Non-root Node 20 Alpine production container
│   ├── server.js                   # App entry point, health probes, Socket.IO & auto-seed
│   └── src/
│       ├── config/                 # db.js (MongoDB Atlas), aws.js (S3/SQS/SNS), cloudinary.js, socket.js
│       ├── controllers/            # auth, product, order, bill, log, admin, upload
│       ├── middleware/             # authenticateToken, requireRole, rateLimiter, upload
│       ├── models/                 # User, Product, Order, Bill, TranscriptLog, Settings
│       ├── routes/                 # REST API route modules
│       └── scripts/                # seedAll.js (users, 30 multilingual products, settings)
├── k8s/                            # Kubernetes Manifests (Docker Desktop / EKS-ready)
│   ├── namespace.yaml              # Dedicated vyaparvoice namespace
│   ├── configmap.yaml              # Environment & AWS resource configuration
│   ├── secret.example.yaml         # Secret template for DB, JWT & AWS keys
│   ├── server-deployment.yaml      # Express Deployment (readiness/liveness probes) + Service
│   ├── client-deployment.yaml      # Nginx SPA Deployment + LoadBalancer Service
│   └── ingress.yaml                # Ingress routing rules (/api, /socket.io, /)
├── terraform/                      # Modular AWS Infrastructure as Code
│   ├── providers.tf                # AWS provider (~> 5.70) & default resource tags
│   ├── variables.tf                # Region, project, environment & VPC CIDR variables
│   ├── vpc.tf                      # 2-AZ VPC, public/private subnets, IGW & Security Group
│   ├── s3_sqs_sns.tf               # Private S3 bucket, SQS queue + DLQ & SNS alerts topic
│   ├── iam.tf                      # Least-privilege IAM user & scoped S3/SQS/SNS policy
│   └── outputs.tf                  # Resource IDs, ARNs & generated app credentials
├── docker-compose.yml              # Local multi-container stack (client + server)
└── docs/images/                    # Curated platform & AWS Console screenshots
```

---

## 🚀 Deployment & Quick Start

### Prerequisites
- **Node.js** v20+ & **MongoDB Atlas** cluster URI
- **Docker Desktop** (with Kubernetes enabled for K8s deployment)
- **Terraform** v1.6+ & **AWS CLI** (for AWS infrastructure provisioning)

### Option 1 — Run with Docker Compose (`http://localhost:3000`)
Configure `server/.env` from [server/.env.example](server/.env.example), then run:
```powershell
docker compose up -d --build
```

### Option 2 — Deploy on Local Kubernetes (`http://localhost`)
```powershell
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl create secret generic vyaparvoice-secrets -n vyaparvoice --from-env-file=server/.env
kubectl apply -f k8s/server-deployment.yaml
kubectl apply -f k8s/client-deployment.yaml
kubectl get all -n vyaparvoice
```

### Option 3 — Provision AWS Infrastructure with Terraform
```powershell
cd terraform
terraform init
terraform plan
terraform apply

# Connect local Kubernetes to provisioned AWS S3, SQS & SNS:
# Update k8s/configmap.yaml with terraform outputs and create vyaparvoice-aws-secrets

# Tear down all AWS resources cleanly when finished:
terraform destroy
```

### Option 4 — Standard Local Development
```powershell
npm run install:all
npm run dev:server   # Terminal 1: API on http://localhost:5000
npm run dev:client   # Terminal 2: UI on http://localhost:5173
```

---

## 🔐 Demo Credentials

Use the **Quick Demo Login** cards on `/login` or sign in manually:

| Portal / Role | Identifier | Password | Landing Route |
| :--- | :--- | :--- | :--- |
| **Admin Console** | `admin@mystore.com` or `admin` | `Admin@123456` | `/admin/dashboard` |
| **Counter Voice POS** | `billing@mystore.com` or `billing` | `bill123` | `/voice-billing` |
| **Citizen / Retailer** | `customer@mystore.com` | `cust123` | `/shop` |

---

## 📡 API Reference Overview

| Module | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | `POST /register`, `POST /login`, `POST /refresh-token`, `POST /logout`, `GET /me` |
| **Products** | `/api/products` | `GET /`, `GET /voice-catalog`, `GET /slug/:slug`, `POST /`, `POST /bulk`, `PUT /:id`, `DELETE /:id` |
| **Orders** | `/api/orders` | `POST /`, `GET /my-orders`, `PUT /:id/cancel`, `POST /:id/payment-proof`, `GET /admin/all`, `PUT /:id/status`, `PUT /:id/verify-payment`, `DELETE /:id` |
| **Voice Bills** | `/api/bills` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `POST /:id/print`, `DELETE /:id` |
| **Voice Logs** | `/api/logs` | `POST /`, `GET /` (match-rate & language analytics) |
| **Admin** | `/api/admin` | `GET /dashboard`, `GET /users`, `POST /users`, `PUT /users/:id/toggle`, `DELETE /:id`, `GET/PUT /settings` |
| **Uploads** | `/api/upload` | `POST /` (AWS S3 when `STORAGE_PROVIDER=s3`, Cloudinary/base64 fallback) |
| **Health** | `/api/health` | `GET /api/health`, `GET /health` (Kubernetes readiness/liveness probe) |

---

<div align="center">
Built with <strong>MERN • Docker • Kubernetes • Terraform • AWS</strong> • <strong>VyaparVoice</strong>
</div>
