# Pagirvu REST API Documentation

**Local Base URL:** `http://localhost:8080/api/v1`  
**Live Render Base URL:** `https://pagirvu-backend.onrender.com/api/v1`  
**Swagger UI:** `/swagger-ui.html` (e.g. `http://localhost:8080/swagger-ui.html`)  
**OpenAPI JSON:** `/v3/api-docs`

---

## 1. Authentication & Security Model

- Protected endpoints require an HTTP `Authorization` header:
  ```http
  Authorization: Bearer <accessToken>
  ```
- User identity (`userId`), roles (`PROVIDER`, `NGO`, `ADMIN`, `MANAGER_OWNER`), and ownership are always derived server-side from the validated JWT security context—client-supplied roles or IDs are ignored.
- Public endpoints:
  - `POST /api/v1/auth/register/provider`
  - `POST /api/v1/auth/register/ngo`
  - `POST /api/v1/auth/login`
  - `POST /api/v1/auth/refresh`
  - `POST /api/v1/auth/logout`
  - `GET /api/v1/districts`
  - `GET /api/v1/public/summary`
  - `POST /api/v1/public/contact`

### Standard Error Response (`ApiErrorResponse`)

All `4xx`/`5xx` API errors share one consistent JSON structure:

```json
{
  "timestamp": "2026-12-15T18:05:12.412Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed for one or more request fields.",
  "path": "/api/v1/donations/food",
  "fieldErrors": {
    "servingsCount": "Servings count must be at least 1"
  }
}
```

Common HTTP status codes:
- `200 OK` / `201 Created` / `204 No Content`
- `400 Bad Request` — bean validation failures, invalid business rules (expired food, `KG`/`LITERS` on food, missing rejection reason, invalid status transition)
- `401 Unauthorized` — missing/expired/invalid JWT or bad login credentials
- `403 Forbidden` — insufficient role or accessing another user's private document, donation, or NGO payment details
- `404 Not Found` — entity ID or resource not found
- `409 Conflict` — duplicate email, duplicate active NGO request for a donation, or over-allocation attempt

---

## 2. Authentication Endpoints (`/auth`)

### `POST /api/v1/auth/register/provider` *(Public)*

Supports `REGULAR`, `BOTH`, `GOODS_ONLY`, and conditional `EVENT_BASED` provider registration.

**Example — Regular / Recurring Provider:**
```json
{
  "fullName": "Senthil Nathan",
  "email": "kitchen@tidelcaterers.in",
  "phoneNumber": "+919840012345",
  "password": "StrongPass@123",
  "providerClassification": "REGULAR",
  "offersFood": true,
  "offersGoods": true,
  "providerName": "Tidel Park Cafeteria",
  "registrationNumber": "TN-REG-2026-041",
  "contactEmail": "desk@tidelcaterers.in",
  "contactPhone": "+919840012345",
  "districtId": "11111111-1111-4111-8111-000000000003",
  "address": "Taramani, Chennai",
  "latitude": 12.9896,
  "longitude": 80.2494
}
```

**Example — Event-Based Individual Organiser (organisation registration fields omitted):**
```json
{
  "fullName": "Karthik Subramanian",
  "email": "karthik.event@example.in",
  "phoneNumber": "+919894011223",
  "password": "EventPass@123",
  "providerClassification": "EVENT_BASED",
  "eventOrganiserDetails": {
    "organizerName": "Karthik Subramanian",
    "email": "karthik.event@example.in",
    "phoneNumber": "+919894011223",
    "eventName": "Family Wedding Reception",
    "eventDate": "2026-12-20",
    "eventLocation": "RS Puram Mandapam, Coimbatore",
    "districtName": "Coimbatore"
  }
}
```

**Response (`201 Created`):**
```json
{
  "accessToken": "<jwt>",
  "refreshToken": "<refresh-jwt>",
  "tokenType": "Bearer",
  "expiresInSeconds": 900,
  "user": {
    "id": "b1f2e0d4-...",
    "fullName": "Karthik Subramanian",
    "email": "karthik.event@example.in",
    "phoneNumber": "+919894011223",
    "role": "PROVIDER",
    "accountStatus": "ACTIVE",
    "createdAt": "2026-12-15T18:00:00Z"
  },
  "registrationNotice": "Registration submitted successfully. Your identity documents are pending verification."
}
```

### `POST /api/v1/auth/register/ngo` *(Public)*

Registers an NGO/Trust (initially `verificationStatus: PENDING`) with optional `acceptsMoneyDonations` (`boolean`) and `paymentDetails` (account number encrypted at rest via AES-256-GCM when provided).

