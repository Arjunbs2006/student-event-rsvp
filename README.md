# Ventryx — Venue • Entry • Matrix
> **Campus Event RSVP, Role-Based Auth & Cryptographic Digital Pass Platform**

**Ventryx** replaces manual spreadsheets and forgeable tickets with institutional Email OTP verification, capacity locks, airline-style digital boarding passes, role-protected mobile gate scanners ("The 2-Second Rule"), and real-time occupancy analytics.

---

## 🏛️ Three-Tier System Architecture

```
+-----------------------------------------------------------------------------------------+
|                                  CLIENT TIER (React)                                    |
|  - Student RSVP Portal: Live Seat Gauge, Auto-Caps Roll Input, Inline 6-Digit Email OTP |
|  - Digital Boarding Pass: 240px Black-on-White QR + 4-Module Quiet Zone + PNG Download  |
|  - Volunteer Gate Matrix (VOLUNTEER/ADMIN): Html5Qrcode, 2s Overlays, Haptic Feedback   |
|  - Admin Command Center (ADMIN): Live Fill %, Checkpoint Logs, Staff Provisioning       |
+-----------------------------------------------------------------------------------------+
                                             ▲
                               HTTP / JSON + Bearer JWT RBAC
                                             ▼
+-----------------------------------------------------------------------------------------+
|                              BACKEND API TIER (Express)                                 |
|  - Unified Node.js + Express Server (Port 5000 / Railway $PORT)                         |
|  - Hybrid Auth Controller: scrypt Passwords + Session JWT + 6-Digit Email OTP (5m TTL)  |
|  - Cryptographic Pass Controller: Distinct HMAC-SHA256 EVENT_PASS JWT & QR Generator    |
|  - Capacity Lock & Automated Waitlist Seat Promotion Engine                             |
+-----------------------------------------------------------------------------------------+
                                             ▲
                               Mongoose ODM / Resilient Adapter
                                             ▼
+-----------------------------------------------------------------------------------------+
|                                  DATA PERSISTENCE                                       |
|  - MongoDB Cluster (MONGO_URI) with compound unique index on (eventId + rollNumber)     |
|  - Users Collection (ADMIN / VOLUNTEER / STUDENT) & Registrations Collection            |
|  - Zero-dependency local JSON adapter fallback for instant local testing                |
+-----------------------------------------------------------------------------------------+
```

---

## 🔐 Hybrid Authentication & RBAC Security

Ventryx isolates **Authentication Tokens** (`type: AUTH_SESSION`) from **Digital Entry Pass QR Tokens** (`type: EVENT_PASS`) using separate secrets (`AUTH_JWT_SECRET` and `JWT_SECRET`):

| Role | Authentication Method | Authorized Capabilities |
|---|---|---|
| **STUDENT** | Email + Password OR 6-Digit Email OTP | Verify college email, issue pass, view/download own pass, cancel own RSVP |
| **VOLUNTEER** | Staff Login (Password hashed via `crypto.scrypt`) | Unlock camera Gate Scanner, verify QR/fallback hashes, record checkpoint scans |
| **ADMIN** | Organizer Login (`crypto.scrypt` + JWT) | Full Analytics Dashboard, attendee registry, cancellations, demo reset, staff provisioning |

### Default Demo Accounts (Local / Initial Seed)
- **Admin Organizer**: `admin@ventryx.edu` / `Admin@2026`
- **Gate Volunteer**: `volunteer@ventryx.edu` / `Gate@2026`
- **Sample Student**: `aarav.sharma@college.edu` / `Student@2026`

> ⚠️ **Production Note:** Override `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `VOLUNTEER_EMAIL`, `VOLUNTEER_PASSWORD`, `JWT_SECRET`, and `AUTH_JWT_SECRET` in Railway Environment Variables before live events.

---

## ☁️ Deploying Ventryx on Railway (Recommended for HTTPS Camera Scanning)

Modern mobile browsers (Android Chrome & iOS Safari) block webcam access (`getUserMedia`) on non-HTTPS origins. Railway provides automatic HTTPS so gate volunteers can scan passes on any smartphone.

1. **Create a Railway Project** $\rightarrow$ **Deploy from GitHub Repo** (`Arjunbs2006/student-event-rsvp`).
2. Railway automatically reads [`railway.json`](railway.json) and executes:
   - **Build**: `npm install --prefix backend && npm install --prefix frontend && npm run build --prefix frontend`
   - **Start**: `node backend/server.js`
   - **Healthcheck**: `/api/health`
3. **Add a Persistent Database**:
   - In your Railway project, click **+ New** $\rightarrow$ **Database** $\rightarrow$ **MongoDB** (or paste a MongoDB Atlas URI).
   - Set `MONGO_URI` in Railway Service **Variables**.
4. **Configure Required Railway Variables** (see [`backend/.env.example`](backend/.env.example)):
   - `JWT_SECRET` (random 64-char secret)
   - `AUTH_JWT_SECRET` (different random 64-char secret)
   - `MONGO_URI`
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `VOLUNTEER_EMAIL`, `VOLUNTEER_PASSWORD`
   - *(Optional)* `SMTP_ENABLED=true`, `EMAIL_USER`, `EMAIL_APP_PASSWORD` for real OTP & QR pass emails.

---

## 💻 Local Development Setup

```bash
# 1. Install dependencies & build frontend
npm run build

# 2. Start unified server (serves API + built frontend at http://localhost:5000)
npm start
```

Or run backend and Vite dev server separately with hot reload:
```bash
# Terminal 1 (Port 5000)
npm run backend

# Terminal 2 (Port 3000)
npm run client
```

---

## 📡 API Endpoints

### Auth & Identity
- `POST /api/auth/register` — Create Student account
- `POST /api/auth/login` — Sign in (`STUDENT`, `VOLUNTEER`, or `ADMIN`)
- `POST /api/auth/otp/send` — Send 6-digit institutional email OTP (5-min TTL)
- `POST /api/auth/otp/verify` — Verify 6-digit OTP and issue session + OTP token
- `GET /api/auth/me` — Fetch current authenticated profile
- `GET /api/auth/users` — List accounts (`ADMIN`)
- `POST /api/auth/staff` — Provision `VOLUNTEER` or `ADMIN` account (`ADMIN`)

### Passes & Gate Matrix
- `GET /api/events/:eventId/stats` — Live seat capacity & breakdown (staff receives recent check-in activity feed)
- `POST /api/tickets/rsvp` — Issue cryptographic QR pass (requires verified OTP token or authenticated user)
- `GET /api/tickets/my-pass` — Retrieve logged-in student's pass
- `GET /api/tickets/lookup` — Lookup pass (Staff: any; Student: own only)
- `POST /api/tickets/check-in` — Gate scanner verification (`VOLUNTEER` or `ADMIN`)
- `GET /api/tickets/list` — Full attendee registry (`ADMIN`)
- `POST /api/tickets/cancel` — Cancel pass & promote first waitlisted student (`ADMIN` or owner)
- `POST /api/tickets/reset-demo` — Reset demo registrations (`ADMIN`)
