# FrameForge

**Live Demo:** https://frameforge-workspace.vercel.app

A creative project production and management platform for students,
independent creators, and small creative teams working on animation,
game development, visual effects, and other multimedia projects.

## Tech Stack

- React + TypeScript
- Vite
- Tailwind CSS
- React Router (page navigation)
- Lucide React (icons)

## Getting Started

```
npm install
npm run dev
```

Then open the address shown in the terminal (usually http://localhost:5173).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Checks types and creates a production build |
| `npm run lint` | Checks the code with ESLint |
| `npx prettier --write src` | Formats all source files |

## Project Structure

```
src/
├── components/   Reusable interface components (badges, cards, modals, layout)
├── data/         Data types, sample data, and storage
├── pages/        One component per page (dashboard, project and task details)
├── utils/        Helper functions (dates, task calculations)
├── App.tsx       Root component: data, actions, and layout
└── main.tsx      Application entry point
docs/
└── reference.txt JSX and Tailwind CSS reference sheet
```