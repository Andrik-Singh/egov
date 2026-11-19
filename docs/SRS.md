# NPPRC Disease Reporting and Early Warning System

## Software Requirements Specification (SRS)

Prepared by Andrik Singh, Krish Maharjan and Nisarga Baidya · Himalaya College of Engineering, Dept. of CSIT · E-Governance (BSc CSIT, 6th semester) · Submitted to Er. Hari Prasad Pokhrel · Version 1.1 (Next.js, Better Auth, Drizzle, PostgreSQL) · 2 November 2026 · Structure follows IEEE 830 / ISO 29148 practice

## 1. Introduction

### 1.1 Purpose

This SRS specifies the functional and non-functional requirements of the NPPRC Disease Reporting and Early Warning System (NPPRC-DRES). It is intended for the course instructor, the project team, and any future developers or NPPRC staff who will design, build, test or operate the system.

### 1.2 Scope

NPPRC-DRES is a responsive web application with an optional SMS channel. It lets farmers and local agricultural offices report plant diseases, track laboratory samples, ask experts questions and receive notices, advisories and early-warning alerts from the National Plant Pathology Research Centre (NPPRC), Khumaltar, Lalitpur, under the Nepal Agricultural Research Council (NARC).

**In scope (release 1):** registration and profiles; disease reports with photo and location; query/response; laboratory sample tracking and result release; notice, advisory and early-warning board; training/event calendar; agricultural office directory; optional SMS gateway; administration.

**Out of scope (release 1):** replacement of the NPPRC website or GeoKrishi; native mobile app; GIS dashboards; AI diagnosis; Ministry database integration; payments. GIS mapping and analytics are Phase 2 (Section 3.6).

### 1.3 Definitions, Acronyms and Abbreviations

| Term | Meaning |
| --- | --- |
| NPPRC | National Plant Pathology Research Centre |
| NARC | Nepal Agricultural Research Council |
| DRES | Disease Reporting and Early Warning System |
| Report | A disease observation submitted by a farmer or office |
| Sample | A physical plant specimen sent to the laboratory |
| Assisted use | An office staff member acting on behalf of a farmer |
| Early-warning alert | A notice of type *early\_warning* describing elevated disease risk |
| SMS | Short Message Service |
| GIS | Geographic Information System |
| RBAC | Role-based access control |
| FR / NFR | Functional / Non-functional requirement |

### 1.4 References

1. NPPRC Field Visit Case Study Report (Final) and Presentation (Updated), 2026.
2. NPPRC-DRES Product Requirements Document v1.0.
3. NPPRC-DRES Database Schema Declaration v1.0.
4. Government of Nepal, Electronic Transaction Act, 2063 (2006) and Rules, 2064 (2007).
5. Government of Nepal, Right to Information Act, 2064 (2007).
6. NPPRC website, https://plantpatho.gov.np; NARC website, https://narc.gov.np.

### 1.5 Document Overview

Section 2 describes the product context. Section 3 lists specific requirements. Section 4 gives use cases. Section 5 contains the sample-status model and traceability to the problems found during the visit.

## 2. Overall Description

### 2.1 Product Perspective

NPPRC currently communicates through WhatsApp, SMS, email, booklets, leaflets, the website and local databases, all person-managed and unintegrated. NPPRC-DRES is a new, standalone system that complements these channels. It does not modify the existing website. It exposes web pages to browsers and exchanges messages with an external SMS gateway.

| External element | Relationship |
| --- | --- |
| Web browsers (mobile and desktop) | Primary user interface |
| SMS gateway | Outbound notices/status; optional inbound later |
| File storage | Uploaded photographs and result files |
| NPPRC website / GeoKrishi | Link-out only in release 1 |

### 2.2 Product Functions (summary)

- Register and manage users, including office-assisted farmer registration.
- Submit and view disease reports with photos and location.
- Register, track and release laboratory samples and results.
- Exchange questions and answers between users and experts.
- Publish and filter notices, advisories and early-warning alerts; optionally push by SMS.
- Publish a training and event calendar and an office directory.
- Administer users, roles, reference data and audit logs.

### 2.3 User Classes and Characteristics

