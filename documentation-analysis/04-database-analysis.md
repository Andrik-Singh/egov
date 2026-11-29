# 04 — Database Analysis: NPPRC-DRES

## 1. Database Technology and Connection Strategy

### Database Platform
- **PostgreSQL** via **Neon Serverless** (`@neondatabase/serverless: ^1.2.1`).
- Connection pool created in `src/lib/db/index.ts`:
  ```ts
  import { Pool, neonConfig } from "@neondatabase/serverless";
  import { drizzle } from "drizzle-orm/neon-serverless";
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  export const db = drizzle({ client: pool });
  ```
- **Drizzle ORM** (`drizzle-orm: ^1.0.0-rc.5`) as the query builder — type-safe SQL over PostgreSQL.
- **Drizzle Kit** (`^1.0.0-rc.5`) for migration generation: `npx drizzle-kit generate` and `npx drizzle-kit migrate`.

### Connection String
- `DATABASE_URL` environment variable (required). Format: `postgresql://user:pass@host/db` or Neon-specific connection string.

---

## 2. All Database Tables

### Authentication Tables (`src/lib/db/schema/auth-schema.ts`)
| Table | Fields | Data Types & Constraints | Relationships |
|---|---|---|---|
| `user` | id (text, PK), name (text, notNull), email (text, notNull, unique), emailVerified (boolean, default false), image (text), createdAt (timestamp, defaultNow), updatedAt (timestamp, defaultNow.$onUpdate), phoneNumber (text, unique), phoneNumberVerified (boolean), role (text), banned (boolean, default false), banReason (text), banExpires (timestamp) | Core auth user table managed by Better Auth. | One-to-many: `sessions` (userId), `accounts` (userId). |
| `session` | id (text, PK), expiresAt (timestamp, notNull), token (text, notNull, unique), createdAt (timestamp, defaultNow), updatedAt (timestamp, defaultNow.$onUpdate), ipAddress (text), userAgent (text), userId (text, FK → user.id, onDelete: cascade) | Session record for Better Auth. | Many-to-one: user (userId). Index: `session_userId_idx`. |
| `account` | id (text, PK), accountId (text, notNull), providerId (text, notNull), userId (text, FK → user.id, onDelete: cascade), accessToken (text), refreshToken (text), idToken (text), accessTokenExpiresAt, refreshTokenExpiresAt, scope (text), password (text), createdAt, updatedAt | Social account linking or password storage. | Many-to-one: user (userId). Index: `account_userId_idx`. |
| `verification` | id (text, PK), identifier (text, notNull), value (text, notNull), expiresAt (timestamp, notNull), createdAt (timestamp, defaultNow.$onUpdate), updatedAt (timestamp, defaultNow.$onUpdate) | Email/phone verification tokens. | Index: `verification_identifier_idx`. |

### Application Tables (`src/lib/db/schema/business-schema.ts`)

#### Reference & Organization
| Table | Fields | Constraints |
|---|---|---|
| `districts` | id (integer, PK, generatedAlwaysAsIdentity), nameEn (varchar 80, notNull, unique), nameNe (varchar 80), province (varchar 60, notNull) | Unique on nameEn. |
| `municipalities` | id (integer, PK, generatedAlwaysAsIdentity), districtId (integer, FK → districts.id, notNull), nameEn (varchar 100, notNull), nameNe (varchar 100), type (enum: metropolitan/sub_metropolitan/rural_municipality/municipality, notNull) | FK to districts.id. |
| `agri_offices` | id (integer, PK, generatedAlwaysAsIdentity), name (varchar 150, notNull), level (enum: npprc/district/municipal/sub_office/other, notNull), districtId (integer, FK → districts.id, notNull), municipalityId (integer, FK → municipalities.id), phone (varchar 20), whatsappNo (varchar 20), email (varchar 150), address (varchar 255), isActive (boolean, notNull, default true) | FK to districts & municipalities. Soft-delete via isActive. |
| `crops` | id (integer, PK, generatedAlwaysAsIdentity), nameEn (varchar 80, notNull, unique), nameNe (varchar 80), scientificName (varchar 80), category (varchar), season (varchar), content (jsonb, notNull, default true), isActive (boolean, notNull, default true) | Unique on nameEn. Soft-delete via isActive. |
| `diseases` | id (integer, PK, generatedAlwaysAsIdentity), nameEn (varchar 150, notNull, unique), nameNe (varchar 150), pathogenName (varchar 150), pathogenType (enum: fungus/bacterium/virus/nematode/other/unknown, notNull, default "unknown"), symptoms (text), treatment (text), content (jsonb, notNull, default true), isActive (boolean, notNull, default true) | Unique on nameEn. Soft-delete via isActive. |
| `crop_diseases` | cropId (integer, FK → crops.id, onDelete: cascade), diseaseId (integer, FK → diseases.id, onDelete: cascade), description (text) | PK: (cropId, diseaseId). Many-to-many crop-disease mapping. |
| `crop_photos` | cropId (integer, FK → crops.id, onDelete: cascade), url (text, notNull), fileSize (integer), fileId (text) | PK: (cropId, url). |
| `disease_photos` | diseaseId (integer, FK → diseases.id, onDelete: cascade), url (text, notNull), fileSize (integer), fileId (text) | PK: (diseaseId, url). |

