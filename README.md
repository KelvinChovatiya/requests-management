# Request Manager

A simple, full-stack Request Management application built with Next.js App Router, TypeScript, Tailwind CSS, and Zod.

Creators can create, submit, and cancel requests. Reviewers can view all requests and approve or reject submitted requests. All permissions, input validation, and status transitions are enforced on the server.

## Features

- **Role-based workflow** for `Creator` and `Reviewer` users
- **Create requests** with client-side and server-side Zod validation
- **Centralized status transitions** preventing invalid state changes
- **Status filtering** (`All`, `Draft`, `Submitted`, `Approved`, `Rejected`, `Cancelled`)
- **Request detail page** (`/requests/[id]`) with full metadata and available actions
- **Signed HttpOnly demo session cookie** (HMAC-SHA256) for switching between demo roles
- **Consistent JSON API responses** with structured error codes
- **Responsive layout** with desktop table and mobile card views

## Technology Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Validation:** Zod
- **Backend:** Next.js Route Handlers
- **Storage:** In-memory array persisted on `globalThis` (resets on server restart)

## Project Structure

```text
app/
  api/
    demo-role/route.ts                # GET/POST demo role session cookie
    requests/route.ts                 # GET list, POST create Draft request
    requests/[id]/route.ts            # GET single request
    requests/[id]/transition/route.ts # PATCH workflow transition
  requests/[id]/page.tsx              # Request detail page
  globals.css
  layout.tsx
  page.tsx                            # Main Requests page

components/
  Header.tsx                          # App title, current role, role switcher
  RequestDetailView.tsx               # Detail view and action buttons
  RequestForm.tsx                     # Create request form with inline errors
  RequestsWorkspace.tsx               # Main page state and API wiring
  RequestTable.tsx                    # Responsive table / mobile card list
  RoleSwitcher.tsx                    # Creator / Reviewer demo toggle
  StatusBadge.tsx                     # Subtle status badge

lib/
  api.ts                              # Shared error response and JSON parsing helpers
  auth.ts                             # HMAC-SHA256 signed HttpOnly cookie session
  permissions.ts                      # Role permission checks
  store.ts                            # In-memory store with demo seed data
  transitions.ts                      # Centralized status transition rules
  validation.ts                       # Zod schemas

tests/
  api-test.mjs                        # End-to-end API verification script

types/
  index.ts                            # Shared TypeScript interfaces and types
```