| User class | Role code (stored lower case in user.role) | Characteristics |
| --- | --- | --- |
| Farmer | FARMER | Limited digital literacy, intermittent connectivity, Nepali-first |
| Agricultural office staff | OFFICE | Comfortable with WhatsApp and basic web use; acts for farmers |
| Laboratory staff | LAB | Registers samples, updates status, enters results |
| Scientist | SCIENTIST | Verifies/releases results, answers queries, publishes advisories |
| Information officer | INFO | Manages notices and events |
| Administrator | ADMIN | Manages accounts, reference data and configuration |

### 2.4 Operating Environment

- Server: Next.js application (Node.js) with Better Auth for authentication and Drizzle ORM on PostgreSQL (Neon, Supabase or self-hosted); deployable to a Node.js host or a serverless platform.
- Client: current versions of Chrome, Firefox, Edge and Safari on Android, iOS and desktop; low-end smartphones supported.
- Network: functions on slow 3G-class connections.

### 2.5 Design and Implementation Constraints

- Hosting and maintenance must stay under NPPRC/NARC control to avoid the private-provider cost problem found during the visit.
- The stack (Next.js, Better Auth, Drizzle ORM, PostgreSQL) shall use open-source tools with no licence fees, and hosting shall stay portable between providers.
- No dedicated full-time ICT staff exists, so the system must be simple to deploy and maintain.
- Personal data handling must be consistent with applicable Nepali law.
- Nepali (Unicode) must be supported throughout; English is secondary.

### 2.6 Assumptions and Dependencies

- An SMS gateway account is available for SMS features.
- NPPRC provides reference data (crops, diseases) and nominates staff for each role.
- Users have a phone number; email is optional.
- Pilot users are drawn from farmers and offices already engaged through training or WhatsApp groups.

## 3. Specific Requirements

### 3.1 External Interface Requirements

**3.1.1 User interfaces.** Responsive pages; Nepali default with language toggle; large touch targets; one primary task per screen; clear status labels with colour plus text; photo upload with preview.

**3.1.2 Software interfaces.** (a) SMS gateway via HTTPS API, with the provider abstracted behind an internal interface so that it can be replaced. (b) Database: PostgreSQL accessed through Drizzle ORM with parameterised queries only; authentication through Better Auth (email/password and phone-number plugins).

**3.1.3 Hardware interfaces.** None beyond standard servers and user devices. Optional GPS from the device browser for location capture.

**3.1.4 Communication interfaces.** HTTPS (TLS) for all traffic; SMS for outbound messages.

### 3.2 Functional Requirements

Requirement IDs FR-01 to FR-08 match the report. Sub-requirements are numbered for testing. Priority: M = must, S = should, C = could.

#### FR-01 Registration and profile (Farmer / Office)

| ID | Requirement | Pri |
| --- | --- | --- |
| FR-01.1 | The system shall allow a user to register with full name, mobile number, district, municipality and optional ward. | M |
| FR-01.2 | The system shall enforce a unique mobile number per account. | M |
| FR-01.3 | The system shall authenticate users by email and password, or by mobile number with a password or a one-time code, using Better Auth. | M |
| FR-01.4 | The system shall allow OFFICE users to register a farmer who does not log in; such records shall store the registering user. | M |
| FR-01.5 | The system shall allow users to edit their profile and set language and SMS opt-in. | S |
| FR-01.6 | The system shall support password reset through an administrator or SMS code. | S |

#### FR-02 Disease report submission (Farmer / Office)

| ID | Requirement | Pri |
| --- | --- | --- |
| FR-02.1 | The system shall allow a user to submit a report with crop, symptom description, observation date and location (district, municipality, ward). | M |
| FR-02.2 | The system shall allow up to five photographs per report, each limited to a configurable size, with type validation (JPEG/PNG). | M |
| FR-02.3 | The system shall allow optional GPS latitude/longitude capture, with manual entry if GPS is unavailable. | S |
| FR-02.4 | The system shall generate a unique, human-re**adable report code on submission and show it to the user**. | M |
| FR-02.5 | The system shall record the submission channel (web, SMS, office-assisted) and the user who entered it. | M |
| FR-02.6 | The system shall compress photographs on the client or server to reduce bandwidth. | S |
| FR-02.7 | The system shall allow an OFFICE user to submit a report on behalf of a registered farmer. | M |
| FR-02.8 | The system shall allow a draft to be saved and submitted later when connectivity returns. | C |

