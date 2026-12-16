# Pagirvu – Food and Essential Resource Donation Management Platform

Pagirvu (*"sharing"* in Tamil) is a full-stack organisation-to-NGO donation coordination platform built with **React, TypeScript, Vite, and Tailwind CSS** on the frontend, backed by a **Java 21 + Spring Boot 4.2.0 REST API** and **PostgreSQL / Supabase** persistence (`Flyway` migrations `V1`–`V5`).

- **Live Frontend (Render Static Site):** `https://pagirvu.onrender.com`
- **Live Backend API (Render Docker):** `https://pagirvu-backend.onrender.com/api/v1`

## Key Capabilities

- **Verification & District-Based Onboarding:** All 38 districts of Tamil Nadu are available as a searchable dropdown during registration. Regular corporate/kitchen providers, goods-only providers, and NGOs/Trusts upload verification proofs for manual Admin review (`PENDING`, `UNDER_REVIEW`, `VERIFIED`, `REJECTED`).
- **Event-Based Individual Organiser Workflow:** Individual event organisers (weddings, family functions, corporate events) register without organisation registration fields and upload private Aadhaar, optional PAN, and profile photograph documents accessible only to the owner and `ADMIN` reviewers.
- **Food Donations (Servings, Serving Method & Transport Radius):** Captures meal category, packaging description, serving arrangement (`Trust/NGO serves`, `Individually packed`, `Ready-to-serve`, `Other`), servings/meal portions (no KG/Litres for food), preparation/best-before timestamps, Haversine straight-line distance display, and optional cross-district maximum transport distance (`allowCrossDistrict`, `maxTransportDistanceKm`).
- **Essential Goods & Direct Handovers:** Supports clothes, blankets, books, stationery, toys, and household essentials coordinated strictly by Tamil Nadu district (no distance calculations), with revision negotiation, dispatch batches, and NGO condition confirmation.
- **Optional Trust Payment & Direct Money Tracking:** Verified NGOs optionally enable money donations (`acceptsMoneyDonations`) and manage their own bank account (AES-256-GCM encrypted at rest), UPI ID, QR code image, and external payment instructions. Pagirvu never processes payments; donors transfer funds externally and NGOs independently confirm or dispute logged entries.
- **Beneficiary Distribution & Oversight:** NGOs record distributions within confirmed received totals; Admin and Manager/Owner dashboards provide analytics, role management, and audit logs.

## User Roles

| Role | Responsibilities |
| :--- | :--- |
| **Manager / Owner (`MANAGER_OWNER`)** | Creates and manages Admin accounts, oversees organisation verification health, platform donation totals, analytics charts, and audit logs (blocked from viewing private verification files). |
| **Admin (`ADMIN`)** | Reviews private verification documents, approves or rejects organisations with reasons, manages account status, monitors Food/Goods/Money records, and views audit logs. |
| **Donor / Provider (`PROVIDER`)** | Registers as Regular, Event-Based, or Goods-Only; publishes Food/Goods offers, responds to NGO requirements, accepts/revises/rejects requests, dispatches handovers, and logs external transfers. |
| **Trust / NGO (`NGO`)** | Browses district-matched Food & Goods offers, publishes requirements, requests donations, confirms batch receipts, optionally shares Bank/UPI instructions, confirms/disputes money reports, and logs distributions. |

## Tech Stack

- **Frontend:** React 18, TypeScript 5.7, Vite 7, Tailwind CSS 3.4, React Router DOM 7, Recharts, Lucide React
- **Backend:** Java 21, Spring Boot 4.2.0 (`Web`, `Data JPA`, `Security`, `Validation`, `Flyway`), stateless JWT + BCrypt, AES-256-GCM bank encryption, OpenAPI / Swagger UI
- **Database:** PostgreSQL 17/18 (`pagirvu_db` locally, `Supabase` Session Pooler in production), Flyway migrations (`V1`–`V5`) with 38 seeded Tamil Nadu districts
- **Deployment:** Render Blueprint (`render.yaml` + `backend/Dockerfile`) & Supabase PostgreSQL

## Running Locally

### 1. Backend (`backend/`)
1. Ensure **JDK 21** and **PostgreSQL 18** (`CREATE DATABASE pagirvu_db;`) are running locally.
2. Copy `backend/.env.example` to `backend/.env` and set database, JWT, encryption, and initial Admin/Manager credentials.
3. Run tests and start the server:
   ```powershell
   cd backend
   .\mvnw.cmd clean test
   .\mvnw.cmd spring-boot:run
   ```
   API runs at `http://localhost:8080/api/v1` (Swagger UI at `http://localhost:8080/swagger-ui.html`).

### 2. Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173/` (Vite proxies `/api` to `http://localhost:8080`). For production bundle: `npm run build`.

## Project Structure

```text
PAGIRVU/
├── backend/                 # Java 21 Spring Boot REST API, Flyway SQL (V1-V5), Dockerfile, tests
├── frontend/                # React + TypeScript + Vite web application
├── API_DOCUMENTATION.md     # Complete REST API reference & sample payloads
├── render.yaml              # Render Blueprint (pagirvu-backend Docker + pagirvu Static Site)
└── .gitignore
```

See [backend/README.md](backend/README.md) for PostgreSQL, Render, and Supabase configuration, and [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for endpoint contracts.
