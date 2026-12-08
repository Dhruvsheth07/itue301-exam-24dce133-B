# MediSlot — Clinic Appointment Booking System

A full-stack multi-speciality clinic appointment booking platform built for **ITUE301 - Advanced Web Development Frameworks** (Open-Book Practical Examination, Set B).

## Student Information

- **Name:** Dhruv Sheth
- **University:** Charotar University of Science and Technology (CHARUSAT)
- **Institute:** Chandubhai S. Patel Institute of Technology (CSPIT)
- **Department:** Information Technology
- **Semester:** 5
- **Roll Number:** 24DCE133
- **Batch:** B

## Tech Stack

- **Frontend:** React, Vite, React Router DOM, Axios, React Context API, CSS
- **Backend:** Node.js, Express.js, Mongoose, MongoDB, bcrypt, jsonwebtoken, dotenv, cors, node-cache, Node.js EventEmitter

## Project Structure

```text
itue301-exam-24dce133-B/
├── frontend/       # React + Vite client application
├── backend/        # Node.js + Express + Mongoose REST API
├── screenshots/    # Application verification screenshots
├── .gitignore
└── README.md
```

## Setup Instructions

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Lazy Loading Performance Measurement

Measured using `npm run build` (`vite build`) in `frontend/`:

| Build Configuration | Main JS Bundle Size | Separate `DoctorPanel` Chunk |
| --- | --- | --- |
| Before lazy loading (eager import) | `252.91 kB` (gzip: `83.23 kB`) | None (bundled into main JS) |
| After lazy loading (`React.lazy` + `Suspense`) | `250.67 kB` (gzip: `83.14 kB`) | `DoctorPanel-wN1sBYoM.js` (`3.72 kB`, gzip: `1.31 kB`) |

## Screenshot Verification Checklist

1. **Build output (`DoctorPanel` separate chunk):** Run `cd frontend && npm run build` and capture the terminal output showing `dist/assets/DoctorPanel-*.js` emitted separately from `dist/assets/index-*.js`.
2. **Chrome DevTools Slow 3G:** Open Chrome DevTools -> **Network** tab -> set throttling to **Slow 3G** -> refresh the app on `/book` or `/my-appointments`.
3. **On-demand chunk loading:** Confirm `DoctorPanel-*.js` is **not** downloaded for patient routes (`/book`, `/my-appointments`), and is fetched (with the `Loading doctor tools…` fallback shown during Slow 3G) only when a `doctor` user navigates to `/doctor`.

## REST API Architecture & Richardson Maturity Model

**Richardson Maturity Model Level:** **Level 2**