### `POST /api/v1/auth/login` *(Public)*
Body: `{ "email": "...", "password": "..." }` -> Returns `AuthResponse`.

### `POST /api/v1/auth/refresh` *(Public)*
Body: `{ "refreshToken": "..." }` -> Rotates refresh token and issues a new access token.

### `POST /api/v1/auth/logout` *(Public)*
Body: `{ "refreshToken": "..." }` -> Revokes refresh token (`204 No Content`).

### `GET /api/v1/auth/me` *(Authenticated)*
Returns the current user summary from the JWT context.

---

## 3. Districts Endpoint (`/districts`)

### `GET /api/v1/districts` *(Public)*
Returns all 38 districts of Tamil Nadu sorted alphabetically (`Ariyalur` through `Virudhunagar`).

**Response (`200 OK`):**
```json
[
  {
    "id": "11111111-1111-4111-8111-000000000001",
    "districtName": "Ariyalur",
    "districtCode": "TN-ARY"
  }
]
```

---

## 4. Provider & Verification Document Endpoints (`/providers`)

- `GET /api/v1/providers/me` *(Role: `PROVIDER`)* — Returns provider profile, district, verification status (`PENDING`, `UNDER_REVIEW`, `VERIFIED`, `REJECTED`), and event organiser details if Event-Based. Never exposes Aadhaar/PAN file paths or personal identity numbers publicly.
- `PUT /api/v1/providers/me` *(Role: `PROVIDER`)* — Updates editable profile fields and event details.
- `GET /api/v1/providers/me/donations?type=FOOD|GOODS` *(Role: `PROVIDER`)* — Paginated list of provider's donations.
- `POST /api/v1/providers/me/documents` *(Role: `PROVIDER`, `multipart/form-data`)*
  - Params: `documentType` (`AADHAAR_CARD`, `PAN_CARD`, `PROFILE_PHOTO`, `ORG_REGISTRATION`, `FSSAI_LICENSE`, `TRUST_NGO_REGISTRATION`, `OTHER`), optional `customDocumentLabel`, multipart `file` (JPG, PNG, PDF <= 5 MB).
  - Status always remains `PENDING` until reviewed by an `ADMIN`.
- `GET /api/v1/providers/me/documents` *(Role: `PROVIDER`)* — Lists document metadata & review status.
- `GET /api/v1/providers/documents/{documentId}/download` *(Owner `PROVIDER`/`NGO` or `ADMIN`)* — Streams private file download (`403` for other users).

---

## 5. NGO & Payment Details Endpoints (`/ngos`)

- `GET /api/v1/ngos` *(Authenticated)* — Lists `VERIFIED` NGOs for recipient selection.
- `GET /api/v1/ngos/me` *(Role: `NGO`)* — Returns authenticated NGO profile including `acceptsMoneyDonations`.
- `PUT /api/v1/ngos/me` *(Role: `NGO`)* — Updates authenticated NGO profile and toggles whether optional monetary contributions are enabled (`acceptsMoneyDonations`).
- `GET /api/v1/ngos/me/payment-details` *(Role: `NGO`)* — Returns owning NGO's bank, UPI ID, QR URL, and instructions.
- `PUT /api/v1/ngos/me/payment-details` *(Role: `NGO`)* — Saves/updates owning NGO's bank account (AES-256-GCM encrypted in DB), IFSC, UPI ID, and external payment instructions.
- `POST /api/v1/ngos/me/payment-qr` *(Role: `NGO`, `multipart/form-data`)* — Uploads UPI QR code (`image/png`, `image/jpeg`, `image/webp` <= 5 MB).
- `GET /api/v1/ngos/me/requests` *(Role: `NGO`)* — Lists donation requests made by the NGO.
- `GET /api/v1/ngos/{ngoId}/payment-details` *(Roles: `PROVIDER`, owning `NGO`, `ADMIN`)* — Returns the selected NGO's official donation instructions (`403` if another NGO calls this).
- `GET /api/v1/ngos/{ngoId}/payment-qr` *(Roles: `PROVIDER`, owning `NGO`, `ADMIN`)* — Downloads/displays that NGO's uploaded QR image.

---

## 6. Donations Endpoints (`/donations`)

### `POST /api/v1/donations/food` *(Role: `PROVIDER`)*

Creates a servings-based food donation. Rejects `KG`/`LITERS`, expired `bestBeforeDatetime`, `unservedHumanConsumableConfirmed = false`, and missing `otherServingDescription` when `servingMethod = OTHER`. Supports optional `allowCrossDistrict` and `maxTransportDistanceKm` (`1–1000` km) to limit which cross-district NGOs can view the listing.

