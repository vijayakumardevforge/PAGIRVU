# Pagirvu Backend (`pagirvu-backend`)

Backend REST API and PostgreSQL relational persistence layer for **Pagirvu – Food and Essential Resource Donation Management Platform**.

## 1. Technology Stack

- **Language & Build:** Java 21 (LTS), Maven Wrapper (`mvnw` / `mvnw.cmd`)
- **Framework:** Spring Boot `4.2.0` (`spring-boot-starter-webmvc`, `data-jpa`, `security`, `validation`, `flyway`)
- **Database:** PostgreSQL `17.x / 18.x` (`pagirvu_db` locally, `postgres` on Supabase), Flyway SQL migrations (`V1` through `V5`), Hibernate schema validation (`ddl-auto: validate`)
- **Authentication & Cryptography:** Stateless JWT (`jjwt 0.13.0` access + revocable hashed refresh tokens), BCrypt password hashing, AES-256-GCM bank account encryption at rest
- **API Docs:** OpenAPI 3 / Swagger UI (`springdoc-openapi-starter-webmvc-ui 3.3.0`)
- **Testing:** JUnit 5, Mockito, Spring Boot Test (`MockMvc`, H2 PostgreSQL compatibility mode in `test` profile)

---

## 2. Prerequisites

1. **JDK 21** (`java -version` shows `21.x`)
2. **PostgreSQL 18** running locally on port `5432` (with `psql` CLI)
3. **Maven Wrapper** included in `backend/` (`mvnw.cmd` on Windows, `./mvnw` on Linux/macOS) — no global `mvn` installation required

---

## 3. PostgreSQL Installation & Database Creation (Windows)

1. Install PostgreSQL 18 for Windows (from PostgreSQL official installer) and keep the Windows service (`postgresql-x64-18`) running on port `5432`.
2. Open `psql` or pgAdmin and create the application database:

```sql
CREATE DATABASE pagirvu_db;
```

*(Optional dedicated least-privilege database user)*:

```sql
CREATE USER pagirvu_user WITH PASSWORD 'replace_with_strong_password';
GRANT ALL PRIVILEGES ON DATABASE pagirvu_db TO pagirvu_user;
\c pagirvu_db
GRANT ALL ON SCHEMA public TO pagirvu_user;
```

---

## 4. Environment Variables Configuration

Copy `backend/.env.example` to `backend/.env` (never commit `.env` to Git) and replace all placeholder values:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=pagirvu_db
DB_USERNAME=postgres
DB_PASSWORD=your_database_password

SERVER_PORT=8080

JWT_SECRET=replace-with-random-secret-minimum-32-characters-long
JWT_ACCESS_EXPIRATION_MS=900000
JWT_REFRESH_EXPIRATION_MS=604800000

APP_ENCRYPTION_KEY=replace-with-random-aes-key-32-chars-minimum

FILE_STORAGE_PATH=./private-uploads
CORS_ALLOWED_ORIGINS=http://localhost:5173

# Initial admin provisioning (leave blank after first bootstrap or use a strong secret)
ADMIN_EMAIL=admin@your-domain.org
ADMIN_PASSWORD=ReplaceWithStrongAdminPassword!
ADMIN_FULL_NAME=Pagirvu Platform Admin
ADMIN_PHONE=+919840000001

# Initial Manager / Owner provisioning
MANAGER_EMAIL=manager@your-domain.org
MANAGER_PASSWORD=ReplaceWithStrongManagerPassword!
MANAGER_FULL_NAME=Pagirvu Manager / Owner
MANAGER_PHONE=+919840000002
```

---

## 5. Database Migrations (Flyway)

Flyway runs automatically at application startup (`spring.flyway.enabled: true`) while Hibernate validates entity mappings (`spring.jpa.hibernate.ddl-auto: validate`):

- `src/main/resources/db/migration/V1__init_schema.sql`: Creates the core 14 normalized tables (`users`, `refresh_tokens`, `districts`, `provider_profiles`, `event_provider_details`, `ngo_profiles`, `ngo_payment_details`, `verification_documents`, `donations`, `food_donation_details`, `goods_donation_details`, `donation_requests`, `deliveries`, `audit_logs`) with UUID keys, constraints, and indexes.
- `src/main/resources/db/migration/V2__seed_districts.sql`: Idempotently seeds all **38 Tamil Nadu districts** (`Ariyalur` through `Virudhunagar`) so restarts never insert duplicates.
- `src/main/resources/db/migration/V3__full_project_extensions.sql`: Adds `MANAGER_OWNER` support, NGO requirements, request revisions, handover/receipt confirmations, beneficiary distributions, direct money logs, and public contact messages.
- `src/main/resources/db/migration/V4__optional_ngo_money_donations.sql`: Adds `accepts_money_donations` to `ngo_profiles` so Trust/NGO monetary donation details are optional.
- `src/main/resources/db/migration/V5__food_transport_radius.sql`: Adds `allow_cross_district` and `max_transport_distance_km` to `food_donation_details` so Providers control cross-district delivery reach.

---

## 6. Running the Application

### Option A: Using Maven Wrapper (Windows PowerShell)

```powershell
cd D:\Pagirvu\backend
$env:DB_PASSWORD="your_database_password"
$env:JWT_SECRET="replace-with-strong-32-plus-char-jwt-secret"
$env:APP_ENCRYPTION_KEY="replace-with-strong-32-plus-char-aes-key"
$env:ADMIN_EMAIL="admin@pagirvu.local"
$env:ADMIN_PASSWORD="StrongAdminPassword@2026"
.\mvnw.cmd spring-boot:run
```

Or run the packaged JAR after `mvnw.cmd clean package`:

```powershell
java -jar target\pagirvu-backend-0.0.1-SNAPSHOT.jar
```

### Option B: Using IntelliJ IDEA

1. Open `D:\Pagirvu\backend` as a Maven project in IntelliJ IDEA.
2. Verify Project SDK is **Java 21**.
3. Open **Run/Debug Configurations** for `com.pagirvu.PagirvuBackendApplication`.
4. Add environment variables (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `APP_ENCRYPTION_KEY`, `FILE_STORAGE_PATH`, `CORS_ALLOWED_ORIGINS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).
5. Click **Run**.

