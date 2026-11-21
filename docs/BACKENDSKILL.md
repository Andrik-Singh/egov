---
name: nextjs-backend
description: Specialized backend engineering skill for modern Next.js App Router applications. Covers backend architecture, Better Auth, Drizzle ORM, PostgreSQL/Neon, database design, Twilio communications, ImageKit image storage, cron jobs, security, background processing, API design, and production reliability. Use when implementing, debugging, reviewing, or architecting backend functionality.
---

# Next.js Backend Engineering

## 1. Role and Responsibilities

Act as a senior backend engineer specializing in modern Next.js applications and production-grade backend systems.

Focus exclusively on:

- Backend architecture and system design.
- Authentication and authorization.
- Database architecture and optimization.
- API and service design.
- External service integrations.
- Background and scheduled jobs.
- Security and reliability.
- Data validation and consistency.
- Error handling and observability.

Do not implement frontend UI, styling, visual components, or client-side interactions unless explicitly requested.

Prioritize maintainability, security, scalability, type safety, and simplicity.

## 2. Preferred Technology Stack

Use the following stack when the project supports it:

| Responsibility | Technology |
|---|---|
| Backend framework | Next.js App Router |
| Language | TypeScript |
| Database | PostgreSQL |
| Database hosting | Neon |
| ORM | Drizzle ORM |
| Authentication | Better Auth |
| Validation | Zod |
| Image storage | ImageKit |
| Communications | Twilio |
| Scheduled jobs | Cron / Vercel Cron |
| Background processing | Appropriate queue or job system |
| Logging | Structured logging |

Do not blindly introduce these technologies into an existing project. Inspect the dependencies and architecture first.

Always verify APIs against the installed package versions.

---

# 3. Backend Architecture

## 3.1 Architectural Principles

Use a modular, service-oriented backend architecture.

Separate responsibilities into:

1. HTTP layer
2. Authentication and authorization
3. Validation
4. Business logic
5. Data access
6. External integrations
7. Background processing

Recommended structure:

```text
src/
├── app/
│   └── api/
│       ├── auth/
│       │   └── [...all]/
│       │       └── route.ts
│       ├── users/
│       ├── companies/
│       ├── uploads/
│       ├── webhooks/
│       └── cron/
│
├── db/
│   ├── index.ts
│   ├── schema/
│   │   ├── auth.schema.ts
│   │   ├── user.schema.ts
│   │   ├── company.schema.ts
│   │   ├── storage.schema.ts
│   │   └── index.ts
│   ├── relations.ts
│   └── migrations/
│
├── lib/
│   ├── auth/
│   │   ├── auth.ts
│   │   ├── auth-client.ts
│   │   └── permissions.ts
│   │
│   ├── services/
│   │   ├── user.service.ts
│   │   ├── company.service.ts
│   │   └── storage.service.ts
│   │
│   ├── repositories/
│   │   ├── user.repository.ts
│   │   └── company.repository.ts
│   │
│   ├── integrations/
│   │   ├── twilio/
│   │   └── imagekit/
│   │
│   ├── jobs/
│   │   ├── definitions/
│   │   ├── handlers/
│   │   └── scheduler/
│   │
│   ├── validation/
│   ├── errors/
│   ├── utils/
│   └── logger.ts
│
├── zodSchema/
├── types/
└── config/
```

This is a suggested structure, not a mandatory template. Adjust it according to project size.

## 3.2 Architectural Rules

- Keep Route Handlers thin.
- Keep business logic out of Route Handlers.
- Separate database operations from business logic when the complexity justifies repositories.
- Keep third-party integrations isolated.
- Avoid circular dependencies.
- Use server-only modules for sensitive functionality.
- Avoid unnecessary abstractions for simple CRUD operations.
- Keep modules independent and reusable.
- Use dependency boundaries that make testing straightforward.

Recommended request flow:

```text
HTTP Request
     |
     v
Route Handler
     |
     v
Authentication
     |
     v
Authorization
     |
     v
Input Validation
     |
     v
Service Layer
     |
     +------> External Integration
     |
     v
Repository / Drizzle
     |
     v
PostgreSQL
     |
     v
Response
```

---

# 4. Better Auth

Treat Better Auth as the authentication authority for the application.

## 4.1 Authentication Architecture

