# NPPRC Disease Reporting and Early Warning System

## Product Requirements Document (PRD)

Prepared by Andrik Singh, Krish Maharjan and Nisarga Baidya · Himalaya College of Engineering, Dept. of CSIT · E-Governance (BSc CSIT, 6th semester) · Submitted to Er. Hari Prasad Pokhrel · Version 1.1 (Next.js, Better Auth, Drizzle, PostgreSQL) · 2 November 2026

## 1. Document Purpose

This PRD defines what the NPPRC Disease Reporting and Early Warning System (working name: **NPPRC-DRES**) must do, for whom, and in what order it should be delivered. It is derived from the field visit to the National Plant Pathology Research Centre (NPPRC), Khumaltar, Lalitpur, under the Nepal Agricultural Research Council (NARC), and from the case-study report prepared after that visit. It is the product-level companion to the SRS (detailed requirements) and the Database Schema Declaration (data design).

Where the field-visit report and presentation differ, this PRD follows the **report**: a responsive web application with an SMS fallback at launch, and GIS mapping and AI-assisted features deferred to Phase 2.

## 2. Product Summary

NPPRC-DRES is a low-cost web platform with portable hosting that gives farmers and local agricultural offices one direct channel to NPPRC. Through it they can report plant diseases with photos, follow laboratory sample status, ask experts questions, and receive notices, advisories and early-warning alerts. Laboratory and scientific staff get a structured record of reports, samples and results in place of scattered WhatsApp chats, SMS logs and manual report dispatch.

The product complements, and does not replace, the NPPRC website (plantpatho.gov.np), GeoKrishi and other NARC applications.

## 3. Problem and Opportunity

The visit found that NPPRC already uses WhatsApp, SMS, email, local databases and a website, but these remain fragmented. The evidenced problems are:

| # | Problem observed at NPPRC | Consequence |
| --- | --- | --- |
| P1 | No testing equipment in remote areas (including the Terai); samples are physically carried to Khumaltar | Days to weeks of delay before diagnosis |
| P2 | Test reports are sent manually | Further delay after lab work is complete |
| P3 | Messages pass group-by-group through intermediaries | Advice reaches farmers late; no direct channel |
| P4 | Website and database are maintained by a private company and are expensive to update | Limited content and limited use |
| P5 | Booklets, leaflets and the website reach few people | Poor reach of timely, localized information |
| P6 | Micro/localized information is hard to obtain | Farmers cannot get place-specific guidance |
| P7 | Ministry-level data (about 8.5 lakh records) lacks a management and exchange system with farmers and offices | Data is under-used |
| P8 | Location data is not systematically used | No early warning; reactive disease response |
| P9 | Limited digital literacy among some staff and many farmers; existing apps (including GeoKrishi) face adoption problems | Risk that a new system is also under-used |

**Opportunity:** a focused channel that closes the report → sample → result → advice loop, designed from the start for assisted use and low connectivity.

## 4. Goals and Non-Goals

### 4.1 Goals

- G1. Let farmers and offices submit disease reports (text, optional photo, location) to NPPRC in one step.
- G2. Track every laboratory sample from registration to result release digitally.
- G3. Provide a direct two-way farmer/office-to-expert query channel.
- G4. Publish notices, advisories and early-warning alerts filtered by crop and location.
- G5. Work for low-literacy and low-connectivity users through office-assisted use and SMS.
- G6. Keep hosting and maintenance cost low and under NPPRC/NARC control.
- G7. Capture structured location data now so that GIS mapping and early-warning analytics can be added in Phase 2.

### 4.2 Non-Goals (for the first release)

- Replacing the NPPRC website, GeoKrishi or any national platform.
- A native mobile app (responsive web only at launch).
- AI-based disease diagnosis from photos.
- Full integration with Ministry-level databases.
- Payment processing or any commercial features.
- Real-time GIS dashboards (Phase 2).

## 5. Users and Personas

| Persona | Description | Main needs | Key constraint |
| --- | --- | --- | --- |
| **Farmer** (primary) | Grows crops such as potato and tomato; may be in a remote district | Report a problem quickly, get a trusted answer, see sample status | Limited digital literacy; unreliable internet; Nepali-first |
| **Local agricultural office staff** (secondary) | Nagarpalika or district sub-office staff already using WhatsApp | Submit reports on behalf of farmers, relay notices, find the right contact | Time; needs a simple assisted workflow |
| **Lab / scientific staff** | NPPRC scientists and technicians | Receive reports, register samples, update status, release results, answer queries | Currently manual; no dedicated ICT staff |
| **Content / information officer** | Manages notices and calendar | Publish advisories and events quickly without paying a vendor | Non-technical |
| **Administrator** | Manages accounts and configuration | Control roles, reference data and audit | Small team |

