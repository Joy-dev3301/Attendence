# CivicShield — Road Hazard & Emergency Reporting System

A capstone web application for reporting road hazards/accidents, browsing an
emergency services directory, and sending emergency/SOS requests — with
role-based access for Citizens, Staff, and Admins, plus a guest-accessible
SOS flow that needs no login.

## Tech Stack
- **Frontend:** React (Vite), React Router, Axios, i18next (Bengali/English), Leaflet + OpenStreetMap
- **Backend:** Node.js, Express, MySQL (mysql2), JWT, Passport (Google OAuth 2.0), bcrypt, Multer
- **Database:** MySQL 8+, seeded with the real Bangladesh Division → District → Upazila → Union dataset

## Project Structure
```
emergency-reporting-app/
├── backend/            Express API (src/routes, controllers, services, models)
└── frontend/            React app (src/pages, components, api, context)
```

## 1. Prerequisites
- Node.js 18+
- A running MySQL (or MariaDB) server
- A Google Cloud project for OAuth (only needed for real Citizen Google login — see step 4)

## 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env     # then fill in DB_PASSWORD, JWT_SECRET, Google credentials
npm run migrate          # creates all tables (schema.sql)
npm run seed             # loads real location data, directory defaults, default admin
npm run dev               # starts the API on http://localhost:5000
```

**Default Admin login** (created by the seed script):
```
email: admin@civicshield.local
password: Admin@123   <-- change this after first login
```

## 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL should point at your backend, e.g. http://localhost:5000/api
npm run dev               # starts the app on http://localhost:5173
```

## 4. Setting up Google OAuth (for real Citizen login)
1. Go to [Google Cloud Console](https://console.cloud.google.com) → create a project
2. **APIs & Services → OAuth consent screen** → User Type: External → add yourself as a Test User
3. **APIs & Services → Credentials → Create Credentials → OAuth Client ID** → Application type: Web application
4. Authorized redirect URI: `http://localhost:5000/api/auth/google/callback`
5. Copy the **Client ID** and **Client Secret** into `backend/.env`:
   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```
Without real Google credentials, every other feature still works — only
"Continue with Google" will not. Staff/Admin login (email + password)
needs no Google setup at all.

## 5. Roles at a Glance
| Role | How they log in | Can do |
|---|---|---|
| Guest | — | View Safety Map, Directory, send SOS, track a request |
| Citizen | Google OAuth | Everything a Guest can, plus submit reports/requests, see "My Reports", get notifications |
| Staff | Email + password (created by Admin) | Handle reports/requests assigned to them |
| Admin | Email + password (seeded) | Everything — assign work, manage directory/staff, view analytics |

## 6. Useful Backend Scripts
```bash
npm run migrate   # applies every pending file in src/database/migrations/, in order, tracked in schema_migrations
npm run seed       # loads location + directory + admin seed data (idempotent via INSERT IGNORE)
npm run dev         # start with nodemon (auto-restart)
npm start           # start without nodemon
```
`npm run migrate` is always safe to re-run — it only applies migrations that
aren't already recorded in the `schema_migrations` table, so it works the
same whether you're setting up fresh or pulling in a new feature's migration
(e.g. `002_blood_donation.sql`) on top of an existing database.

## 7. Blood Donation Module
A peer-to-peer blood request system layered on top of the same location
hierarchy and role system:
- **Public feed** (`/blood`): blood group, urgency, hospital, zone — patient
  name/notes are never returned by this endpoint, not just hidden in the UI.
- **Donor contact is only shared after the requester selects that donor** —
  showing interest alone never reveals a phone number either way.
- **Dual confirmation**: both the donor and requester must confirm a
  donation before it counts; either side can raise a dispute instead, which
  goes to an Admin queue (`/blood/disputes`) to approve or reject.
- **Rewards**: +100 points for a donor's first-ever confirmed donation, +50
  for each after that, milestone badges at 5/10/20 donations (Bronze/
  Silver/Gold), and a redemption request flow Admin approves or rejects.
- **Staff** can view the public feed but has no write access to this module
  — it's intentionally peer-to-peer, not something Staff dispatches.

## 7. Notes for the Viva / Report
- **Architecture:** Layered (Presentation / Application / Data Access) — see the Architecture Document.
- **No paid services used:** Google OAuth (free), Leaflet + OpenStreetMap (free, no API key), MySQL (free).
- **Guest SOS:** intentionally requires no login — name + phone only — because an emergency is not the
  moment to force registration. A tracking code lets the guest check status afterward.

## 8. Opening the app on a phone (port-forward / tunnel link)
The frontend dev server forwards `/api` to the backend, so **only the frontend port (5173) needs to be forwarded** -
the phone never has to reach `localhost:5000`.
1. Keep `frontend/.env` as `VITE_API_URL=/api` (an old value of `http://localhost:5000/api` will break the phone).
2. Restart `npm run dev` in both folders, forward port **5173** (VS Code > Ports tab, or ngrok), open that link on the phone.
3. Staff/Admin email+password login works as-is. **Google login on a phone** additionally needs the tunnel URL in three places:
   the Google Console redirect URI (`https://<tunnel>/api/auth/google/callback`), and in `backend/.env`
   `GOOGLE_CALLBACK_URL` (same URL) and `CLIENT_URL=https://<tunnel>`; then restart the backend.