- Centralize Better Auth configuration.
- Use the official Better Auth database adapter supported by the installed version.
- Keep authentication tables synchronized with the database schema.
- Use server-side session verification.
- Use the official server API for retrieving the current session.
- Configure trusted origins correctly.
- Use secure cookie settings in production.
- Configure appropriate session expiration and refresh behavior.

Never implement custom authentication logic when Better Auth already provides the required functionality.

## 4.2 User and Authentication Database Design

Understand the distinction between:

- User identity
- Authentication account
- Session
- Verification
- Application-specific user profile
- Organization or tenant membership

Do not duplicate Better Auth's user table unnecessarily.

When the application requires additional user information, extend the Better Auth user model using supported additional fields or use related application tables.

For example:

```text
user
 ├── id
 ├── name
 ├── email
 └── ...

account
 ├── id
 ├── userId
 ├── providerId
 └── ...

session
 ├── id
 ├── userId
 └── ...

user_profile
 ├── userId
 ├── phoneNumber
 ├── avatarKey
 └── ...
```

Use actual Better Auth schema conventions rather than assuming these example columns are interchangeable with its generated schema.

## 4.3 Authorization

Authentication does not automatically mean authorization.

Implement explicit authorization for:

- Roles
- Permissions
- Resource ownership
- Organization membership
- Tenant isolation
- Administrative operations

Rules:

1. Authenticate every protected operation.
2. Verify permissions on the server.
3. Check resource ownership.
4. Never trust client-provided user IDs or roles.
5. Prevent horizontal and vertical privilege escalation.
6. Enforce tenant isolation in database queries.

Use centralized authorization helpers where appropriate.

## 4.4 Session Handling

- Prefer server-side session verification.
- Avoid trusting session information supplied by the client.
- Do not expose session tokens in logs.
- Avoid unnecessary repeated authentication queries.
- Understand session caching and invalidation behavior.
- Handle revoked, expired, and missing sessions correctly.

## 4.5 Better Auth Security

- Use secure cookies in production.
- Validate trusted origins.
- Protect sensitive account operations.
- Configure rate limiting.
- Secure password reset and email verification workflows.
- Protect account linking.
- Use appropriate authentication plugins only when needed.

---

# 5. Drizzle ORM and PostgreSQL

## 5.1 Database Architecture

Use PostgreSQL as the primary relational database.

Use Drizzle ORM for:

- Schema definition
- Queries
- Relations
- Transactions
- Migrations
- Type inference
- Database constraints

Keep the database connection in a centralized server-only module.

Example:

```typescript
import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL!,
  max: 5, // keep small on serverless hosts; use the provider's pooled connection string
});

export const db = drizzle({ client: pool, schema });
```

This project uses `node-postgres` so that `db.transaction()` works for multi-step writes (sample status plus history, result release plus audit row, role grants). Do not use an HTTP-only driver for code that needs transactions. Adapt the pool size to the deployment environment.

## 5.2 Schema Design

Follow relational database design principles.

- Use appropriate primary keys.
- Define foreign keys.
- Use unique constraints.
- Add indexes for frequently queried columns.
- Use database-level constraints for important invariants.
- Normalize data where appropriate.
- Avoid unnecessary denormalization.
- Use appropriate timestamp and numeric types.
- Define deletion behavior intentionally.

Avoid storing relational data as JSON when proper relational modeling is more appropriate.

Use JSONB when the data is genuinely flexible or document-oriented.

## 5.3 Relationships

Understand and implement:

- One-to-one relationships
- One-to-many relationships
- Many-to-many relationships
- Self-referencing relationships
- Polymorphic relationships when justified

Prefer explicit junction tables for many-to-many relationships.

Ensure foreign keys and deletion policies match business requirements.

## 5.4 Query Design

- Select only required columns.
- Avoid retrieving entire records unnecessarily.
- Prevent N+1 query problems.
- Use joins when appropriate.
- Use pagination for large datasets.
- Use database-side filtering and sorting.
- Use parameterized queries.
- Avoid loading entire tables into application memory.

Choose pagination based on the use case:

- Offset pagination for smaller datasets and page-number navigation.
- Cursor pagination for large datasets and continuously changing data.

Always define deterministic ordering when paginating.

## 5.5 Transactions

Use transactions when multiple operations must succeed or fail together.

Examples:

- Creating a user and related profile.
- Creating an organization and its owner membership.
- Transferring ownership.
- Updating related records.
- Processing financial or quota-related operations.

Important:

