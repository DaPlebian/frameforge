/*
    ComingSoon.tsx

    Purpose:
    Displays a placeholder for a page that has not been built yet.

    Properties:
    - title: Name of the upcoming page (e.g. "Calendar").
    - message: Short description of what the page will do.
    - phase: Roadmap phase in which the page will be built (e.g. "9.4").
*/

// imports the icon from the Lucide React library
import { Construction } from "lucide-react";

// defines the information this component receives
interface ComingSoonProps {
    title: string;
    message: string;
    phase: string;
}

// defines the ComingSoon component
function ComingSoon({ title, message, phase }: ComingSoonProps) {
    return (
        // main container, centered on the page
        <div className="mx-auto max-w-7xl px-10 py-24 text-center">
            {/* Icon */}
            <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400">
                <Construction size={26} />
            </div>

            {/* Message */}
            <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
            <p className="mt-3 text-sm text-slate-400">{message}</p>

            {/* Roadmap Phase */}
            <span className="mt-6 inline-block rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-slate-400">
                Coming in Phase {phase}
            </span>
        </div>
    );
}

// makes the ComingSoon component available to other files
export default ComingSoon;
