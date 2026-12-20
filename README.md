# CampusPool — Student Carpool / Ride Share Board

A full-stack student-focused carpooling web application that automatically matches verified college students travelling from the same or nearby neighbourhoods to similar destinations at similar times — helping students split fuel expenses, cut congestion, and commute smarter.

This repository also includes a companion standalone **C reference implementation** (`c-core/carpool.c`) demonstrating all functional requirements using structs, arrays, functions, pointers, string handling, file handling, conditionals, and loops.

---

## Features

1. **Student Registration** — Register with name, college Student ID, college name, phone number, and home neighbourhood. Generates a unique login **User ID** (e.g., `STU-1007`) and enforces uniqueness on Student ID and phone number.
2. **Student Login** — Authenticate using your unique registered User ID with HMAC-SHA256 signed session tokens. Quick demo accounts are available on the login screen.
3. **Ride Posting** — Drivers post rides with starting neighbourhood, destination, departure date & time, available seats (1–7), vehicle info, pickup note, and either fixed per-passenger fare or equal fuel-cost split.
4. **Ride Searching** — Filter rides by starting area, destination, travel date, preferred departure time, and maximum fare.
5. **Automatic Ride Matching** — Scores rides (0–100%) using neighbourhood adjacency, zone similarity, Haversine distance, and departure time window (`±120 min`), ranking the best matches with human-readable match badges and reason tags.
6. **Booking Management** — Passengers request seats (receiving unique `BKG-YYYY-NNNN` IDs). Drivers accept or reject requests, automatically updating available seats and revealing contact phone numbers only after confirmation.
7. **Cost Sharing Calculator** — Calculates per-passenger share, total pool, equal-split adjustments as passengers join, estimated solo cab fare savings, and approximate CO₂ reduced.
8. **Ride Management** — Drivers view passenger manifests, edit ride details (preventing reductions below accepted seats), mark rides complete, or cancel rides with automatic booking status updates.
9. **Booking History** — Categorized tabs for **Upcoming**, **Pending**, **Past Rides**, and **Cancelled** bookings across both driver and passenger roles.
10. **Student Verification** — Protects all carpool endpoints with verified-student middleware and displays a digital Verified Student Pass showing Student ID, College, User ID, and verification status.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, Lucide Icons
- **Backend:** Node.js, Express 4, HMAC-SHA256 signed tokens (`node:crypto`)
- **Storage:** Atomic JSON file persistence (`data/` — auto-created and seeded on first run)
- **Companion Core:** Standard C11 (`c-core/carpool.c`) with binary file storage

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (tested on Node 26)
- **npm** 9+
- *(Optional)* **GCC** to compile the companion C program

### Installation

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` and adjust values as needed:

```bash
cp .env.example .env
```

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | Express API & static server port | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |
| `DATA_DIR` | Directory for persistent JSON data files | `./data` |
| `SESSION_SECRET` | Secret key used to sign session tokens | *(ephemeral dev fallback)* |
| `CORS_ORIGIN` | Allowed frontend origins during development | `http://localhost:5173` |
| `MATCH_TIME_WINDOW_MINUTES` | Max departure time window for automatic matching | `120` |
| `MATCH_NEARBY_RADIUS_KM` | Radius threshold for nearby neighbourhood matching | `5.5` |
| `VITE_API_URL` | Optional API base URL override for Vite builds | *(empty = same origin)* |

> **Security Note:** Never commit `.env` or real secrets to Git. Runtime data files (`data/*.json`) are gitignored and automatically seeded on first launch.

### Running Locally

**Development (API + Vite HMR):**

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

**Production Build (single server):**

```bash
npm run build
npm start
```

Open `http://localhost:5000` in your browser.

---

## Demo Student Accounts

On first launch, CampusPool seeds realistic students, rides, and bookings. You can register a new student or sign in directly with any of these User IDs:

| User ID | Name | Neighbourhood | College |
| --- | --- | --- | --- |
| `STU-1001` | Aarav Sharma | Indiranagar | National Institute of Engineering & Tech |
| `STU-1002` | Meera Nair | Koramangala | City University School of Computing |
| `STU-1003` | Rohan Verma | Domlur | National Institute of Engineering & Tech |
| `STU-1004` | Ananya Iyer | HSR Layout | Institute of Design & Architecture |

---

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/locations` | Neighbourhoods, destinations & colleges directory |
| `GET` | `/api/stats` | Platform & authenticated user commute stats |
| `POST` | `/api/auth/register` | Register student & issue unique User ID + token |
| `POST` | `/api/auth/login` | Log in with unique User ID |
| `GET` | `/api/auth/me` | Verify active session & fetch profile |
| `PATCH` | `/api/auth/me` | Update phone or default neighbourhood |
| `GET` | `/api/rides` | Search & filter rides with optional match scoring |
| `GET` | `/api/rides/match` | Automatic ride matching ranked by score |
| `GET` | `/api/rides/mine` | Driver's posted rides & passenger requests |
| `POST` | `/api/rides` | Post a new ride |
| `PATCH` | `/api/rides/:rideId` | Update or complete a posted ride |
| `POST` | `/api/rides/:rideId/cancel` | Cancel a ride and cascade booking cancellations |
| `POST` | `/api/bookings` | Request seats on an active ride |
| `PATCH` | `/api/bookings/:bookingId/respond` | Accept or reject a pending request (driver) |
| `POST` | `/api/bookings/:bookingId/cancel` | Cancel booking & restore seats if confirmed |
| `GET` | `/api/bookings/history` | Upcoming, pending, past & cancelled bookings |

---

## Companion C Implementation

To compile and run the standalone C11 version implementing all requirements with structs, arrays, pointers, strings, and file persistence:

```bash
gcc -Wall -Wextra -std=c11 c-core/carpool.c -o c-core/carpool
./c-core/carpool
```

---

## Project Structure

```text
carpool-ride-share-board/
├── .env.example
├── .gitignore
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── index.html
├── server/
│   ├── index.js
│   ├── config.js
│   ├── auth.js
│   ├── store.js
│   ├── matching.js
│   ├── validation.js
│   └── routes/
│       ├── auth.js
│       ├── rides.js
│       ├── bookings.js
│       └── meta.js
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css
│   ├── api/client.js
│   ├── context/AuthContext.jsx
│   ├── utils/format.js
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── Toast.jsx
│   │   ├── RideCard.jsx
│   │   ├── RideModal.jsx
│   │   ├── BookingModal.jsx
│   │   ├── MatchBadge.jsx
│   │   ├── StatusBadge.jsx
│   │   └── EmptyState.jsx
│   └── pages/
│       ├── AuthPage.jsx
│       ├── BoardPage.jsx
│       ├── MyRidesPage.jsx
│       ├── HistoryPage.jsx
│       └── ProfilePage.jsx
└── c-core/
    └── carpool.c
```

---

## License

Built for academic & student mobility use.