#### FR-03 Report and result viewing (Farmer / Office)

| ID | Requirement | Pri |
| --- | --- | --- |
| FR-03.1 | The system shall list a user's own reports with status. | M |
| FR-03.2 | The system shall show the linked sample's current status and history. | M |
| FR-03.3 | The system shall show the result and recommendation only after status *released*. | M |
| FR-03.4 | An OFFICE user shall see reports of farmers they registered or reports within their district, as configured. | S |
| FR-03.5 | The system shall notify the requester (in-app and, if opted in, by SMS) when a result is released. | S |

#### FR-04 Queries (Farmer / Office)

| ID | Requirement | Pri |
| --- | --- | --- |
| FR-04.1 | The system shall allow a user to submit a free-text query, optionally linked to a report and crop. | M |
| FR-04.2 | The system shall present each query as a thread of messages between the user and experts. | M |
| FR-04.3 | The system shall show query status (open, answered, closed). | M |
| FR-04.4 | The system shall notify the user when an expert replies. | S |

#### FR-05 Notices, advisories and alerts (Farmer / Office)

| ID | Requirement | Pri |
| --- | --- | --- |
| FR-05.1 | The system shall display published notices, advisories and early-warning alerts, newest first. | M |
| FR-05.2 | The system shall filter by crop and district and default to the user's profile location. | M |
| FR-05.3 | The system shall display severity (info, watch, warning) using text and colour. | M |
| FR-05.4 | The system shall hide expired notices from the default view. | S |
| FR-05.5 | The system shall display the training/event calendar and the agricultural office directory. | S |

#### FR-06 Laboratory sample management (Lab / Scientific staff)

| ID | Requirement | Pri |
| --- | --- | --- |
| FR-06.1 | The system shall allow LAB users to register a sample with crop, origin, collection date and requested test type (conventional, molecular, both), optionally linked to a report. | M |
| FR-06.2 | The system shall generate a unique sample code. | M |
| FR-06.3 | The system shall move a sample through the statuses in Section 5.1 and shall reject invalid transitions. | M |
| FR-06.4 | The system shall record every status change with user, time and optional note. | M |
| FR-06.5 | The system shall allow entry of a result: finding, identified disease (from reference list), method, recommendation. | M |
| FR-06.6 | The system shall require verification by a SCIENTIST before a result can be released. | M |
| FR-06.7 | The system shall allow a sample to be rejected with a reason. | S |
| FR-06.8 | The system shall list samples by status, origin and age, highlighting samples older than a configurable threshold. | S |
| FR-06.9 | The system shall allow attachment of a result file (PDF) to a result. | C |

#### FR-07 Expert response and publishing (Scientific / Information staff)

| ID | Requirement | Pri |
| --- | --- | --- |
| FR-07.1 | The system shall allow SCIENTIST users to view open queries and reply. | M |
| FR-07.2 | The system shall allow SCIENTIST and INFO users to create notices, advisories and alerts with title, body, crop, district, severity, publish time and expiry. | M |
| FR-07.3 | The system shall allow an option to send an SMS summary to matching opted-in users when publishing. | S |
| FR-07.4 | The system shall allow SCIENTIST users to review incoming reports and update report status (under review, sample requested, resolved, closed). | M |
| FR-07.5 | The system shall allow INFO users to manage the event calendar. | S |
| FR-07.6 | The system shall provide a filterable list/summary of reports by crop, district and date range. | S |

#### FR-08 Administration (Administrator)

| ID | Requirement | Pri |
| --- | --- | --- |
| FR-08.1 | The system shall allow ADMIN to create, deactivate and assign roles to users. | M |
| FR-08.2 | The system shall allow ADMIN to maintain reference data: districts, municipalities, crops, diseases, offices. | M |
| FR-08.3 | The system shall maintain an audit log of logins, status changes, result releases, publishing and account changes. | M |
| FR-08.4 | The system shall allow ADMIN to configure limits (photo size, sample-age threshold, SMS enable/disable). | S |
| FR-08.5 | The system shall allow export of reports and samples as CSV for analysis. | S |