#### People
| Table | Fields | Constraints |
|---|---|---|
| `staff_profiles` | userId (text, PK, FK → user.id, onDelete: cascade), officeId (integer, FK → agriOffices.id), districtId (integer, FK → districts.id, ...) | One-to-one with user. District+office scope for staff. |
| `user_roles` | userId (text, PK, FK → user.id, onDelete: cascade), roles (app_role enum: farmer/office/lab/scientist/admin, notNull) | One-to-one with user (primary key). |

#### Farmers
| Table | Fields | Constraints |
|---|---|---|
| `farmers` | id (integer, PK, generatedAlwaysAsIdentity), userId (text, unique, FK → user.id, onDelete: set null), fullName (varchar 120, notNull), phone (varchar 20, notNull), districtId (integer, FK → districts.id, notNull), municipalityId (integer, FK → municipalities.id), wardNo (smallint, 1-100), language (enum: ne/en, notNull, default "ne"), smsOptIn (boolean, notNull, default true), registeredBy (text, FK → user.id), status (farmerStatusEnum: active/inactive, notNull, default "active"), createdAt, updatedAt | **UX index**: `ix_farmers_phone` on phone. Index on (districtId, municipalityId). |

#### Crops & Diseases (linking)
| Table | Fields | Constraints |
|---|---|---|
| `cropDiseases` | cropId (integer, FK → crops.id), diseaseId (integer, FK → diseases.id), description (text) | PK: (cropId, diseaseId). |
| `cropDiseasePhotos` | cropId (integer, FK → crops.id, onDelete: cascade), diseaseId (integer, FK → diseases.id, onDelete: cascade), url (text, notNull), fileSize (integer), fileId (text) | PK: (cropId, diseaseId, url). |

#### Reports
| Table | Fields | Constraints |
|---|---|---|
| `disease_reports` | id (integer, PK, generatedAlwaysAsIdentity), reportCode (varchar 20, notNull, unique), createdBy (text, FK → user.id, onDelete: restrict), cropId (integer, FK → crops.id, onDelete: restrict), suspectedDiseaseId (integer, FK → diseases.id, onDelete: set null), symptomsText (text, notNull), severity (enum: low/moderate/high/unknown, notNull, default "unknown"), observedOn (date, notNull), districtId (integer, FK → districts.id, notNull), municipalityId (integer, FK → municipalities.id, notNull), wardNo (smallint, check 1-100 or null), latitude (numeric 9,6), longitude (numeric 9,6), channel (enum: web/sms/office_assisted, notNull, default "web"), status (reportStatusEnum: submitted/under_review/sample_requested/resolved/closed, notNull, default "submitted"), assignedTo (text, FK → user.id, onDelete: set null), resolutionNote (text), createdAt, updatedAt | **Indexes**: disease_reports_status_idx, disease_reports_district_idx, disease_reports_crop_idx, disease_reports_observed_on_idx, disease_reports_created_by_idx, disease_reports_assigned_to_idx. **Check**: ward_no_range (1-100 if not null). **Check**: lat_lng_together (latitude IS NULL XOR longitude IS NULL). |
| `reportPhotos` | fileId (text, PK), reportId (integer, FK → diseaseReports.id, onDelete: cascade), url (text, notNull), caption (text), uploadedAt (timestamp, withTZ, notNull, defaultNow) | Many photos per report. |

