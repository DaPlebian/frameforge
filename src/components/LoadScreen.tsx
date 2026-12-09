/*
    LoadScreen.tsx

    Purpose:
    Displays a message while FrameForge's data is loading, or if loading failed.

    Properties:
    - status: "loading" while waiting for the server, or "error" if loading failed.
    - onRetry: Called when the user asks to try loading again.
*/

// imports icons from the Lucide React library
import { LoaderCircle, RefreshCw, ServerCrash } from "lucide-react";

// defines the information this component receives
interface LoadScreenProps {
    status: "loading" | "error";
    onRetry: () => void;
}

// defines the LoadScreen component
function LoadScreen({ status, onRetry }: LoadScreenProps) {
    // shows a spinning icon while the data is on its way
    if (status === "loading") {
        return (
            // role="status" lets screen readers announce the message politely
            <div role="status" className="flex flex-col items-center px-10 py-32 text-slate-400">
                <LoaderCircle size={32} className="animate-spin text-violet-400" />
                <p className="mt-4 text-sm">Loading your projects…</p>
            </div>
        );
    }

    return (
        // role="alert" makes screen readers announce the problem straight away
        <div role="alert" className="mx-auto max-w-7xl px-10 py-24 text-center">
            {/* Icon */}
            <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
                <ServerCrash size={26} />
            </div>

            {/* Message */}
            <h2 className="text-3xl font-bold tracking-tight">Couldn't load your projects</h2>
            <p className="mt-3 text-sm text-slate-400">
                FrameForge couldn't reach its server. Check that the server is running, then try
                again.
            </p>

            {/* Try Again Button */}
            <button
                type="button"
                onClick={onRetry}
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
            >
                <RefreshCw size={18} />
                Try Again
            </button>
        </div>
    );
}

// makes the LoadScreen component available to other files
export default LoadScreen;