### 3.3 Non-Functional Requirements

| ID | Category | Requirement | Verification |
| --- | --- | --- | --- |
| NFR-01 | Usability | The interface shall be Nepali-first, with no more than three steps to submit a report. | Usability test with pilot users |
| NFR-02 | Usability | Core pages shall be operable on a 360 px wide screen without horizontal scrolling. | Responsive test |
| NFR-03 | Performance | Typical pages shall load within 5 seconds on a 3G-class connection (excluding photo upload). | Throttled network test |
| NFR-04 | Performance | The system shall support at least 200 concurrent users in the pilot without degradation (proposed). | Load test |
| NFR-05 | Availability | Target availability of 99% during planting and outbreak seasons (proposed). | Monitoring |
| NFR-06 | Security | Passwords shall be stored only as salted hashes managed by Better Auth; plaintext passwords are never stored. | Code review |
| NFR-07 | Security | The system shall enforce RBAC on every request and use HTTPS. | Security test |
| NFR-08 | Security | All database access shall go through Drizzle ORM (parameterised queries); input shall be validated on the server and output escaped. | Code review / scan |
| NFR-09 | Privacy | Farmer phone numbers and exact coordinates shall be visible only to authorised staff roles. | Access test |
| NFR-10 | Reliability | Daily backups of database and uploads, with a tested restore procedure. | Restore drill |
| NFR-11 | Maintainability | The code shall be modular, documented and deployable by a single administrator using documented steps. | Review |
| NFR-12 | Portability | The system shall be run on any Node.js host and any PostgreSQL provider without proprietary licences. | Deployment test |
| NFR-13 | Localization | All user-facing text shall be externalised for Nepali and English; Unicode throughout. | Review |
| NFR-14 | Low bandwidth | Uploaded photos shall be reduced to a configurable maximum dimension and size. | Functional test |
| NFR-15 | Auditability | Result releases and account changes shall be traceable to a user and time. | Log inspection |
| NFR-16 | Resilience | Critical notices and status updates shall be deliverable by SMS without a smartphone app. | SMS test |

### 3.4 Data Requirements

The logical and physical data model is defined in the Database Schema Declaration. Key entities: districts, municipalities, agricultural offices, login users (Better Auth), staff profiles, farmers, crops, diseases, disease reports, report photos, samples, sample status history, lab results, queries, query messages, notices, events, message log and audit log. Referential integrity shall be enforced in the database. Reports, samples and results shall not be physically deleted in normal operation; status fields shall be used instead.

### 3.5 Business Rules

| ID | Rule |
| --- | --- |
| BR-01 | A result shall be visible to requesters only after it is verified and released. |
| BR-02 | A sample status may only advance along the allowed transitions in Section 5.1. |
| BR-03 | Only SCIENTIST users may verify and release results. |
| BR-04 | OFFICE users may act only for farmers in their assigned district unless an administrator allows otherwise. |
| BR-05 | Early-warning alerts may be published only by SCIENTIST users. |
| BR-06 | A farmer registered by an office without login credentials shall not be able to log in until a login account is created for them; until then they exist only as a farmers record. |
| BR-07 | SMS shall be sent only to users with sms\_opt\_in enabled. |

### 3.6 Phase 2 Requirements (not part of release 1)

| ID | Requirement |
| --- | --- |
| P2-01 | Map view of reports by location, crop and date, using the latitude/longitude and administrative fields already collected. |
| P2-02 | Rule-based early-warning suggestions when report counts for a crop and area exceed configurable thresholds. |
| P2-03 | Dashboards for NPPRC and NARC leadership. |
| P2-04 | AI-assisted photo triage, after sufficient lab-confirmed data exists. |
| P2-05 | Exchange of data with Ministry-level systems. |

## 4. Use Cases

### UC-01 Submit a Disease Report

