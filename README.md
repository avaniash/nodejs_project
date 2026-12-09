# EventEase Backend API

Production-ready REST API built step-by-step with **Node.js**, **Express 5**, and **PostgreSQL (Neon)**.

## Features
- **Authentication & Authorization:** Salted password hashing (`bcryptjs`), JWT access tokens (`jsonwebtoken`), role-based access (`organizer` vs `attendee`), and event ownership checks.
- **Event Management:** Full `GET / POST / PUT / PATCH / DELETE` CRUD with filtering, search, pagination, and PostgreSQL indexes.
- **Safe Ticket Registrations:** Transactional RSVP booking (`BEGIN ... FOR UPDATE ... COMMIT`) guaranteeing events never overbook past `capacity`.
- **Production Hardening:** Zod request/env validation, Helmet security headers, configurable CORS, rate limiting (`express-rate-limit`), centralized error handling, and graceful shutdown (`SIGINT`/`SIGTERM`).

## Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your values:
   - `DATABASE_URL` (pooled Neon URL) and `DATABASE_URL_UNPOOLED` (direct URL for migrations)
   - `JWT_SECRET` (minimum 16+ random characters)
3. Apply SQL schema, seed data, and performance indexes:
   ```bash
   npm run db:setup
   ```
4. Start the server or run automated integration tests:
   ```bash
   npm run dev      # watch mode for local development
   npm start        # production start
   npm test         # runs Node built-in integration tests
   ```

## Live Deployment Checklist (Render / Railway + Neon)
1. Push this repository to GitHub (`.env` and `node_modules/` are ignored by `.gitignore`).
2. Create a new **Web Service** on Render or Railway connected to your GitHub repo:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
3. Set these **Environment Variables** in your hosting dashboard:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your Neon pooled connection string>`
   - `JWT_SECRET=<generate a long random secret, e.g. 64 hex chars>`
   - `JWT_EXPIRES_IN=7d`
   - `CORS_ORIGIN=<your frontend URL, or * while testing>`
4. Deploy and test `GET https://<your-app-url>/health` in Postman!