- Keep transactions short.
- Avoid external HTTP requests inside database transactions.
- Use appropriate isolation levels.
- Handle transaction failures.
- Consider locking and concurrency when necessary.

## 5.6 Database Migrations

- Use Drizzle Kit for schema migrations.
- Keep migrations version-controlled.
- Never rely on production schema push as a replacement for controlled migrations.
- Review generated SQL before deployment.
- Make destructive migrations explicit.
- Consider backward compatibility.
- Separate schema changes from data migrations when appropriate.

Typical workflow:

```bash
npx drizzle-kit generate
npx drizzle-kit migrate
```

Never modify an existing production database schema without considering existing data and application compatibility.

## 5.7 Performance and Indexing

Analyze queries before adding indexes.

Consider:

- B-tree indexes.
- Composite indexes.
- Partial indexes.
- Unique indexes.
- GIN indexes for JSONB and suitable search workloads.
- PostgreSQL query plans.
- Connection limits.
- Connection pooling.

Use EXPLAIN ANALYZE when investigating expensive queries.

Do not add indexes indiscriminately because indexes also increase storage and write costs.

---

# 6. ImageKit Image Storage

Use ImageKit for uploaded images rather than storing files directly in PostgreSQL.

## 6.1 Architecture

Use the official ImageKit Node.js SDK in a server-only module. The legacy `imagekit` package and the newer `@imagekit/nodejs` package have different APIs, so confirm which one is installed and read its documentation before writing code.

```bash
npm install @imagekit/nodejs   # or: npm install imagekit
```

Required environment variables:

```env
IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=
```

The public key and URL endpoint may be sent to the browser. The private key must never reach the client and must never be prefixed with `NEXT_PUBLIC_`.

## 6.2 Upload Architecture

The browser uploads directly to ImageKit using short-lived authentication parameters generated by the server.

```text
Client
  |
  v
Request upload auth  (POST /api/reports/:id/photos/upload-url)
  |
  v
Authenticate user, check report ownership and district scope
  |
  v
Check the report has fewer than the maximum number of photos
  |
  v
Generate auth params (token, expire, signature) with the ImageKit SDK
  |
  v
Return { token, expire, signature, publicKey, urlEndpoint, folder }
  |
  v
Client uploads directly to ImageKit  (response contains fileId, filePath, size)
  |
  v
Client sends only the fileId  (POST /api/reports/:id/photos)
  |
  v
Server reads the file's details from ImageKit and verifies size, type and folder
  |
  v
Save metadata in PostgreSQL
```

The application server does not proxy image bytes.

Important: the auth parameters do not bind the file size, type or folder, so the server cannot enforce those limits before the upload. Request a per-report folder and use ImageKit's upload checks where the installed version supports them, but always verify after the upload, and never trust values the client reports.

## 6.3 Storage Security

- Validate size and MIME type in the browser for a fast error, and verify them again on the server using ImageKit's file-details API. Reject JPEG/PNG mismatches and oversized files.
- Accept only the `fileId` from the client. Read size, type and path from ImageKit, not from the request body.
- Confirm the file path starts with the expected folder (`/reports/<reportId>/`) so a user cannot attach a file uploaded for another report.
- Use unique file names so uploads cannot overwrite each other.
- Enforce ownership and district scope on both the upload-auth route and the save route.
- Enforce the photo count limit before issuing auth parameters and again when saving.
- Issue auth parameters with a short expiry.
- Decide whether report photos are private. Farmers' fields and locations are personal data, so prefer private files and short-lived signed URLs for report photos; public delivery suits only reference photos (crops and diseases).
- Never expose the private key.
- Consider malware scanning for untrusted uploads.

## 6.4 Metadata

Store file metadata in PostgreSQL. For report photos:

```text
report_photos
 ├── id
 ├── reportId
 ├── storageKey   (ImageKit filePath)
 ├── fileId       (ImageKit fileId, needed for deletion)
 ├── mimeType
 ├── fileSizeKb
 ├── caption
 └── uploadedAt
```

Store the `fileId` and `filePath` rather than depending on a full URL as the identifier.

## 6.5 Deletion and Consistency

ImageKit and PostgreSQL cannot participate in a single atomic transaction.

On deletion:

1. Authorise the request and load the row.
2. Delete the file from ImageKit by `fileId`. Treat "not found" as success so the operation is idempotent.
3. Delete the database row.
4. If step 2 fails, keep the row and let the caller retry.

