/*
    NotFound.tsx

    Purpose:
    Displays a friendly message when a page, project, or task cannot be found.

    Properties:
    - title: Heading of the message (e.g. "Project not found").
    - message: Short explanation of what may have happened.
*/

// imports the link component for moving between pages
import { Link } from "react-router";

// imports icons from the Lucide React library
import { ArrowLeft, SearchX } from "lucide-react";

// defines the information this component receives
interface NotFoundProps {
    title: string;
    message: string;
}

// defines the NotFound component
function NotFound({ title, message }: NotFoundProps) {
    return (
        // main container, centered on the page
        <div className="mx-auto max-w-7xl px-10 py-24 text-center">
            {/* Icon */}
            <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400">
                <SearchX size={26} />
            </div>

            {/* Message */}
            <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
            <p className="mt-3 text-sm text-slate-400">{message}</p>

            {/* Return to Dashboard Link */}
            <Link
                to="/"
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
            >
                <ArrowLeft size={18} />
                Back to Dashboard
            </Link>
        </div>
    );
}

// makes the NotFound component available to other files
export default NotFound;