| Item | Detail |
| --- | --- |
| Actors | Farmer or Office staff |
| Preconditions | User is registered and logged in |
| Main flow | 1. User selects *New report*. 2. Selects crop. 3. Describes symptoms. 4. Adds photos (optional). 5. Confirms location. 6. Submits. 7. System validates, stores, generates report code and displays it. |
| Alternate flows | A1: Office staff selects a farmer first (FR-02.7). A2: GPS unavailable: manual location entry. A3: Upload fails: user can submit without photo or retry. |
| Postconditions | Report stored with status *submitted*; scientists can see it |
| Requirements | FR-02.1 to FR-02.7 |

### UC-02 Register and Process a Sample

| Item | Detail |
| --- | --- |
| Actors | Lab staff, Scientist |
| Preconditions | Report exists or sample is walk-in; user logged in |
| Main flow | 1. Lab staff registers sample (status *registered*). 2. Marks *in transit* when dispatched. 3. Marks *received* on arrival. 4. Marks *testing*. 5. Enters result; status *result ready*. 6. Scientist verifies and releases; status *released*. 7. Requester notified. |
| Alternate flows | A1: Sample unsuitable: rejected with reason. A2: Result needs correction before release: returns to *testing*. |
| Postconditions | Result visible to requester; history recorded |
| Requirements | FR-06.1 to FR-06.6, FR-03.3, FR-03.5 |

### UC-03 Ask an Expert

| Item | Detail |
| --- | --- |
| Actors | Farmer or Office staff, Scientist |
| Main flow | 1. User creates a query. 2. Scientist opens query and replies. 3. User is notified and may reply. 4. Scientist closes the query. |
| Requirements | FR-04.1 to FR-04.4, FR-07.1 |

### UC-04 Publish an Early-Warning Alert

| Item | Detail |
| --- | --- |
| Actors | Scientist (publisher), Farmer/Office (recipients) |
| Main flow | 1. Scientist reviews recent reports (FR-07.6). 2. Creates an alert with crop, district, severity and expiry. 3. Optionally selects SMS. 4. Publishes. 5. Matching users see the alert; SMS is queued. |
| Postconditions | Alert visible; message log entries created |
| Requirements | FR-07.2, FR-07.3, FR-05.1 to FR-05.3, BR-05, BR-07 |

### UC-05 Assisted Registration of a Farmer

| Item | Detail |
| --- | --- |
| Actors | Office staff |
| Main flow | 1. Office staff chooses *Register farmer*. 2. Enters name, phone, location. 3. System stores the farmer linked to the office user, with SMS opt-in confirmed verbally. |
| Requirements | FR-01.4, BR-04, BR-06 |

## 5. Supporting Information

### 5.1 Sample Status Model

| From | Allowed next status |
| --- | --- |
| registered | in\_transit, received, rejected |
| in\_transit | received, rejected |
| received | testing, rejected |
| testing | result\_ready, rejected |
| result\_ready | released, testing |
| released | (final) |
| rejected | (final) |

### 5.2 Report Status Model

`submitted` → `under_review` → `sample_requested` → `resolved` → `closed`. A report may move to `resolved` without a sample if advice alone is sufficient.

### 5.3 Traceability: Problems to Requirements

| Problem found at NPPRC | Addressed by |
| --- | --- |
| Samples carried physically; delay (P1) | FR-06.x (tracking and aging view), FR-02.x (early report so lab can prepare) |
| Manual report distribution (P2) | FR-06.5, FR-06.6, FR-03.3, FR-03.5 |
| Multi-hop communication (P3) | FR-04.x, FR-05.x, FR-07.x |
| Costly private-provider maintenance (P4) | NFR-11, NFR-12, constraint 2.5 |
| Limited reach of leaflets/website (P5) | FR-05.x, FR-07.3, NFR-16 |
| Hard to get localized information (P6) | FR-05.2 |
| Under-managed large data (P7) | Section 3.4 and schema; Phase 2 P2-05 |
| Location data unused (P8) | FR-02.1, FR-02.3, FR-07.6; Phase 2 P2-01, P2-02 |
| Digital literacy and adoption (P9) | FR-01.4, FR-02.7, NFR-01, NFR-16, assisted-use design |

### 5.4 Open Issues

1. SMS provider and cost model.
2. Hosting location and system owner.
3. Exact photo size limits and retention period.
4. Whether inbound SMS reporting is required in release 1 or Phase 2.
5. Concurrency and availability targets (marked *proposed*) to be confirmed with NPPRC.
