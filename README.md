# Pagirvu – Food and Essential Resource Donation Management Platform

Pagirvu is an organisation-to-NGO donation coordination platform built with React, TypeScript, Vite, and Tailwind CSS. It connects verified donor organisations (corporate cafeterias, caterers, and event providers) directly with verified NGOs and charitable trusts across structured workflows for food, essential goods, handover tracking, and external contribution records.

## Key Capabilities

- **Organisation Onboarding & Verification:** Providers and NGOs register as organisations, submit supporting verification documents, and go through an Admin verification queue (approve, reject with reason, resubmit, or suspend) before participating in donations.
- **Food Donations (Surplus & Planned):** Providers publish surplus or planned meals with preparation and consume-by deadlines. Expired food listings are blocked from new requests and acceptance, and allocations enforce remaining quantity caps.
- **Essential Goods Donations:** Supports donations of clothes, blankets, books, stationery, toys, and household essentials with unit compatibility checks, quantity revisions, delivery handover batches, and NGO condition confirmation.
- **Direct External Money Transparency:** Pagirvu does not act as a payment gateway, wallet, or escrow service. NGOs share official contact/external donation instructions, donors log reported contributions, and NGOs independently confirm, update, or dispute the received amounts.
- **Beneficiary Distribution & Monitoring:** NGOs link distribution records directly to confirmed receipt batches, while Admin and Manager roles monitor platform activity, analytics charts, and audit logs.

## User Roles

| Role | Responsibilities |
| :--- | :--- |
| **Manager / Owner** | Manages Admin accounts, oversees organisation verification/suspension health, platform donation totals, analytics, and audit logs (restricted from viewing private org verification files). |
| **Admin** | Reviews submitted verification documents, approves or rejects organisations, manages suspensions/reactivations, monitors Food/Goods/Money records, and views reports. |
| **Donor / Provider** | Publishes Food and Goods listings, responds to NGO requirements, accepts/revises/rejects incoming requests, marks handover batches, and logs external money transfers. |
| **NGO / Trust** | Browses non-expired Food and Goods offers, publishes requirements, requests donations, confirms handed-over receipts and discrepancies, verifies money reports, and records beneficiary distributions. |

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Routing & Charts:** React Router DOM v7, Recharts
- **Prototype Persistence:** Browser `localStorage` (`pagirvu_prototype_state_v1`) with built-in demo quick-login accounts across all four roles

## Running Locally

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser. To create a production build:

```bash
cd frontend
npm run build
```

## Project Structure

```text
PAGIRVU/
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── src/
│       ├── assets/          # Static imagery and graphics
│       ├── components/      # Shared UI primitives, charts, and modals
│       ├── context/         # Demo state & toast providers (localStorage persistence)
│       ├── data/mock/       # Seed demo organisations, users, donations, and logs
│       ├── layouts/         # Public layout and authenticated sidebar workspace layout
│       ├── pages/           # Role-scoped pages (Manager, Admin, Provider, NGO, Auth, Public)
│       ├── routes/          # Role-protected routing (AppRouter & AccessDeniedPage)
│       ├── services/mock/   # Simulated domain rules and validation logic
│       ├── types/           # TypeScript domain models
│       └── utils/           # Formatting, date, allocation, and expiry helpers
└── .gitignore
```

## Demo Access

Use **Demo Login** (`/login`) or the header **Demo Switcher** inside the app to switch instantly between Manager / Owner, Admin, Approved/Pending/Rejected Providers, and Approved/Pending NGOs without external credentials.
