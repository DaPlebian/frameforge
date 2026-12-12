/*
    ErrorToast.tsx

    Purpose:
    Displays a small error message in the corner of the screen, above everything else.

    Properties:
    - message: The error message to display.
    - onDismiss: Called when the user closes the message.
*/

// imports icons from the Lucide React library
import { CircleAlert, X } from "lucide-react";

// defines the information this component receives
interface ErrorToastProps {
    message: string;
    onDismiss: () => void;
}

// defines the ErrorToast component
function ErrorToast({ message, onDismiss }: ErrorToastProps) {
    return (
        // role="alert" makes screen readers announce the message straight away
        // z-[60] keeps it above modals and dialogs, which use z-50
        <div
            role="alert"
            className="fixed inset-x-4 bottom-4 z-[60] flex items-start gap-3 rounded-2xl border border-red-500/30 bg-[#1F1A24] p-4 shadow-2xl shadow-black/40 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-w-sm"
        >
            <CircleAlert size={20} className="mt-0.5 shrink-0 text-red-400" />

            <p className="text-sm text-slate-200">{message}</p>

            {/* Close Button */}
            <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss message"
                className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
                <X size={16} />
            </button>
        </div>
    );
}

// makes the ErrorToast component available to other files
export default ErrorToast;