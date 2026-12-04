# FrameForge

A creative project production and management platform for students,
independent creators, and small creative teams working on animation,
game development, visual effects, and other multimedia projects.

## Tech Stack

- React + TypeScript
- Vite
- Tailwind CSS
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
├── components/   Reusable interface components and pages
├── data/         Data types and sample data
├── utils/        Helper functions (dates, task calculations)
├── App.tsx       Main application and dashboard
└── main.tsx      Application entry point
docs/
└── reference.txt JSX and Tailwind CSS reference sheet
```