#### Samples and Results
| Table | Fields | Constraints |
|---|---|---|
| `samples` | id (integer, PK, generatedAlwaysAsIdentity), sampleCode (varchar 20, notNull, unique), reportId (integer, FK → diseaseReports.id), farmerId (integer, FK → farmers.id), cropId (integer, FK → crops.id, notNull), submittedBy (text, FK → user.id, notNull), originDistrictId (integer, FK → districts.id, notNull), originMuniId (integer, FK → municipalities.id), latitude (numeric 9,6), longitude (numeric 9,6), collectedOn (timestamp, withTZ, notNull), dispatchedOn (timestamp, withTZ), receivedAt (timestamp, withTZ), receivedBy (text, FK → user.id), testType (enum: conventional/molecular/both, notNull, default "conventional"), status (sampleStatusEnum: registered/in_transit/received/testing/result_ready/rejected/released, notNull, default "registered"), rejectionReason (varchar 255), ...timestamps | **Index**: ix_samples_status on (status, collectedOn). |
| `sample_status_history` | id (integer, PK, generatedAlwaysAsIdentity), sampleId (integer, FK → samples.id, notNull), oldStatus (sampleStatusEnum), newStatus (sampleStatusEnum, notNull), changedBy (text, FK → user.id, notNull), note (varchar 255), changedAt (timestamp, withTZ, notNull, defaultNow) | **Index**: ix_hist_sample on (sampleId, changedAt). Full audit trail. |
| `lab_results` | id (integer, PK, generatedAlwaysAsIdentity), sampleId (integer, FK → samples.id, notNull, unique), diseaseId (integer, FK → diseases.id), findingText (text, notNull), method (enum: conventional/molecular/both, notNull), recommendation (text), reportFile (varchar 255), enteredBy (text, FK → user.id, notNull), verifiedBy (text, FK → user.id, notNull), verifiedAt (timestamp, withTZ), releasedBy (text, FK → user.id, notNull), releasedAt (timestamp, withTZ, ...) | **Check**: chk_results_release: releasedAt IS NULL OR verifiedAt IS NOT NULL. One result per sample. |

#### Queries (farmer-scientist communication)
| Table | Fields | Constraints |
|---|---|---|
| `queries` | query_id (integer, PK, generatedAlwaysAsIdentity), farmerId (integer, FK → farmers.id, notNull), createdBy (text, FK → user.id, notNull), reportId (integer, FK → diseaseReports.id), cropId (integer, FK → crops.id), subject (varchar 200, notNull), status (queryStatusEnum: open/answered/closed, notNull, default "open"), ...timestamps | FK to farmer, report, crop. |
| `query_messages` | message_id (integer, PK, generatedAlwaysAsIdentity), queryId (integer, FK → queries.id, notNull), senderId (text, FK → user.id, notNull), body (text, notNull), createdAt (timestamp, withTZ, notNull, defaultNow) | Belongs to a query. |

---

## 3. Relationships Between Tables

### One-to-One
- **`user` ↔ `staff_profiles`**: One staff profile per user (primary key `userId` on `staff_profiles`).
- **`user` ↔ `user_roles`**: One role assignment per user (primary key `userId` on `user_roles`).
- **`samples` ↔ `lab_results`**: One lab result per sample (unique constraint on `sampleId`).

### One-to-Many
- **`user` ↔ `sessions`**: One user can have many sessions.
- **`user` ↔ `accounts`**: One user can have many account records (OAuth providers).
- **`districts` ↔ `municipalities`**: One district has many municipalities.
- **`districts` ↔ `agri_offices`**: One district has many agricultural offices.
- **`municipalities` ↔ `agri_offices`**: One municipality has many offices.
- **`crops` ↔ `crop_photos`**: One crop has many photos.
- **`diseases` ↔ `disease_photos`**: One disease has many photos.
- **`crops` ↔ `crop_diseases`**: One crop has many disease mappings.
- **`diseases` ↔ `crop_diseases`**: One disease linked to many crops.
- **`user` ↔ `farmers`**: One user linked to at most one farmer profile (unique `userId`; onDelete: set null).
- **`user` ↔ `queries`**: One user creates many queries.
- **`user` ↔ `query_messages`**: One user sends many messages.
- **`diseaseReports` ↔ `reportPhotos`**: One report has many photos (onDelete: cascade).
- **`diseaseReports` ↔ `samples`**: One report can have many samples (FK reportId on samples, can be null).
- **`farmers` ↔ `samples`**: One farmer can have many samples (FK farmerId on samples).
- **`crops` ↔ `samples`**: One crop appears in many samples.
- **`user` ↔ `sample_status_history`**: Many status changes per user (changedBy).
- **`samples` ↔ `sample_status_history`**: Many history rows per sample.