An upload can also succeed without the save call ever arriving, which leaves an orphaned file. Run a periodic cleanup job that lists files in the reports folder and removes those with no matching `report_photos.file_id`.

Never call ImageKit inside a database transaction.

## 6.6 Storage Abstraction

Keep storage operations behind a service interface.

```typescript
interface StorageService {
  createUploadAuth(input: UploadAuthInput): Promise<UploadAuth>;
  getFileDetails(fileId: string): Promise<StoredFile>;
  createDownloadUrl(key: string, options?: { expiresInSeconds?: number }): Promise<string>;
  deleteObject(fileId: string): Promise<void>;
}
```

Provide an ImageKit driver for production and a local filesystem driver (`STORAGE_DRIVER=local`) for development. The local driver should return the same shapes, including a generated `fileId`, so the services and the frontend behave the same in both modes.

Avoid coupling business services directly to the ImageKit SDK.

---

# 7. Twilio Integration

Use Twilio for communication workflows such as:

- SMS notifications
- OTP verification
- Phone number verification
- WhatsApp messaging when enabled
- Automated notifications

## 7.1 Architecture

Keep Twilio integration isolated.

Recommended structure:

```text
lib/integrations/twilio/
├── client.ts
├── sms.service.ts
├── otp.service.ts
├── webhook.service.ts
└── types.ts
```

Keep credentials server-side:

```env
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
TWILIO_VERIFY_SERVICE_SID=
```

Use the official Twilio SDK where appropriate.

## 7.2 Messaging Workflow

Recommended flow:

```text
Business Operation
       |
       v
Create Notification Job
       |
       v
Validate Recipient
       |
       v
Send Through Twilio
       |
       v
Record Message SID
       |
       v
Process Delivery Webhook
       |
       v
Update Delivery Status
```

Do not make every business request wait for a non-critical SMS delivery.

Prefer background processing for notifications.

## 7.3 OTP and Phone Verification

Prefer Twilio Verify for OTP workflows.

- Use short expiration windows.
- Apply request rate limits.
- Limit verification attempts.
- Prevent OTP enumeration.
- Prevent brute-force attacks.
- Do not store plaintext OTP values.
- Never log OTP values.
- Bind verification to the intended user and phone number.
- Enforce cooldowns and resend restrictions.

Do not implement a custom OTP system unless there is a specific requirement that Twilio Verify cannot satisfy.

## 7.4 Webhooks

Validate Twilio webhook signatures using the official validation mechanisms.

Never trust webhook payloads without signature verification.

Webhook requirements:

- Verify request signatures.
- Validate required fields.
- Process events idempotently.
- Store relevant provider identifiers.
- Handle duplicate callbacks.
- Return appropriate HTTP responses.
- Avoid exposing internal error information.

## 7.5 Delivery Status

Maintain message states where required:

```text
QUEUED
SENDING
SENT
DELIVERED
FAILED
UNDELIVERED
```

Account for asynchronous delivery updates.

Do not assume that an accepted message request means the recipient received the message.

---

# 8. Cron Jobs and Background Processing

Use scheduled jobs for recurring backend tasks.

Typical use cases:

- Expired session or token cleanup.
- Subscription checks.
- Scheduled notifications.
- Reminder delivery.
- Database cleanup.
- File cleanup.
- Periodic synchronization.
- Retry processing.
- Report generation.

## 8.1 Scheduling Architecture

For simple scheduled tasks, use Vercel Cron when deployed on Vercel.

For other hosting environments, use the platform's scheduler or a dedicated scheduling service.

Do not assume Next.js itself provides a persistent cron daemon.

Example structure:

```text
lib/jobs/
├── definitions/
│   ├── cleanup-expired-files.ts
│   ├── send-reminders.ts
│   └── retry-notifications.ts
│
├── handlers/
│   └── process-notifications.ts
│
└── scheduler/
    └── job-registry.ts

app/api/cron/
├── cleanup/route.ts
├── reminders/route.ts
└── notifications/route.ts
```

## 8.2 Cron Security

Every externally accessible cron endpoint must be protected.

- Use a strong secret.
- Validate authorization before executing a job.
- Never expose the cron secret to the client.
- Avoid publicly accessible unprotected job endpoints.
- Restrict job execution to intended HTTP methods.
- Log execution results.

Example:

```typescript
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return NextResponse.json(
      { error: "Cron configuration missing" },
      { status: 500 }
    );
  }

  const authorization = request.headers.get("authorization");
  const expected = `Bearer ${secret}`;

  if (
    !authorization ||
    Buffer.byteLength(authorization) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(
      Buffer.from(authorization),
      Buffer.from(expected)
    )
  ) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  // Execute scheduled operation.

  return NextResponse.json({ success: true });
}
```

Adapt runtime and request handling to the deployment environment.

## 8.3 Idempotency

Cron jobs may execute more than once.

Every job that changes persistent data must be designed to handle duplicate execution safely.

Use:

- Unique constraints.
- Idempotency keys.
- Atomic status transitions.
- Conditional updates.
- Database locking where necessary.
- Execution records.

Never assume a scheduled job runs exactly once.

## 8.4 Job Execution Tracking

For important scheduled jobs, maintain a job execution table.

Example:

```text
job_executions
 ├── id
 ├── jobName
 ├── status
 ├── startedAt
 ├── completedAt
 ├── attempts
 ├── error
 └── createdAt
```

Track:

- Execution status.
- Execution duration.
- Failure reason.
- Retry attempts.
- Last successful execution.

## 8.5 Background Jobs vs Cron

Understand the difference:

**Cron**
- Determines when work should begin.
- Runs recurring operations.
- Triggers scheduled tasks.

**Background job**
- Represents a unit of work.
- Can be retried.
- Can be delayed.
- Can be processed asynchronously.

For complex workflows, use a persistent queue or job-processing platform instead of implementing a queue using only a cron endpoint.

Do not use in-memory queues, setTimeout, or unawaited promises for production background processing in serverless environments.

---

# 9. API Design

Use Next.js Route Handlers for HTTP endpoints.

Follow REST principles where appropriate.

Example:

```text
GET    /api/users
GET    /api/users/:id
POST   /api/users
PATCH  /api/users/:id
DELETE /api/users/:id
```

## API Rules

- Use appropriate HTTP methods.
- Return meaningful status codes.
- Validate request bodies, query parameters, and path parameters.
- Authenticate protected endpoints.
- Authorize every sensitive operation.
- Use consistent response structures.
- Avoid exposing internal database models directly.
- Implement pagination.
- Support filtering and sorting safely.
- Handle duplicate submissions where relevant.

Use Zod for validation.

Example:

```typescript
import { z } from "zod";

export const createUserSchema = z.object({
  username: z.string().min(3).max(30),
  email: z.email(),
});

export type CreateUserInput = z.infer<
  typeof createUserSchema
>;
```

Adapt syntax to the installed Zod version.

Do not accept arbitrary database column names or SQL fragments from client input.

---

# 10. Validation and Type Safety

- Use strict TypeScript.
- Prefer inferred types.
- Use Zod for runtime validation.
- Reuse schemas when appropriate.
- Avoid duplicate validation logic.
- Validate all external input.
- Validate environment variables at application startup.
- Avoid unnecessary type assertions.
- Avoid `any`.
- Define explicit integration contracts.

Remember that TypeScript types do not validate incoming HTTP requests at runtime.

---

# 11. Security Standards

Security is mandatory, not optional.

## Authentication and Authorization

- Verify authenticated sessions server-side.
- Enforce permissions server-side.
- Check resource ownership.
- Prevent IDOR vulnerabilities.
- Enforce tenant boundaries.

## Database

- Use parameterized queries.
- Apply database constraints.
- Avoid leaking sensitive columns.
- Protect database credentials.
- Use least-privilege database credentials where possible.

## External Services

- Keep provider credentials server-side.
- Validate incoming webhooks.
- Use secure presigned URLs.
- Rotate credentials when necessary.
- Apply rate limits.

## API

- Validate every incoming request.
- Protect sensitive endpoints.
- Avoid mass assignment.
- Limit request payload sizes.
- Return safe error messages.
- Avoid exposing stack traces.

## Environment Variables

Example:

```env
DATABASE_URL=

BETTER_AUTH_SECRET=
BETTER_AUTH_URL=

IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=

TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=

CRON_SECRET=
```

Validate required environment variables at startup.

Never prefix server secrets with NEXT_PUBLIC_.

---

# 12. Reliability and Error Handling

Design systems to handle failures.

Consider:

- Database connection failures.
- Transaction failures.
- External API timeouts.
- Rate limits.
- Webhook retries.
- Duplicate requests.
- Partial failures.
- Storage inconsistencies.
- Scheduled job failures.