**Request:**
```json
{
  "title": "Corporate Cafeteria Meal Packs",
  "description": "Unserved freshly cooked vegetarian lunch boxes.",
  "foodType": "PLANNED",
  "mealCategory": "LUNCH",
  "preparationPackagingDescription": "Packed cleanly in sealed food-grade containers",
  "servingMethod": "INDIVIDUALLY_PACKED",
  "servingsCount": 120,
  "preparationDatetime": "2026-12-15T11:30:00Z",
  "bestBeforeDatetime": "2026-12-15T18:30:00Z",
  "storageInstructions": "Maintain warm or refrigerate immediately upon receipt",
  "foodSafetyInformation": "Vegetarian, peanut-free",
  "unservedHumanConsumableConfirmed": true,
  "districtId": "11111111-1111-4111-8111-000000000003",
  "pickupAddress": "Guindy Industrial Estate, Chennai",
  "latitude": 13.0067,
  "longitude": 80.2206,
  "targetNgoId": null,
  "allowCrossDistrict": true,
  "maxTransportDistanceKm": 50
}
```

### `PUT /api/v1/donations/food/{id}` *(Role: `PROVIDER` owner)*
Updates an active Food donation; enforces `servingsCount >= alreadyAllocated`.

### `POST /api/v1/donations/goods` *(Role: `PROVIDER`)*

Creates an essential goods donation using district coordination only (no food validations, no distance coordinates).

**Request:**
```json
{
  "title": "New Cotton Blankets",
  "description": "Packed single blankets ready for distribution.",
  "category": "BLANKETS",
  "itemCondition": "NEW",
  "totalQuantity": 50,
  "quantityUnit": "BOXES",
  "availabilityDate": "2026-12-16",
  "districtId": "11111111-1111-4111-8111-000000000014",
  "pickupAddress": "KK Nagar, Madurai"
}
```

### `GET /api/v1/donations` *(Authenticated)*
Query params: `type=FOOD|GOODS`, `districtId`, `districtName`, `status`, `page`, `size`, `sort`.
- When called by an `NGO`, same-district matches appear first; cross-district `FOOD` donations only appear when `allowCrossDistrict = true` and the calculated distance is within `maxTransportDistanceKm` (if set).
- For `FOOD` donations, `distanceInfo` returns straight-line Haversine km when real coordinates exist on both sides (`distanceAvailable: true`) or `"Distance unavailable..."` when absent (`distanceAvailable: false`).
- For `GOODS` donations, `distanceInfo`, `latitude`, and `longitude` are always omitted.

### `GET /api/v1/donations/{id}` *(Authenticated)*
Returns donation details (`distanceInfo` present for `FOOD` + NGO/targetNGO, omitted for `GOODS`).

### `POST /api/v1/donations/{id}/requests` *(Role: `NGO`)*
Submits an NGO request for remaining servings/goods quantity. Rejects duplicates (`409 Conflict`), expired food (`400 Bad Request`), and quantities exceeding remaining stock.

### `GET /api/v1/donations/{id}/requests` *(Owning `PROVIDER` or `ADMIN`)*
Lists paginated requests on a donation.

---

## 7. Donation Request Endpoints (`/requests`)

- `GET /api/v1/requests` *(Roles: `NGO`, `ADMIN`)* — NGO's own requests (or all requests for `ADMIN`).
- `GET /api/v1/requests/{id}` *(Participant or `ADMIN`)* — Request details.
- `POST /api/v1/requests/{id}/accept` *(Owning `PROVIDER`)* — Atomically decrements remaining servings/quantity under pessimistic lock and creates `SCHEDULED` delivery tracking (`409` if over-allocated).
- `POST /api/v1/requests/{id}/reject` *(Owning `PROVIDER`)* — Marks request `REJECTED` and restores donation status to `AVAILABLE` if no other active requests remain.
- `POST /api/v1/requests/{id}/cancel` *(Owning `NGO`)* — Cancels request (and restores unpicked allocated quantity if previously `ACCEPTED`).
- `POST /api/v1/requests/{id}/propose-revision` *(Owning `PROVIDER`)* — Proposes a revised quantity on a pending NGO request (`REVISION_PROPOSED`).
- `POST /api/v1/requests/{id}/ngo-accept` & `POST /api/v1/requests/{id}/ngo-reject` *(Owning `NGO`)* — NGO accepts or declines a provider proposal or requirement response.

---

## 8. Delivery Tracking Endpoints (`/deliveries`)

