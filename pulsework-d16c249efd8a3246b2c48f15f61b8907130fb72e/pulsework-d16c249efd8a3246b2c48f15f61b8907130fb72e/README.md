g# PulseWorks AI

A responsive workspace dashboard built with React and Vite. It includes a live connection-status banner, task overview and filters, and a task form with strict client-side Zod validation.

## Backend API

The React/Vite application lives in `Frontend/` and uses React Router for navigation. The Express API lives in `Backend/` and uses MongoDB through Mongoose. Backend code is organized into `config/`, `controllers/`, `middleware/`, `models/`, `routes/`, and `services/`. Set `MONGODB_URI` in `Backend/.env` to your MongoDB connection string. Configure `CORS_ORIGINS` there as a comma-separated list of trusted frontend origins.

- `npm run server` — start the API.
- `npm run server:dev` — start the API with Node watch mode.
- `GET /api/health` — check API and database status.
- `/api/tasks` and `/api/users` — CRUD endpoints (GET collection/item, POST, PATCH item, DELETE item).

### Authentication and roles

The API uses seven-day JWT sessions in an `HttpOnly` cookie. New passwords are stored as bcrypt hashes; existing scrypt hashes are upgraded after a successful login. New registrations are Members by default; only addresses listed in the server-side `ADMIN_EMAILS` allowlist receive Admin access during registration. Administrators can promote or demote users from the Team access page. Members can only read and modify tasks they created, while Admins can manage all tasks and users. User administration is protected on the API as well as hidden from Members in the UI.

Copy `Backend/.env.example` to `Backend/.env`, set `MONGODB_URI`, and replace `AUTH_JWT_SECRET` with at least 32 random bytes. Set `ADMIN_EMAILS` to one or more comma-separated administrator email addresses before creating those accounts. `CORS_ORIGINS` must contain the exact frontend origins; credentialed API requests are limited to those origins. For cross-site deployments set `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` and serve the API over HTTPS. Never expose these settings through frontend `VITE_` variables or commit real secrets.

- `POST /api/auth/register` — create a Member account (or an allowlisted Admin account).
- `POST /api/auth/login` — create an HttpOnly session cookie.
- `POST /api/auth/logout` — clear the session cookie.
- `GET /api/auth/me` — return the current account and role.
- `/api/tasks` — authenticated task API; Members see only their own tasks.
- `/api/users` — Admin-only user and role management.

Existing user records without a password can be activated by registering with the same email address. Existing tasks without an owner remain visible to Admins but are not accessible to Members.

### Task image attachments

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `Backend/.env`. Keep these values server-side; never prefix them with `VITE_` or commit them. Task creation accepts up to 5 image attachments, each no larger than 5 MB. Images are uploaded to Cloudinary over HTTPS, and their secure URLs are saved in the task's `attachments` array in MongoDB. Creating tasks without attachments does not require Cloudinary credentials.

## Getting started

1. Install dependencies from the repository root with `npm install`.
2. Set any frontend values in `Frontend/.env.local` (for example, `VITE_API_BASE_URL` and `VITE_GROQ_API_KEY`).
3. Set backend values in `Backend/.env`.
4. Start the frontend with `npm run start`.

## Available scripts

- `npm run start` — start the Vite development server.
- `npm run build` — create a production build.
- `npm run lint` — run ESLint.
- `npm test` — run authentication service tests.
- `npm run preview` — preview the production build.
