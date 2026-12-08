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