## 6. Scope: Modules and Phasing

| Module | Description | Phase |
| --- | --- | --- |
| M1 Registration and profile | Farmer/office accounts; office-assisted registration of farmers | MVP |
| M2 Disease report submission | Text, optional photo, location, crop, symptoms | MVP |
| M3 Query and expert response | Threaded two-way messaging with experts | MVP |
| M4 Laboratory sample tracking | Register → in transit → received → testing → result ready → released | MVP |
| M5 Notice, advisory and early-warning board | Filtered by crop and location; optional SMS push | MVP |
| M6 Training / event calendar | Training, workshops, field days | MVP |
| M7 Agricultural office directory | Contact list supporting assisted use | MVP |
| M8 SMS gateway | Notices and status updates for users without smartphones | MVP (optional integration) |
| M9 GIS disease mapping | Map of reports by location and time | Phase 2 |
| M10 Early-warning analytics | Rules/thresholds over reports, location and history; later ML | Phase 2 |
| M11 AI-assisted photo triage | Suggest likely disease from photos | Phase 2+ |
| M12 Ministry data integration | Exchange with Ministry-level records | Phase 3 |

## 7. User Stories and Priorities

Priority uses MoSCoW: **M** must, **S** should, **C** could.

| ID | As a… | I want to… | So that… | Priority |
| --- | --- | --- | --- | --- |
| US-01 | Farmer | create a basic profile with name, phone and location | I receive relevant notices | M |
| US-02 | Office staff | register a farmer who has no smartphone | the farmer is included without needing to log in | M |
| US-03 | Farmer / office | submit a disease report with a photo and location | NPPRC sees what and where the problem is | M |
| US-04 | Farmer / office | see the status of my report and sample | I know whether to act or wait | M |
| US-05 | Farmer / office | read the lab result and recommendation once released | I can take preventive action | M |
| US-06 | Farmer / office | ask an expert a free-text question | I get advice without relaying through groups | M |
| US-07 | Farmer | see notices and alerts for my crop and district | I only see what matters to me | M |
| US-08 | Farmer without internet | receive status updates and alerts by SMS | I am not excluded | S |
| US-09 | Lab staff | register an incoming sample and link it to a report | the sample is traceable | M |
| US-10 | Lab staff | update sample status at each step | requesters see progress | M |
| US-11 | Scientist | verify and release a result digitally | no manual dispatch is needed | M |
| US-12 | Scientist / info officer | answer queries and publish advisories and warnings | farmers get timely guidance | M |
| US-13 | Info officer | publish training and events | stakeholders can attend | S |
| US-14 | Office staff | look up other offices and NPPRC contacts | I can escalate quickly | S |
| US-15 | Administrator | manage users, roles and reference data (crops, diseases, locations) | the system stays correct | M |
| US-16 | Scientist | view reports by crop, district and time | I can prioritize attention | S |
| US-17 | Scientist | see reports on a map | I can spot outbreak patterns | C (Phase 2) |

## 8. Key User Flows

**Flow A: Report a disease (self-service).** Farmer logs in → chooses *New report* → selects crop, describes symptoms, attaches an optional photo, confirms location (district/municipality/ward, optional GPS) → submits → receives a report code → sees status *Submitted*.

**Flow B: Report a disease (office-assisted).** Office staff logs in → selects or registers the farmer → completes the same form with *channel = office-assisted* → farmer is notified by SMS with the report code.

**Flow C: Sample to result.** Scientist reviews a report and requests a sample → lab staff registers the sample (status *Registered*) → dispatch (*In transit*) → arrival (*Received*) → testing (*Testing*) → result entered and verified (*Result ready*) → released (*Released*) → requester sees the result and optional SMS is sent.

**Flow D: Ask an expert.** User submits a query (optionally linked to a report) → expert answers → thread continues until closed.

**Flow E: Advisory / early warning.** Scientist or info officer drafts a notice with crop and district filters and severity → publishes → matching users see it; if *send SMS* is on, matching opted-in users receive a short SMS.

## 9. Functional Requirement Summary

The product-level requirements below correspond to FR-01 to FR-08 in the report; the SRS expands each into testable requirements.

