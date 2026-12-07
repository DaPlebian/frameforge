/*
    WarningDialog.tsx

    Purpose:
    Displays a warning that asks the user to confirm an action that might cause problems,
    such as starting a task before the tasks it depends on are finished.

    Properties:
    - title: Heading of the dialog (e.g. "Start a Blocked Task?").
    - message: Explains the problem and asks whether to continue.
    - confirmLabel: Text on the confirm button (e.g. "Move Anyway").
    - onConfirm: Runs when the user chooses to continue.
    - onCancel: Runs when the user cancels.
*/

// imports the warning icon from the Lucide React library
import { TriangleAlert } from "lucide-react";

// defines the information this component receives
interface WarningDialogProps {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
}

// defines the WarningDialog component
function WarningDialog({ title, message, confirmLabel, onConfirm, onCancel }: WarningDialogProps) {
    return (
        // dark background covering the whole screen
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
            {/* Dialog Box */}
            <div
                role="alertdialog"
                aria-labelledby="warning-dialog-title"
                className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-[#191A25] p-6 shadow-2xl"
            >
                {/* Dialog Heading */}
                <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-400">
                        <TriangleAlert size={20} />
                    </span>

                    <h3 id="warning-dialog-title" className="text-xl font-semibold text-white">
                        {title}
                    </h3>
                </div>

                {/* Warning Message */}
                <p className="mt-4 text-sm leading-relaxed text-slate-400">{message}</p>

                {/* Dialog Actions */}
                <div className="mt-6 flex justify-end gap-3">
                    {/* Cancel Button */}
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
                    >
                        Cancel
                    </button>

                    {/* Confirm Button */}
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-[#11121A] transition hover:bg-amber-400"
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

// makes the WarningDialog component available to other files
export default WarningDialog;