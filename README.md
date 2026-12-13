# FrameForge

**Live Demo:** https://frameforge-workspace.vercel.app

A creative project production and management platform for students,
independent creators, and small creative teams working on animation,
game development, visual effects, and other multimedia projects.

## Features

- Projects with pipeline stages (from templates), tasks, and assets
- A task board with drag and drop, task dependencies, and a calendar
- Asset versions with file uploads, previews, and approvals
- Comments, activity history, and notifications
- Accounts and project roles: owner, admin, contributor, and viewer
- Email verification for new accounts, and password reset by email
- Protection against two people overwriting each other's changes
- Analytics charts, and a layout that works on phones

## Try It

Sign in on the live demo with a sample account. They all use the password `frameforge123`.

| Email | Role in the Short Film project |
|---|---|
| alex@frameforge.test | Owner |
| sam@frameforge.test | Admin |
| jordan@frameforge.test | Contributor |
| riley@frameforge.test | Viewer |

## Tech Stack

- **App:** React, TypeScript, Vite, Tailwind CSS, React Router, dnd-kit (drag and drop), Recharts (charts), Lucide React (icons)
- **Server:** Node.js, Express, PostgreSQL
- **Tests:** Vitest
- **Hosting (all free plans):** Vercel (app), Render (API), Neon (database), Cloudflare R2 (file storage and backups), Brevo (email), GitHub Actions (nightly backups)

## Getting Started

You need Node.js 24 or later and PostgreSQL.

1. Install the packages, in the main folder and in `server/`:
    ```
    npm install
    cd server
    npm install
    ```
2. Create a database named `frameforge`. Copy `server/.env.example` to `server/.env` and fill in your PostgreSQL password.
3. Create the tables and the sample data (in `server/`):
    ```
    npm run db:reset
    ```
4. Start the API in `server/` and the app in the main folder, each in its own terminal:
    ```
    npm run dev
    ```
5. Open http://localhost:5173 and sign in with a sample account. While developing no emails are sent: when you create an account or reset a password, the link is printed in the API's terminal instead.

## Scripts

In the main folder:

| Command | Description |
|---|---|
| `npm run dev` | Starts the app (http://localhost:5173) |
| `npm run build` | Checks types and creates a production build |
| `npm run lint` | Checks the code with ESLint |
| `npm test` | Runs the app's tests |
| `npx prettier --write src` | Formats all source files |

In `server/`:

| Command | Description |
|---|---|
| `npm run dev` | Starts the API (http://localhost:3001) and restarts it when a file is saved |
| `npm start` | Starts the API without restarting |
| `npm run typecheck` | Checks the server's types |
| `npm run db:migrate` | Applies new database migrations, keeping the data (`npm run dev` does this on start) |
| `npm run db:reset` | **Deletes all data** and adds the sample data again |
| `npm run db:restore -- <file>` | **Replaces all data** with a downloaded backup |
| `npm test` | Runs the API tests on the test database |

The API tests need their own database, `frameforge_test`, and a `server/.env.test` file: a copy of `.env` with the database name changed to `frameforge_test` and the line `UPLOAD_FOLDER=uploads-test` added. They refuse to run on a database whose name doesn't end in `_test`.

## Project Structure

```
src/
├── components/   Reusable interface components (badges, cards, modals, layout)
├── data/         Data types, sample data, and talking to the server (api.ts)
├── hooks/        Custom React hooks
├── pages/        One component per page or tab
├── utils/        Helper functions and their tests (*.test.ts)
├── App.tsx       Root component: data, actions, and routes
└── main.tsx      Application entry point
server/
├── src/          The Express API: routes, permissions, validation, file storage
├── test/         API tests
└── migrations/   The database tables, as numbered SQL migrations
docs/
└── reference.txt Developer reference sheet
.github/
└── workflows/    The nightly database backup (GitHub Actions)
vercel.json       Sends /api to the API on Render, and every other page to the app
```

## Deployment

The app runs on Vercel, the API on Render, the database on Neon, and uploaded files on Cloudflare R2. Vercel passes every `/api` request on to Render (see `vercel.json`), so the app and the API share one address. Each push to `main` updates both, and the API applies any new database migrations as it starts. A scheduled request to `/api/ping` every 10 minutes keeps the free Render server awake. Verification and password reset emails are sent through Brevo's API, because Render's free plan blocks ordinary email (SMTP). Every night a GitHub Actions job copies the database into a private R2 bucket, which keeps each copy for 30 days, and `npm run db:restore` puts a copy back. The settings are listed in `docs/reference.txt`, Part 28.