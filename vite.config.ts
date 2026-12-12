// imports the configuration helper (Vitest's version also accepts the "test" settings below)
import { defineConfig } from "vitest/config";

// imports the React plugin so Vite can process React components
import react from "@vitejs/plugin-react";

// imports the Tailwind CSS plugin to enable Tailwind styling
import tailwindcss from "@tailwindcss/vite";

// configures the plugins that will be used in the application
export default defineConfig({
    // React handles the React components, while Tailwind handles the styling
    plugins: [react(), tailwindcss()],

    // settings for the development server (npm run dev)
    server: {
        // forwards every request starting with /api to the FrameForge API server
        proxy: {
            "/api": "http://localhost:3001",
        },
    },

    // settings for the tests (npm test): only the app's tests, not the server's
    test: {
        include: ["src/**/*.test.ts"],
    },
});