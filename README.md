# MediSlot Clinic Appointment Booking System (SET B)

**Student ID:** D25CE153  
**Batch:** D2  
**Course:** ITUE301 — Advanced Web Development Frameworks  

MediSlot is a full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, **MongoDB + Mongoose**, **JWT + bcrypt**, **node-cache**, and **Node.js EventEmitter**.

---

## Project Structure

- `/backend` — Express.js v1 REST API, Mongoose models (`User`, `Doctor`, `Appointment`), custom middleware pipeline, `node-cache`, and `EventEmitter` background reminder listener
- `/frontend` — React (Vite) SPA with React Router, `AuthContext`, `AppointmentCard`, protected routes, and lazy-loaded `DoctorPanel`
- `.env.example` — Environment variable template (never commit real `.env` files)

---

## MongoDB & Environment Setup

1. Ensure MongoDB is running locally (default `mongodb://127.0.0.1:27017`) or use a MongoDB Atlas connection string.
2. Create `backend/.env` using `backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_super_secret_jwt_key_here
   ```
3. Create `frontend/.env` using `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
4. Seed initial doctors (4 doctors, including 1 unavailable) and demo accounts:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   - Seeded Doctor login: `doctor@medislot.in` / `Doctor@123` (`role: 'doctor'`)
   - Seeded Patient login: `patient@medislot.in` / `Patient@123` (`role: 'patient'`)

---

## Running the Application

### Backend (`/backend`)
```bash
cd backend
npm install
npm start        # or: node server.js
```
The API runs at `http://localhost:5000/api/v1`.

### Frontend (`/frontend`)
```bash
cd frontend
npm install
npm run dev
```
For production build:
```bash
npm run build
```

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, `role` forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password, issue JWT (`id`, `role`, `1h` expiry) |
| `GET` | `/api/v1/doctors` | Public | List doctors with fees (`node-cache`, 60s TTL, `X-Cache` header) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Validate slot, check clash, compute fee, save & emit reminder |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient appointments sorted newest first |
| `GET` | `/api/v1/appointments` | Doctor | List all clinic appointments for the Doctor Panel |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel own `booked` appointment (`403` if non-owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status forward (`booked → checked-in → in-consultation → completed`) |

### Richardson Maturity Model Assessment

This API reaches **Level 2 (Resources + HTTP Verbs + HTTP Status Codes)** of the Richardson Maturity Model because endpoints expose resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`), operations use semantically appropriate HTTP methods (`GET`, `POST`, `PATCH`), and responses communicate outcomes with accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not implement HATEOAS hypermedia controls in response payloads, which would be required for Level 3.

---

## Task 2: Lazy Loading Bundle-Size Evidence

Measured with `npm run build` (`vite build`) in `/frontend` before and after switching `DoctorPanel` to `React.lazy(() => import('./pages/DoctorPanel'))` + `<Suspense>`:

| Build Configuration | Main JS Bundle File | Main JS Bundle Size | Lazy Chunk (`DoctorPanel`) |
| --- | --- | --- | --- |
| Before lazy loading (eager import) | `dist/assets/index-Dt1WKwg_.js` | `243.12 kB` (`81.08 kB` gzip) | None (bundled in main chunk) |
| After lazy loading (`React.lazy` + `Suspense`) | `dist/assets/index-WH9XmKP4.js` | `240.67 kB` (`80.84 kB` gzip) | `dist/assets/DoctorPanel-DshcRS-a.js` (`3.95 kB` / `1.40 kB` gzip) |

---

## Task 5(b): `GET /api/v1/doctors` Cache Response-Time Evidence

Measured across 3 `X-Cache: MISS` requests (initial fetch + after `PATCH /api/v1/doctors/:id` cache invalidations) and 3 subsequent `X-Cache: HIT` requests:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| Run 1 | 7.82 | 2.09 |
| Run 2 | 4.96 | 1.53 |
| Run 3 | 4.62 | 2.30 |
| **Average** | **5.80 ms** | **1.97 ms** |

**Interpretation:** Cache hits are roughly **2.9× faster** on average (`1.97 ms` vs `5.80 ms`) because `node-cache` serves the doctor list directly from Node.js in-memory RAM instead of executing a MongoDB query and network round-trip on every request.

---

## Task 5(d): Multi-Instance Scaling Analysis

Running 3 backend instances behind a load balancer breaks three in-process assumptions because each instance maintains isolated memory: (1) **`node-cache`** becomes inconsistent across instances when `PATCH /doctors/:id` invalidates only one instance's cache, so it should be replaced with a shared external **Redis** cache; (2) the in-process **`EventEmitter`** only executes reminders inside the handling instance and loses pending jobs on crash, so it should be replaced with a durable distributed queue like **BullMQ (Redis)** or **RabbitMQ**; and (3) the **`findOne` + `create` slot-clash check** creates a race condition across concurrent requests hitting different instances, which must be solved with a **MongoDB partial unique compound index** (`{ doctorId: 1, date: 1, timeSlot: 1 }` for `status: { $ne: 'cancelled' }`). Moving caching, background job queues, and uniqueness enforcement out of application memory satisfies **stateless service design**, allowing any instance behind the load balancer to handle any request identically.
