# EventEase Backend API

Production-ready REST API built step-by-step with **Node.js**, **Express 5**, and **PostgreSQL (Neon)**.

## Features
- **Authentication & Authorization:** Salted password hashing (`bcryptjs`), short-lived JWT access tokens (`15m`), PostgreSQL-backed refresh token rotation + reuse detection + logout revocation, role-based access (`organizer` vs `attendee`), and event ownership checks.
- **Event Management:** Full `GET / POST / PUT / PATCH / DELETE` CRUD with filtering, search, pagination, PostgreSQL indexes, and organizer attendee list + CSV export.
- **Safe Ticket Registrations:** Transactional RSVP booking (`BEGIN ... FOR UPDATE ... COMMIT`) guaranteeing events never overbook past `capacity`.
- **Production Hardening & CI:** Zod request/env validation, Helmet security headers, configurable CORS, rate limiting (`express-rate-limit`), centralized error handling, graceful shutdown (`SIGINT`/`SIGTERM`), and GitHub Actions CI with PostgreSQL 16.

## Local Setup
1. Install backend and frontend dependencies:
   ```bash
   npm install
   npm --prefix frontend install
   ```
2. Copy `.env.example` to `.env` and fill in your values:
   - `DATABASE_URL` (pooled Neon URL) and `DATABASE_URL_UNPOOLED` (direct URL for migrations)
   - `JWT_SECRET` (minimum 16+ random characters)
3. Apply SQL schema, seed data, and performance indexes:
   ```bash
   npm run db:setup
   ```
4. Build the React frontend into `public/` and start the full-stack app:
   ```bash
   npm run build    # outputs React + Vite app to public/
   npm run dev      # Express serves API + public/ on http://localhost:3000
   npm run dev:client # optional Vite HMR dev server on http://localhost:5173
   npm test         # runs Node built-in integration tests
   ```

## Live Deployment Checklist (Render / Railway + Neon)
1. Push this repository to GitHub (`.env` and `node_modules/` are ignored by `.gitignore`).
2. Create a new **Web Service** on Render or Railway connected to your GitHub repo:
   - **Build Command:** `npm install --omit=dev && npm --prefix frontend install --include=dev && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
3. Set these **Environment Variables** in your hosting dashboard:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your Neon pooled connection string>`
   - `JWT_SECRET=<generate a long random secret, e.g. 64 hex chars>`
   - `JWT_ACCESS_EXPIRES_IN=15m`
   - `REFRESH_TOKEN_DAYS=7`
   - `CORS_ORIGIN=<your frontend URL, or * while testing>`
4. Deploy and test `GET https://<your-app-url>/health` in Postman!
