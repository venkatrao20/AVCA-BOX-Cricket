# AVCA Box Cricket – Android App

Booking app for **AVCA Box Cricket** (Electronic City Phase 1, Hulimangala, Bengaluru), built from the grand opening poster.

| Layer    | Tech |
|----------|------|
| Mobile   | Expo (SDK 58) · React Native · React Navigation · expo-secure-store |
| Backend  | Node.js · Express 5 · express-validator · JWT · bcrypt · helmet · rate limiting |
| Database | PostgreSQL (`pg`) |

## Features (from the poster)

- **Player registration & login**: full name, email, Indian mobile number, playing role, strong password. You can log in with your email or your mobile number.
- **JWT authentication**: the token is stored in Android's encrypted SecureStore and sent as `Authorization: Bearer <token>`. The session restores automatically, and an expired token logs you out.
- **Validation on both sides**: the app checks fields as you leave them, with a live password-strength checklist. The server re-checks everything with express-validator and returns errors per field, which the app shows under the matching input (for example "This email is already registered").
- **Grand opening offers**, applied by the server:
  - **20% OFF for first-time bookings**
  - **Book 2 hours & get 30 minutes FREE**
- **Slot booking**: choose a date (next 14 days), a duration (1–4 hours), and a live start time. A booking can't overlap another, so there's no double booking (enforced with Postgres advisory locks).
- **Playing with** friends, family, or a corporate team, plus number of players and an optional team name.
- **My bookings**: upcoming and history tabs, a booking code, and cancellation up to 1 hour before start.
- **Home**: poster content, tap to call **7892493942 / 9550039882**, and open the location in Google Maps.
- **Profile**: edit details, change password, log out.
- The logo was cropped from the poster and used for the app icon, the splash screen, and inside the app.

---

## 1. Run the backend

You need **Node 18+** and **PostgreSQL 14+**.

```bash
# create the database (once)
psql -U postgres -c "CREATE DATABASE avca_box_cricket;"

cd backend
cp .env.example .env        # then edit DATABASE_URL, JWT_SECRET, HOURLY_RATE
npm install
npm run dev                 # tables are created automatically on start
```

The API runs at `http://localhost:5000/api`. Check it with `http://localhost:5000/api/health`.

### Load demo data

After creating the database and configuring `backend/.env`, run:

```bash
cd backend
npm run db:seed
```

This adds three demo accounts and four upcoming bookings. It is safe to run again; existing demo accounts and booking codes are left unchanged. All demo accounts use the password `Cricket@123`:

| Email | Mobile |
|-------|--------|
| `arjun.sharma@example.com` | `9876501001` |
| `priya.nair@example.com` | `9876501002` |
| `rahul.verma@example.com` | `9876501003` |

Use these accounts only for local testing.

> **Price:** the poster doesn't show an hourly rate, so set `HOURLY_RATE` in `.env` (default ₹1200). The offer percentages, opening hours (6 AM – 12 AM), and bonus minutes are also configurable there.

## 2. Run the Android app (Expo Go)

1. Install **Expo Go** from the Play Store on your phone.
2. Connect the phone and the computer to the **same Wi-Fi**.
3. Run:

```bash
cd mobile
npm install
npx expo install --fix      # aligns package versions with your Expo Go version
npx expo start
```

4. Scan the QR code with Expo Go.

The app finds your computer's IP automatically, the same one Expo uses, and calls the API on port 5000. If it can't connect:
- Allow port **5000** through your firewall (on Windows, allow Node.js on private networks).
- Or set the URL yourself: create `mobile/.env` with `EXPO_PUBLIC_API_URL=http://<your-pc-ip>:5000/api`, then restart with `npx expo start -c`.

## 3. Build an installable APK

```bash
npm install -g eas-cli
cd mobile
eas login
# put your deployed API URL into eas.json first
eas build -p android --profile preview
```

To deploy the backend on Render or Railway: create a PostgreSQL instance and set `DATABASE_URL`, `DB_SSL=true`, `JWT_SECRET`, and `NODE_ENV=production`. Start command: `npm start`.

---

## API reference

| Method | Endpoint | Auth | Body / query |
|--------|----------|------|--------------|
| GET  | `/api/venue` | – | Venue info, offers, hours, price |
| POST | `/api/auth/register` | – | `fullName, email, phone, password, confirmPassword, playerRole?` |
| POST | `/api/auth/login` | – | `identifier` (email or mobile), `password` |
| GET  | `/api/auth/me` | JWT | Current user + stats |
| PUT  | `/api/auth/profile` | JWT | `fullName?, phone?, playerRole?` |
| PUT  | `/api/auth/password` | JWT | `currentPassword, newPassword` |
| GET  | `/api/bookings/availability` | JWT | `?date=YYYY-MM-DD&duration=120` |
| POST | `/api/bookings/quote` | JWT | `date, startTime, durationMinutes` |
| POST | `/api/bookings` | JWT | `date, startTime (HH:MM), durationMinutes, groupType, playersCount, teamName?` |
| GET  | `/api/bookings/me` | JWT | Upcoming + history |
| PATCH| `/api/bookings/:id/cancel` | JWT | – |

Errors share one format:
```json
{ "success": false, "message": "This email is already registered",
  "errors": [{ "field": "email", "message": "This email is already registered" }] }
```

### Validation rules (same on client and server)
- **Full name**: 3–60 characters; letters, spaces, `.` and `'` only
- **Email**: valid format, stored in lowercase, must be unique
- **Mobile**: a 10-digit Indian number starting with 6–9 (`+91` and spaces are accepted and removed), must be unique
- **Password**: 8–64 characters with uppercase, lowercase, a number and a special character; confirmation must match
- **Booking**: date from today up to 30 days ahead; start time on a 30-minute boundary; duration of 60/90/120/150/180/240 minutes; end time (including free minutes) by closing; 2–24 players

## Project structure

```
backend/
  src/
    config/        env + venue/pricing settings
    db/            pool, schema.sql, init
    validators/    express-validator rules
    middleware/    JWT auth, error handler
    controllers/   auth, bookings
    routes/
    utils/         pricing (offers), time (IST)
mobile/
  assets/          logo, icon, adaptive icon, splash (from poster)
  src/
    api/client.js  fetch wrapper + JWT header
    context/       AuthContext (SecureStore session)
    utils/         validation.js (client rules), format.js
    components/    Button, TextField, Chip, Brand, Screen
    screens/       Login, Register, Home, Book, BookingSuccess, Bookings, Profile
    navigation/
```