## Installation

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env.local` file in the project root (see `.env.example`):

   ```bash
   DEMO_SESSION_SECRET=your-random-secret-at-least-16-chars
   ```

   You can generate a strong secret with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `DEMO_SESSION_SECRET` | Yes | Secret string (minimum 16 characters) used to sign and verify the HttpOnly `demo_session` cookie using HMAC-SHA256. |

## Running Locally

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

For a production build:

```bash
npm run build
npm run start
```

## Demo Role Instructions

Use the **Creator / Reviewer** switcher in the header to test both roles:

- **Creator (`user-creator-1`):**
  - Can create new requests (always created as `Draft`).
  - Can submit `Draft` requests (`Draft → Submitted`).
  - Can cancel `Draft` or `Submitted` requests.
  - Can view only their own requests.
  - Cannot approve or reject requests.

- **Reviewer (`user-reviewer-1`):**
  - Can view all requests.
  - Can approve or reject `Submitted` requests.
  - Cannot create, submit, or cancel requests.

On first visit with no session cookie, the app automatically initializes a demo session as `Creator`.

## Status Workflow

Allowed transitions:

```text
Draft     → Submitted  (Creator: SUBMIT)
Draft     → Cancelled  (Creator: CANCEL)
Submitted → Approved   (Reviewer: APPROVE)
Submitted → Rejected   (Reviewer: REJECT)
Submitted → Cancelled  (Creator: CANCEL)
```

Terminal states (no further transitions allowed):

- `Approved`
- `Rejected`
- `Cancelled`

## API Endpoints

All responses use a consistent JSON envelope:

- Success: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details"?: ... } }`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/demo-role` | Returns the current authenticated demo user, or `null`. |
| `POST` | `/api/demo-role` | Body: `{ "role": "Creator" \| "Reviewer" }`. Sets a signed HttpOnly cookie. |
| `GET` | `/api/requests` | Returns requests visible to the current user. Supports optional `?status=Draft\|Submitted\|Approved\|Rejected\|Cancelled\|All`. |
| `POST` | `/api/requests` | Creator only. Validates `{ title, description }` with Zod, ignores any client-supplied `createdBy`/`status`/`role`, creates a `Draft` request, returns `201`. |
| `GET` | `/api/requests/[id]` | Returns a single request (`404` if missing, `403` if not permitted). |
| `PATCH` | `/api/requests/[id]/transition` | Body: `{ "action": "SUBMIT" \| "APPROVE" \| "REJECT" \| "CANCEL" }`. Validates role permission (`403`) and current state transition (`409`). |

### Error Codes

| Code | HTTP Status | Meaning |
| --- | --- | --- |
| `UNAUTHORIZED` | `401` | Missing, expired, or invalid session cookie |
| `FORBIDDEN` | `403` | Authenticated user lacks permission for the action |
| `VALIDATION_ERROR` | `400` | Zod validation failed |
| `INVALID_JSON` | `400` | Request body is not valid JSON |
| `NOT_FOUND` | `404` | Requested record does not exist |
| `INVALID_TRANSITION` | `409` | Action is not allowed from the current status |

## Assumptions and Design Decisions

- **Server-authoritative business logic:** Permissions (`lib/permissions.ts`) and transitions (`lib/transitions.ts`) are centralized and enforced on the backend. The UI only uses them to show or hide buttons.
- **No client-trusted identity fields:** `POST /api/requests` always sets `createdBy` from the verified cookie session and always forces initial status to `Draft`.
- **Pre-seeded demo records:** `lib/store.ts` seeds four sample requests (`Draft`, `Submitted`, `Approved`, `Rejected`) so both roles have realistic items to inspect immediately.
- **Request detail page:** Navigating to `/requests/[id]` gives each request a shareable URL with full description, timestamps, and role-appropriate actions.

## In-Memory Storage Limitations

- Data is stored in memory inside the Node.js process (`globalThis`).
- In development, `globalThis` preserves requests across Hot Module Replacement (HMR) reloads, but **all changes reset whenever the server restarts**.
- In serverless or multi-instance deployments, requests will not be shared across instances and may disappear between cold starts.
- Replace `lib/store.ts` with a real database (e.g., PostgreSQL, SQLite, or Prisma) for persistent production storage.

## Security Limitations of Demo Authentication

- `POST /api/demo-role` is **not production authentication**. Anyone can switch between `Creator` and `Reviewer` without a password or identity provider.
- The signed HttpOnly cookie prevents client-side JavaScript tampering and demonstrates server-verified session handling (`crypto.createHmac` + `crypto.timingSafeEqual`), but it is only suitable for local evaluation and demos.
- For production, replace demo role switching with a proper authentication provider (e.g., Auth.js, Clerk, or OIDC/OAuth) backed by persistent user records and CSRF protection.
- Note that cookies set `secure: true` in production (`NODE_ENV === "production"`), so running `npm run start` over plain `http://localhost` may prevent browsers or `curl` from sending the cookie unless accessed via HTTPS or localhost cookie handling.

## Testing

With the server running on `http://localhost:3000`:

```bash
node tests/api-test.mjs
```

You can also target a different port or URL:

```bash
BASE_URL=http://localhost:3001 node tests/api-test.mjs
```

The script verifies unauthenticated access, tampered cookies, Zod validation, malformed JSON, role-based access control, all valid transitions, terminal state protection, and missing request handling.


## Submission

- GitHub Repository: Request Manager - https://github.com/KelvinChovatiya/requests-management.git
- Live Deployment: https://requests-management-nu.vercel.app/
- Demo Video: [Watch Demo] - https://www.loom.com/share/4879e92abe8f47a1a2a537fea6f7bcad