### Many-to-Many (junction tables)
- **`crops` ↔ `diseases`**: Through `crop_diseases` table (composite PK cropId, diseaseId).
- **`user` ↔ `roles`**: Through `user_roles` (composite PK userId, role — but role is limited per user, effectively one role per user based on schema; however the appRole enum allows multiple conceptually).

### Key Foreign Key Relationships Summary
| Parent Table | Child Table | FK Column | On Delete |
|---|---|---|---|
| `user` | `session` | userId | cascade |
| `user` | `account` | userId | cascade |
| `user` | `staff_profiles` | userId | cascade |
| `user` | `user_roles` | userId | cascade |
| `user` | `farmers` | userId | set null |
| `user` | `queries` | createdBy | notNull (implicit) |
| `user` | `query_messages` | senderId | notNull (implicit) |
| `user` | `lab_results` | verifiedBy, releasedBy, enteredBy | notNull (implicit) |
| `user` | `sample_status_history` | changedBy | notNull (implicit) |
| `districts` | `municipalities` | districtId | notNull |
| `districts` | `agri_offices` | districtId | notNull |
| `municipalities` | `agri_offices` | municipalityId | notNull (optional) |
| `districts` | `farmers` | districtId | notNull |
| `municipalities` | `farmers` | municipalityId | optional |
| `crops` | `diseaseReports` | cropId | restrict |
| `crops` | `samples` | cropId | notNull |
| `crops` | `crop_diseases` | cropId | cascade |
| `diseases` | `diseaseReports` | suspectedDiseaseId | set null |
| `diseases` | `samples` | diseaseId | notNull |
| `diseases` | `crop_diseases` | diseaseId | cascade |
| `agri_offices` | `staff_profiles` | officeId | notNull (optional) |
| `diseaseReports` | `reportPhotos` | reportId | cascade |
| `diseaseReports` | `samples` | reportId | notNull (optional) |
| `farmers` | `samples` | farmerId | notNull |
| `user` | `sample_status_history` | changedBy | notNull |
| `samples` | `sample_status_history` | sampleId | notNull |

---

## 4. ER Diagram in Mermaid ER Syntax

```mermaid
erDiagram
    USER ||--o{ SESSION : "has sessions"
    USER ||--o{ ACCOUNT : "has accounts"
    USER ||--o{ STAFF_PROFILES : "has staff profile"
    USER ||--o{ USER_ROLES : "has roles"
    USER ||--o{ FARMERS : "has farmer profile"
    USER ||--o{ QUERIES : "creates queries"
    USER ||--o{ QUERY_MESSAGES : "sends messages"
    USER ||--o{ LAB_RESULTS : "entered/verified/released by"
    USER ||--o{ SAMPLE_STATUS_HISTORY : "changes by"
    
    SESSION ||--|{ ACCOUNT : "linked via "
    
    DISTRICTS ||--o{ MUNICIPALITIES : "has municipalities"
    DISTRICTS ||--o{ AGRI_OFFICES : "has offices"
    DISTRICTS ||--o{ FARMERS : "in district"
    MUNICIPALITIES ||--o{ FARMERS : "in municipality"
    MUNICIPALITIES ||--o{ AGRI_OFFICES : "offices in mun."
    
    AGRI_OFFICES ||--o{ STAFF_PROFILES : "staff posted at"
    
    CROPS ||--o{ CROP_DISEASES : "linked to diseases"
    CROPS ||--o{ SAMPLES : "used for samples"
    CROPS ||--o{ REPORT_PHOTOS : "via reports"
    CROPS ||--o{ DISEASE_REPORTS : "crop in report"
    
    DISEASES ||--o{ CROP_DISEASES : "linked to crops"
    DISEASES ||--o{ SAMPLES : "causative agent"
    DISEASES ||--o{ DISEASE_REPORTS : "suspected disease"
    DISEASES ||--o{ LAB_RESULTS : "identified disease"
    
    CROP_DISEASES ||--o{ CROP_PHOTOS : "photos of crop-disease"
    CROP_DISEASES ||--o{ DISEASE_PHOTOS : "photos of crop-disease"
    
    FARMERS ||--o{ SAMPLES : "samples submitted"
    FARMERS ||--o{ QUERIES : "farmers raise queries"
    FARMERS ||--o{ SAMPLE_STATUS_HISTORY : "history entries"
    
    DISEASE_REPORTS ||--o{ REPORT_PHOTOS : "photos attached"
    DISEASE_REPORTS ||--o{ SAMPLES : "samples requested"
    DISEASE_REPORTS ||--o{ LAB_RESULTS : "final results"
    DISEASE_REPORTS ||--o{ SAMPLE_STATUS_HISTORY : "report-linked history"
    
    SAMPLES ||--o{ SAMPLE_STATUS_HISTORY : "status changes"
    SAMPLES ||--o{ LAB_RESULTS : "one result per sample"
    
    LAB_RESULTS }|..|{ SAMPLES : "one-to-one with check"
    
    USER_ROLES { role "farmer|office|lab|scientist|admin" }o--|| USER : "user has role"
```