- `POST /api/v1/deliveries` *(Participant or `ADMIN`)* — Schedules/updates pickup contact & timestamp (`PICKUP_SCHEDULED`).
- `GET /api/v1/deliveries` *(Authenticated)* — Lists deliveries involving the authenticated Provider or NGO (or all for `ADMIN`).
- `GET /api/v1/deliveries/{id}` *(Participant or `ADMIN`)* — Single delivery details.
- `PUT /api/v1/deliveries/{id}/status` & `PATCH /api/v1/deliveries/{id}/status` *(Participant or `ADMIN`)*
  - Transitions: `SCHEDULED -> PICKED_UP -> IN_TRANSIT -> DELIVERED -> COMPLETED` (or `CANCELLED` before pickup).
- `POST /api/v1/deliveries/handover` *(Role: `PROVIDER`)* — Dispatches a handover batch for an accepted donation request.
- `POST /api/v1/deliveries/{id}/confirm-receipt` *(Role: `NGO`)* — Confirms received usable quantity and condition for a handover batch.

---

## 9. Admin Management Endpoints (`/admin`, *Role: `ADMIN` only*)

- `GET /api/v1/admin/users?role=...&status=...` — Paginated users.
- `PUT /api/v1/admin/users/{id}/status` — Update `ACTIVE`, `SUSPENDED`, or `INACTIVE` (revoking refresh tokens).
- `GET /api/v1/admin/providers?status=...` — Paginated provider profiles.
- `GET /api/v1/admin/ngos?status=...` — Paginated NGO profiles.
- `POST /api/v1/admin/ngos/{id}/review` — Review NGO (`VERIFIED`, `UNDER_REVIEW`, `REJECTED`).
- `GET /api/v1/admin/verifications?status=...` — Lists provider verifications with event details and uploaded documents.
- `POST /api/v1/admin/verifications/{id}/under-review` — Sets provider and pending docs `UNDER_REVIEW`.
- `POST /api/v1/admin/verifications/{id}/approve` — Marks provider and pending/under-review docs `VERIFIED` and records reviewer + timestamp + audit log.
- `POST /api/v1/admin/verifications/{id}/reject` — Requires non-blank `reason`; marks provider and docs `REJECTED`.
- `GET /api/v1/admin/verifications/documents/{documentId}/download` — Streams private verification document for admin inspection.
- `GET /api/v1/admin/donations`, `GET /api/v1/admin/requests`, `GET /api/v1/admin/deliveries`, `GET /api/v1/admin/audit-logs` — Platform monitoring and audit trail.

---

## 10. Manager / Owner Endpoints (`/manager`, *Role: `MANAGER_OWNER` only*)

Manager / Owner accounts have platform oversight (`GET /api/v1/workspace/sync` without private document download links) and exclusive control over Admin account lifecycle management. Private verification document files and review queues (`/api/v1/admin/verifications/**` and document download endpoints) remain strictly blocked (`403 Forbidden`) for `MANAGER_OWNER`.

- `GET /api/v1/manager/admins` — Lists all `ADMIN` user accounts.
- `POST /api/v1/manager/admins` — Provisions a new `ADMIN` account (`fullName`, `email`, `phoneNumber`, `password`) with BCrypt password hashing and audit log entry (`ADMIN_CREATED`).
- `PUT /api/v1/manager/admins/{id}` — Updates an existing `ADMIN` user's `fullName` and `phoneNumber`.
- `PUT /api/v1/manager/admins/{id}/status` — Updates an existing `ADMIN` account status (`ACTIVE`, `SUSPENDED`, or `INACTIVE`) and revokes active refresh tokens when deactivated.

---

## 11. Extended & Workspace Endpoints

- `GET /api/v1/public/summary` *(Public)* — Returns non-sensitive aggregate platform summary counts for the landing page (also used as Render health check).
- `POST /api/v1/public/contact` *(Public)* — Persists a contact/support enquiry in PostgreSQL.
- `GET /api/v1/workspace/sync` *(Authenticated)* — Synchronizes role-scoped organisations, donations, requirements, requests, handovers, distributions, money logs, and audit logs.
- `POST /api/v1/requirements`, `GET /api/v1/requirements`, `POST /api/v1/requirements/{id}/close`, `POST /api/v1/requirements/{id}/respond` — NGO Food/Goods requirements and Provider fulfillment responses.
- `POST /api/v1/distributions`, `GET /api/v1/distributions` — NGO beneficiary distribution logging within confirmed received quantities.
- `POST /api/v1/money-donations`, `GET /api/v1/money-donations`, `POST /api/v1/money-donations/{id}/confirm`, `POST /api/v1/money-donations/{id}/dispute` — Direct external transfer tracking and independent NGO confirmation or dispute.