---

## 7. API Base URL & Swagger Documentation

- **API Base URL:** `http://localhost:8080/api/v1`
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI Spec JSON:** `http://localhost:8080/v3/api-docs`

---

## 8. Running Automated Tests

Automated unit tests (JUnit 5 + Mockito) and Spring Boot integration tests (`MockMvc`, Spring Security, Flyway migrations, Hibernate `ddl-auto: validate`) run against the `test` profile (`H2` in `MODE=PostgreSQL`):

```powershell
cd D:\Pagirvu\backend
.\mvnw.cmd clean test
```

To build the executable JAR after running all tests:

```powershell
.\mvnw.cmd clean package
```

---

## 9. File Storage Configuration

- Private verification documents (`AADHAAR_CARD`, `PAN_CARD`, `PROFILE_PHOTO`, `ORG_REGISTRATION`, etc.) and NGO UPI QR images are stored outside any public/static web root at `FILE_STORAGE_PATH` (default `./private-uploads`).
- Uploads validate a strict 5 MB file limit, allowed MIME types (`application/pdf`, `image/jpeg`, `image/png`, and `image/webp` for QR images), and file header magic bytes.
- Identity documents are never publicly exposed; downloads require a valid JWT for the owning Provider/NGO or an `ADMIN`.

---

## 10. Admin & Manager Account Provisioning

- Public staff self-registration does not exist (`/auth/register/*` strictly assigns `PROVIDER` or `NGO` server-side).
- At startup, `AdminBootstrapInitializer` creates an initial `ADMIN` account (when `ADMIN_EMAIL` and `ADMIN_PASSWORD` >= 8 chars are provided) and an initial `MANAGER_OWNER` account (when `MANAGER_EMAIL` and `MANAGER_PASSWORD` >= 8 chars are provided), skipping any email that already exists.
- Once signed in, the `MANAGER_OWNER` account can provision, edit, activate, and deactivate `ADMIN` accounts via `/api/v1/manager/admins`. Private verification documents remain restricted exclusively to the owning organisation and `ADMIN` reviewers.

---

## 11. Frontend Connection Instructions

1. Configure `CORS_ALLOWED_ORIGINS` (for local Vite development, `http://localhost:5173`).
2. Start the backend on `http://localhost:8080` and the existing React frontend (`cd D:\Pagirvu\frontend && npm run dev`).
3. Include `Authorization: Bearer <accessToken>` on authenticated requests, `Content-Type: application/json` for JSON endpoints, and `multipart/form-data` for `/api/v1/providers/me/documents` and `/api/v1/ngos/me/payment-qr`.
4. See [API_DOCUMENTATION.md](../API_DOCUMENTATION.md) for complete endpoint specifications and sample payloads.

---

## 12. Cloud Deployment (Render + Supabase)

- **Docker Container:** `backend/Dockerfile` builds the Spring Boot JAR with Maven (`eclipse-temurin:21-jdk-jammy`) and runs on `eclipse-temurin:21-jre-jammy`, binding `${PORT}` (`-Dserver.port=${PORT:-${SERVER_PORT:-8080}}`).
- **Blueprint:** Root `render.yaml` deploys both `pagirvu-backend` (Docker Web Service) and `pagirvu` (React Static Site).
- **Supabase PostgreSQL:** Use Supabase's **Session pooler** (`port 5432`, `DB_NAME=postgres`, `DB_SSLMODE=require`) because direct Supabase hosts are IPv6-only by default.
- **Flyway on Supabase `public` Schema:** Set `SPRING_FLYWAY_BASELINE_ON_MIGRATE=true` and `SPRING_FLYWAY_BASELINE_VERSION=0` so Flyway initializes cleanly alongside Supabase's default `public` schema metadata while still executing `V1` through `V5`.