---

## 5. Important Indexes and Constraints

| Index/Constraint | Table | Purpose |
|---|---|---|
| `ux_farmers_phone` | `farmers` | UNIQUE on `phone` (BR-01: one phone per farmer). |
| `reportCode` | `disease_reports` | UNIQUE on `reportCode`. |
| `sampleCode` | `samples` | UNIQUE on `sampleCode`. |
| `disease_reports_status_idx` | `disease_reports` | Index on `status` for status-filtered listing. |
| `disease_reports_district_idx` | `disease_reports` | Index on `districtId` for district-scoped queries. |
| `disease_reports_crop_idx` | `disease_reports` | Index on `cropId` for crop-filtered queries. |
| `disease_reports_observed_on_idx` | `disease_reports` | Index on `observedOn` for date-range queries. |
| `disease_reports_created_by_idx` | `disease_reports` | Index on `createdBy` for user-specific reports. |
| `disease_reports_assigned_to_idx` | `disease_reports` | Index on `assignedTo` for assignee-filtered queries. |
| `chk_ward_no_range` | `disease_reports` | Check: `wardNo IS NULL OR wardNo BETWEEN 1 AND 100`. |
| `chk_lat_lng_together` | `disease_reports` | Check: `(latitude IS NULL) = (longitude IS NULL)` — exactly one or both null. |
| `chk_results_release` | `lab_results` | Check: `releasedAt IS NULL OR verifiedAt IS NOT NULL` — released results must have verification. |
| `ix_samples_status` | `samples` | Index on `(status, collectedOn)` for status + date filtering. |
| `ix_hist_sample` | `sample_status_history` | Index on `(sampleId, changedAt)` for status history queries. |
| `user.email` | `user` | UNIQUE (Better Auth requirement). |
| `user.phoneNumber` | `user` | UNIQUE (Better Auth requirement). |

---

## 6. Migration Strategy

- **Tool**: `drizzle-kit` (`^1.0.0-rc.5`).
- **Generate**: `npx drizzle-kit generate` — reads `src/lib/db/schema/schema.ts` and outputs migration files into `drizzle/` directory.
- **Apply**: `npx drizzle-kit migrate` — applies pending migrations to the PostgreSQL database.
- **Versioning**: Migration files are timestamped SQL files (e.g., `20261126122619_striped_ser_duncan/snapshot.json` and `up.sql`/`down.sql` equivalents).
- **Current state**: One migration snapshot observed at `drizzle/20261126122619_striped_ser_duncan/` with associated `snapshot.json`.

### Migration Inconsistencies (to investigate)
- Migration files exist in `drizzle/` but may not reflect the latest schema if schemas were modified after last generate run.
- No observed `down.sql` files — Drizzle Kit rc.5 may generate irreversible migrations.

---

## 7. Seed Data and Reference Data

### Seed Script (`scripts/seed.ts` — referenced in `backend.md`)
Creates on initial setup:
1. **First admin user** via Better Auth CLI (`auth.api.admin.createUser`).
2. **Reference data**:
   - Districts (likely Nepal's administrative districts).
   - Municipalities under those districts.
   - Crops: potato, tomato (mentioned in docs).
   - Diseases associated with those crops.

### Reference Data Currently in Code (from schema inspection)
- **Districts**: Table with `nameEn`, `nameNe`, `province`. No seed data observed in code; likely populated via admin UI or migration seed.
- **Municipalities**: Linked to districts via `districtId`.
- **Crops**: Stored in `crops` table; `isActive` flag controls visibility. Common crops likely: potato, tomato, rice, wheat, etc.
- **Diseases**: Stored in `diseases` table with `pathogenType`, `symptoms`, `treatment`, `content` (jsonb description). Linked to crops via `crop_diseases`.

### Observed Constants
- `OFFICE_LEVELS` in `src/types/offices.ts`: `["npprc", "district", "municipal", "sub_office", "other"]`.
- `Awaited` types in frontend reference data fetching suggest active/inactive filtering is applied at query time (`crops.isActive = true`).