| ID | Requirement | Primary user |
| --- | --- | --- |
| FR-01 | Create a basic profile (name, location, contact) | Farmer / Office |
| FR-02 | Submit a disease report with optional photo and location | Farmer / Office |
| FR-03 | View report status and the lab result when released | Farmer / Office |
| FR-04 | Submit a free-text query and receive a response | Farmer / Office |
| FR-05 | View notices, advisories and alerts filtered by crop / location | Farmer / Office |
| FR-06 | Register samples, update testing status, release results digitally | Lab / Scientific staff |
| FR-07 | Respond to queries; publish advisories and warnings | Scientific / Info staff |
| FR-08 | Manage user accounts and basic configuration | Administrator |

## 10. Non-Functional Expectations

- **Usability:** Nepali-first interface, minimal text, large controls, one task per screen.
- **Low bandwidth:** forms usable on slow rural connections; photos compressed before upload.
- **Availability:** reliable in planting and outbreak seasons.
- **Security and privacy:** protect farmer contact and location data; role-based access; audit trail.
- **Cost and maintainability:** open-source stack (Next.js, Better Auth, Drizzle ORM, PostgreSQL) with no licence fees and portable hosting.
- **Resilience:** SMS and office-assisted paths for critical information.

## 11. Success Metrics

The report recommends measuring adoption honestly. The targets below are **proposed pilot targets to be agreed with NPPRC**, not figures from the field visit.

| Area | Metric | Proposed pilot target |
| --- | --- | --- |
| Adoption | Registered farmers and offices in pilot districts | Agreed at pilot kickoff |
| Engagement | Disease reports submitted per month | Growth month over month |
| Assisted use | Share of reports entered by offices on behalf of farmers | Tracked, no target (informs strategy) |
| Turnaround | Time from sample receipt to result release | Reduced versus current manual baseline (to be measured) |
| Reach | Time from release to requester viewing result or SMS delivery | Under one working day |
| Responsiveness | Median expert response time to queries | Set with NPPRC staff |
| Quality | Share of reports with photo and location | Majority of reports |

A **baseline** of current turnaround must be measured before the pilot, because the visit did not time the process.

## 12. Release Plan

| Phase | Content | Exit criteria |
| --- | --- | --- |
| **Pilot (MVP)** | M1–M8 with a small number of farmers and offices already engaged through training or WhatsApp groups; tomato and potato first | Core loop works end to end; adoption data collected; interface simplified from feedback |
| **Phase 2** | M9 GIS mapping, M10 early-warning analytics, usage dashboards | Reliable location data from the pilot; stable reporting and tracking |
| **Phase 2+** | M11 AI-assisted photo triage | Sufficient labelled photos and lab-confirmed results |
| **Phase 3** | M12 Ministry data integration; wider district rollout | Pilot success and institutional agreement |

## 13. Assumptions and Dependencies

- NPPRC will nominate staff for lab, content and admin roles.
- An SMS gateway provider or government SMS facility is available at acceptable cost.
- Hosting can be arranged on NPPRC/NARC or low-cost infrastructure under their control.
- Local offices will act as intermediaries for farmers who prefer assisted use.
- Reference data (crops, diseases, districts, municipalities) can be supplied or compiled.

## 14. Risks and Mitigations

| Risk | Likelihood / impact | Mitigation |
| --- | --- | --- |
| Low farmer adoption (as seen with existing apps) | High / High | Office-assisted mode, SMS fallback, minimal core interaction, pilot before scaling |
| Recreating private-provider cost lock-in | Medium / High | Open-source stack with portable hosting; source and data owned by NPPRC/NARC |
| Poor connectivity | High / Medium | Low-bandwidth pages, photo compression, SMS for key updates |
| Staff do not update sample status | Medium / High | Simple status buttons; role training; dashboard of overdue samples |
| Privacy of farmer contact and location | Medium / High | Role-based access, location shown to farmers only at district level in public views, audit log |
| No dedicated ICT staff for maintenance | High / Medium | Simple stack, documentation, admin training |

## 15. Open Questions

1. Which districts and crops should the pilot include beyond tomato and potato?
2. Which SMS provider or government facility will be used, and who pays?
3. Where will the system be hosted, and who is the system owner?
4. What is the current average time from sample dispatch to result delivery (baseline)?
5. Which lab results are public to the requester and which remain internal?
6. How should the system relate to GeoKrishi (link out, data exchange, or neither)?

## 16. Related Documents

- Software Requirements Specification (SRS) for NPPRC-DRES
- Database Schema Declaration for NPPRC-DRES
- NPPRC Field Visit Case Study Report and Presentation (source material)
