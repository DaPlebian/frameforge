/*
    main.tsx

    Purpose:
    The entry point of FrameForge. Loads the global styling and
    renders the App component into the page.
*/

// imports StrictMode, which highlights potential problems during development
import { StrictMode } from "react";

// imports the function that connects React to the HTML page
import { createRoot } from "react-dom/client";

// imports the router that connects the address bar to FrameForge's pages
import { BrowserRouter } from "react-router";

// imports the global Tailwind CSS styling
import "./index.css";

// imports the main application component
import App from "./App.tsx";

// renders the App component inside the 'root' element of index.html
createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </StrictMode>,
);