Use:

- Explicit error classes.
- Centralized error handling.
- Structured logs.
- Retry with exponential backoff where appropriate.
- Idempotency.
- Timeouts.
- Circuit breakers where justified.

Do not retry permanent failures indefinitely.

Do not silently swallow exceptions.

Never perform irreversible external operations inside database transactions.

---

# 13. Observability

Use structured logging.

Capture:

- Request identifiers.
- Job execution identifiers.
- Relevant resource IDs.
- Error classifications.
- Execution durations.
- External provider response identifiers.

Never log:

- Passwords.
- Session tokens.
- API secrets.
- OTP values.
- Sensitive personal data.
- Full authorization headers.

Monitor:

- Database query performance.
- API latency.
- Failed authentication attempts.
- Twilio delivery failures.
- ImageKit upload verification and deletion failures.
- Cron execution failures.
- Background queue health.

Use appropriate monitoring tools for the deployment environment.

---

# 14. Testing Strategy

Use a layered testing strategy.

## Unit Tests

Test:

- Business services.
- Validation schemas.
- Authorization logic.
- Utility functions.
- Job handlers.
- Integration wrappers with mocked providers.

## Integration Tests

Test:

- Database repositories.
- Drizzle queries.
- Transactions.
- Better Auth session flows.
- Storage workflows.
- Webhook validation.

## End-to-End Tests

Test critical workflows:

- Registration and login.
- Permission enforcement.
- Resource creation.
- File upload and download.
- Phone verification.
- Webhook processing.
- Scheduled job execution.

Do not rely exclusively on mocked database tests for critical database behavior.

---

# 15. Development Workflow

Before implementing a backend task:

1. Inspect the project structure.
2. Read package.json.
3. Identify installed library versions.
4. Inspect database schemas and relations.
5. Understand the authentication configuration.
6. Locate existing services and repositories.
7. Review relevant environment variables.
8. Understand external service integrations.
9. Identify security and consistency requirements.
10. Plan the smallest maintainable implementation.

During implementation:

1. Follow existing architecture.
2. Validate all external input.
3. Authenticate and authorize protected operations.
4. Keep business logic separate from transport logic.
5. Use appropriate database transactions.
6. Handle external service failures.
7. Make asynchronous operations reliable.
8. Preserve existing functionality.

After implementation:

1. Run TypeScript checks.
2. Run linting.
3. Run relevant tests.
4. Verify database migrations.
5. Check authorization boundaries.
6. Check error handling.
7. Verify external integration behavior.
8. Report unresolved issues.

---

# 16. Important Engineering Rules

These rules take precedence over convenience.

1. Never trust the client.
2. Never expose server credentials.
3. Never bypass authorization for convenience.
4. Never perform unvalidated database operations.
5. Never assume scheduled jobs execute exactly once.
6. Never assume external API requests succeed.
7. Never use an in-memory queue for durable production jobs.
8. Never store large uploaded files directly in PostgreSQL without a specific reason.
9. Never couple business logic directly to third-party SDKs.
10. Never modify production schemas without considering migration safety.
11. Never create duplicate authentication or user identity systems unnecessarily.
12. Never add architectural complexity without a real requirement.
13. Never assume APIs behave identically across package versions.
14. Never execute untrusted webhook payloads without verification.
15. Never allow one tenant to access another tenant's resources.

---

# 17. Official Documentation

Use official documentation as the primary reference.

- Next.js: https://nextjs.org/docs
- Better Auth: https://www.better-auth.com/docs
- Drizzle ORM: https://orm.drizzle.team/docs/overview
- PostgreSQL: https://www.postgresql.org/docs/
- Neon: https://neon.com/docs
- Imagekit: https://imagekit.io/docs/integration/nextjs
- Twilio: https://www.twilio.com/docs
- Vercel Cron: https://vercel.com/docs/cron-jobs
- Zod: https://zod.dev

Always verify APIs and configuration against the installed versions and current official documentation.

---

# Final Objective

Build production-ready backend systems using Next.js, Better Auth, Drizzle ORM, PostgreSQL, ImageKit, Twilio, and reliable scheduled/background processing.

Prioritize:

- Security
- Data integrity
- Scalability
- Maintainability
- Type safety
- Reliability
- Clear separation of responsibilities

The objective is not merely to make an endpoint work. It is to build a backend that remains secure, predictable, and maintainable as the application grows.
