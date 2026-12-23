# Pagirvu

[![CI](https://github.com/vijayakumardevforge/PAGIRVU/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/vijayakumardevforge/PAGIRVU/actions/workflows/ci.yml)

**Food and Essential Resource Donation Management Platform**

Pagirvu ("sharing" in Tamil) is a full-stack organisation-to-NGO coordination platform built with **React, TypeScript, Vite, and Tailwind CSS** on the frontend, backed by a **Java 21 + Spring Boot 4.2.0 REST API** and **PostgreSQL / Supabase** persistence managed through **Flyway (`V1`–`V14`)**.

Pagirvu connects verified food and essential-goods donors with approved charitable trusts and NGOs across all 38 districts of Tamil Nadu using auditable verification workflows, geospatial route visualization, direct handover tracking, and bilingual English/Tamil support.

- **Production Web App:** https://pagirvu.onrender.com

---

## Core Capabilities

- **Dual Authentication & Account Security:** Supports standard Email + Password registration (protected by a 6-digit Brevo email OTP check) as well as one-click **Google Sign-In / Sign-Up** (`OAuth2` + Google Identity Services ID-token verification). Includes single-use Forgot Password links (capped at 2 requests per IST day per account) and strict password complexity rules (8–128 characters, at least 1 uppercase letter and 1 special character).
- **Document Verification & Onboarding:** Supports Regular Providers (corporate kitchens, caterers, hotels), Goods-Only Providers, Event-Based Individual Organisers (Aadhaar, optional PAN, and profile photo stored privately), and Charitable Trusts / NGOs across all 38 districts of Tamil Nadu. Verified onboarding sessions preserve entered progress across public navigation until final submission, and new organisations start in `PENDING` status pending manual Administrator review (`PENDING`, `UNDER_REVIEW`, `VERIFIED`, `REJECTED`).
- **Food Donation Coordination & Mapping:** Captures meal category, packaging details, serving arrangement, portion count, preparation and best-before windows (IST), interactive OpenStreetMap/Leaflet coordinate selection, OSRM road-route geometry with Haversine fallback, direct Google Maps navigation deep links, and optional cross-district transport radius rules.
- **Essential Goods & Requirement Matching:** Covers clothes, blankets, books, stationery, toys, and household essentials coordinated strictly within district scope, complete with request negotiation, dispatch batches, and recipient condition confirmation.
- **External Trust Money Instructions (Zero In-App Payment Processing):** Verified NGOs may optionally enable monetary support and publish AES-256-GCM encrypted bank instructions, UPI IDs, and QR codes. Financial transfers happen externally; donors record transfer details and trusts independently confirm or dispute receipts.
- **Bilingual Experience (English & Tamil):** Instant language toggle across public pages, onboarding flows, alerts, and operational dashboards.
- **Oversight, Analytics & Support Inquiries:** Dedicated Administrator and Manager/Owner dashboards monitor verification queues, donation volumes, visitor metrics, submitted Contact page inquiries, and immutable action audit trails while restricting private identity document access strictly to authorized reviewers.

---

## Interface Preview

### Admin Verification Dashboard, Analytics & Oversight
![Admin Verification Queue, Monitoring Analytics, and Audit Dashboard](.github/assets/pagirvu-admin-dashboard.png)

### Interactive Map & Road-Route Estimation (Leaflet + OSRM)
![Food Donation Road Route Distance Map](.github/assets/pagirvu-map-routing.png)

### Bilingual Interface (English & Tamil Toggle)
![Pagirvu Bilingual Tamil Landing Interface](.github/assets/pagirvu-bilingual-ui.png)

---

## Role Architecture

| Role | Scope & Responsibilities |
| :--- | :--- |
| **Manager / Owner (`MANAGER_OWNER`)** | Provisions and manages Administrator accounts, monitors platform verification health, donation analytics, reports, and audit trails (restricted from viewing private KYC documents). |
| **Admin (`ADMIN`)** | Reviews submitted verification documents, approves or rejects organisations with recorded reasons, manages account active/suspended states, monitors all Food/Goods/Money flows, handles public Contact & Support inquiries, and audits system logs. |
| **Donor / Provider (`PROVIDER`)** | Publishes Food surplus or Essential Goods offers, fulfills Trust/NGO requirements, negotiates/accepts requests, records dispatches, logs external financial contributions, and tracks full handover history. |
| **Trust / NGO (`NGO`)** | Discovers district-eligible offers, posts Food/Goods needs, manages incoming batches, confirms handover condition, publishes optional official bank/UPI details, confirms money logs, and records beneficiary distributions. |

---

## Architecture & Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18.3, TypeScript 5.7, Vite 7.3, Tailwind CSS 3.4, React Router DOM 7, Recharts, Leaflet + OpenStreetMap / OSRM, Lucide React |
| **Backend** | Java 21 LTS, Spring Boot 4.2.0 (`Web`, `Data JPA`, `Security`, `Validation`, `Flyway`), HikariCP, JJWT 0.13.0, BCrypt, AES-256-GCM encryption |
| **Database** | PostgreSQL 17 / 18 (`pagirvu_db` locally; Supabase Session Pooler in production), Hibernate `validate` mode, Flyway migrations `V1`–`V14` |
| **Integrations** | Google Identity Services & OAuth2 (`tokeninfo` / JWKS verification), Brevo Transactional Email HTTPS API, OpenStreetMap Nominatim & OSRM |
| **Hosting** | Render Static Site (`pagirvu`), Render Docker Web Service (`pagirvu-backend`), Supabase Managed PostgreSQL |
| **Testing** | JUnit 5, Mockito, Spring Boot `MockMvc` Integration Suite (`56` automated backend tests against PostgreSQL-mode H2), TypeScript `tsc --noEmit`, Vite build |

---

## Repository Layout

```text
PAGIRVU/
├── .github/
│   ├── assets/                  # Application UI screenshots displayed in documentation
│   └── workflows/ci.yml         # GitHub Actions CI (Java 21 Maven tests + Node 20 frontend build)
├── backend/                     # Java 21 + Spring Boot API, Flyway V1-V14 SQL, Dockerfile, test suites
├── frontend/                    # React + TypeScript + Vite web application
├── API_DOCUMENTATION.md         # REST API endpoint contracts and request/response schemas
├── render.yaml                  # Render Blueprint definition (backend Docker + frontend static site)
├── LICENSE                      # Proprietary All Rights Reserved license
└── README.md                    # Project documentation
```

---

## Local Development Setup

### Prerequisites
- **JDK 21** and **PostgreSQL 17/18** running locally on port `5432`
- **Node.js 20+** and `npm`

### 1. Database & Backend (`backend/`)
1. Create the PostgreSQL database (`CREATE DATABASE pagirvu_db;`).
2. Copy `backend/.env.example` to `backend/.env` and populate local database, JWT (`>= 32` chars), AES-256 encryption key (`32` chars), initial Admin/Manager credentials, optional `GOOGLE_CLIENT_ID`, and optional `BREVO_API_KEY` / `MAIL_FROM_EMAIL`.
3. Run verification tests and start the API server:

```powershell
cd backend
.\mvnw.cmd -B clean test
.\mvnw.cmd -B spring-boot:run
```

Backend API runs on `http://localhost:8080/api/v1` and applies Flyway migrations `V1`–`V14` automatically on startup.

### 2. Frontend (`frontend/`)
1. Optionally copy `frontend/.env.example` to `frontend/.env` and set `VITE_GOOGLE_CLIENT_ID` (if omitted, the frontend automatically reads the public client ID from `/api/v1/public/auth-config`).
2. Install dependencies and start the Vite development server:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000/` (Vite proxies `/api` requests to `http://localhost:8080`). To create an optimized production bundle:

```bash
npm run build
```

---

## Security & Deployment Notes

- Environment files (`backend/.env`, `frontend/.env`) and local secret vaults are strictly excluded via `.gitignore` and never tracked in version control.
- Bank account numbers are encrypted at rest with AES-256-GCM; user passwords are salted and hashed with BCrypt; password reset tokens and email OTP verification codes/proofs are persisted solely as SHA-256 digests with single-use atomic consumption.
- See [backend/README.md](backend/README.md) and [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for deployment environment configuration and endpoint references.

---

## License

**Proprietary — All Rights Reserved.**

Copyright (c) 2026 Vijayakumar (Pagirvu). All rights reserved.

No permission is granted to use, copy, clone for reuse, modify, alter, distribute, publish, sublicense, or deploy any portion of this repository's source code, assets, schemas, or documentation without prior written authorization from the Copyright Holder. See [LICENSE](LICENSE) for full legal terms.