The MediSlot REST API reaches Level 2 by exposing distinct resource-oriented URIs (`/api/v1/auth`, `/api/v1/doctors`, `/api/v1/appointments`) with standard HTTP methods (`GET`, `POST`, `PATCH`) for every operation. It also uses accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`) across success and error states, stopping short of Level 3 because responses do not embed HATEOAS hypermedia controls.

## MongoDB Schema Design & Business Rules

- **Database:** `medislot`
- **Collections:** `User`, `Doctor`, `Appointment` (explicitly named, `timestamps: true` on all schemas)
- **Indexes on `Appointment`:**
  - `{ doctorId: 1, date: 1, timeSlot: 1 }` for slot conflict lookups
  - `{ patientId: 1, date: -1 }` for patient appointment history sorting
- **Validation & Business Rules:**
  - `User` enforces unique lowercase `email`, `select: false` on `password`, 10-digit `phone`, and role enum (`patient`, `doctor`, `admin`; default `patient`).
  - `Doctor` enforces `consultationFee` bounds (`100` to `5000`) and `isAvailable` boolean flag.
  - `Appointment` stores dates at midnight UTC (`T00:00:00.000Z`), validates doctor availability (`400`), checks slot conflicts ignoring `cancelled` appointments (`409`), computes fee server-side (`80%` rounded to nearest rupee for `video`), enforces cancellation only on `booked` visits, and allows only sequential transitions (`booked -> checked-in -> in-consultation -> completed`).
  - Database error mapping handles `ValidationError` (`400`), duplicate key `11000` (`409`), and `CastError` (`400`) without exposing raw Mongoose errors or stack traces.

### Seeding Doctors

```bash
cd backend
node seed/seedDoctors.js
```

## Caching Performance Evidence (`node-cache`, TTL = 60s, Key = `doctors:all`)

Measured on `GET /api/v1/doctors` against the local Express + MongoDB (`medislot`) server:

| Request | 1 | 2 | 3 | Average |
| --- | --- | --- | --- | --- |
| MISS | 6.64 ms | 4.23 ms | 3.77 ms | 4.88 ms |
| HIT | 2.02 ms | 1.92 ms | 1.91 ms | 1.95 ms |

Cache `HIT` responses are roughly 60% faster on average (`1.95 ms` vs `4.88 ms`) because they return the serialized doctor directory directly from in-memory `node-cache` without round-tripping to MongoDB.

## Asynchronous Event Processing & Evidence

- **Event Emitter:** `backend/events/appointmentEvents.js` exports a shared `AppointmentEventEmitter` instance; `backend/listeners/reminderListener.js` registers a single `appointment-booked` listener at startup (`server.js`) that logs `[REMINDER] start` and `[REMINDER] done` around a non-blocking 2-second simulated SMS delay while catching errors safely.
- **Observed Non-Blocking Log Sequence (`POST /api/v1/appointments`, HTTP `201` returned in `44.92 ms`):**
  ```text
  [2026-12-08T08:49:20.222Z] [REMINDER] start | appointmentNo=MS-2026-C3B11E doctor=Dr. Aarav Mehta date=2026-12-29 slot=11:30
  [POST] [/api/v1/appointments] [201] [19 ms]
  [2026-12-08T08:49:22.226Z] [REMINDER] done | appointmentNo=MS-2026-C3B11E doctor=Dr. Aarav Mehta
  ```
- **Observed Cache Headers & Invalidation:** `GET /api/v1/doctors` returned `X-Cache: MISS` on cold fetch, `X-Cache: HIT` on subsequent requests, and `X-Cache: MISS` immediately after `PATCH /api/v1/doctors/:id` invalidated `doctors:all`; booked appointments were verified directly in the MongoDB `Appointment` collection.

## Horizontal Scaling Analysis (Three Backend Instances Behind a Load Balancer)

In a stateless backend architecture scaled to three Express instances behind a load balancer, process-local state breaks consistency: invalidating `node-cache` on one instance after `PATCH /api/v1/doctors/:id` leaves stale `doctors:all` entries on the other two instances.
Similarly, Node.js `EventEmitter` operates strictly inside a single process memory space, so `appointment-booked` events are neither shared across instances nor durable if a worker instance restarts before the reminder completes.
Furthermore, concurrent `POST /api/v1/appointments` requests hitting different instances can both read an unoccupied slot before either commits, causing simultaneous double-booking of the same doctor slot.
To preserve stateless horizontal scalability, replace `node-cache` with a centralized **Redis** cache, move background reminders to a shared **message broker/queue** (such as Redis/BullMQ or RabbitMQ), and enforce slot exclusivity in **MongoDB** using atomic operations/transactions alongside a partial unique index on `{ doctorId: 1, date: 1, timeSlot: 1 }` excluding `cancelled` appointments.

## Admin Panel & Doctor Availability Management

### Additional Database Fields (3 Collections Preserved)

- **`Doctor`:** Added required unique indexed `userId` (referencing `User`), `unavailableDates` (`[Date]` stored at UTC midnight), `unavailableLeaveNotes`, and `isActive` flag.
- **`User`:** Added `isActive` flag to support safe account deactivation without losing historical appointments.
- **Migration & Admin Seeding:**
  ```bash
  cd backend
  node seed/migrateDoctors.js
  node seed/seedAdmin.js admin@medislot.com <your-admin-password>
  ```

### Admin & Doctor Availability Endpoints

- **Admin (`authGuard`, `authorize('admin')`):**
  - `GET /api/v1/admin/stats` — clinic overview statistics and recent appointments
  - `POST /api/v1/admin/doctors` — atomically creates doctor `User` + linked `Doctor` profile (with replica-set transaction support or standalone compensating rollback)
  - `GET /api/v1/admin/doctors` — list doctors with linked account info, search, filters, and optional pagination
  - `GET /api/v1/admin/doctors/:id` — get specific doctor profile
  - `PATCH /api/v1/admin/doctors/:id` — update doctor details, fee, availability, and active status
  - `DELETE /api/v1/admin/doctors/:id` — safely deactivate doctor account without deleting appointment history
- **Doctor Self-Management (`authGuard`, `authorize('doctor')`):**
  - `GET /api/v1/doctors/me` — logged-in doctor's linked profile
  - `GET /api/v1/doctors/me/appointments` — logged-in doctor's appointments and summary counts
  - `GET /api/v1/doctors/me/availability` — global availability & marked leave dates
  - `PATCH /api/v1/doctors/me/availability` — update global availability
  - `POST /api/v1/doctors/me/unavailable-dates` — mark specific UTC date unavailable (warns if active appointments exist on that date without silently cancelling them)
  - `DELETE /api/v1/doctors/me/unavailable-dates/:date` — restore availability for a specific date

### Frontend Routes & Role Redirects

- `/` (`LoginPage`) — redirects after login: `patient` -> `/my-appointments`, `doctor` -> `/doctor`, `admin` -> `/admin`
- `/book` (`BookAppointmentPage`) — disables globally unavailable doctors and warns/blocks booking on marked leave dates
- `/my-appointments` (`MyAppointmentsPage`) — patient appointment dashboard
- `/doctor` (`DoctorPanel`, lazy-loaded, `doctor`-only) — overview, assigned appointments with sequential updates, global toggle, and leave date manager
- `/admin`, `/admin/doctors`, `/admin/doctors/create`, `/admin/doctors/:id/edit` (lazy-loaded, `admin`-only via `AdminProtectedRoute`)
