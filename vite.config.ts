// imports Vite's configuration helper
import { defineConfig } from "vite";

// imports the React plugin so Vite can process React components
import react from "@vitejs/plugin-react";

// imports the Tailwind CSS plugin to enable Tailwind styling
import tailwindcss from "@tailwindcss/vite";

// configures the plugins that will be used in the application
export default defineConfig({
    // React handles the React components, while Tailwind handles the styling
    plugins: [react(), tailwindcss()],
});
