/*
    ConfirmDialog.tsx

    Purpose:
    Displays a confirmation dialog before something is deleted or removed.

    Properties:
    - title: Heading of the dialog (e.g. "Delete Task?").
    - itemName: Name of the item being deleted, shown in bold.
    - details: Optional extra sentence explaining what else will happen.
    - confirmLabel: Text on the confirm button (e.g. "Delete Task").
    - action: Optional verb for the question, "delete" unless given (e.g. "remove").
    - onConfirm: Runs when the user confirms the deletion.
    - onCancel: Runs when the user cancels.
*/

// defines the information this component receives
interface ConfirmDialogProps {
    title: string;
    itemName: string;
    details?: string;
    confirmLabel: string;
    action?: string;
    onConfirm: () => void;
    onCancel: () => void;
}

// defines the ConfirmDialog component
function ConfirmDialog({
    title,
    itemName,
    details,
    confirmLabel,
    action = "delete",
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    return (
        // dark background covering the whole screen
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
            {/* Dialog Box */}
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#191A25] p-6 shadow-2xl">
                {/* Dialog Heading */}
                <h3 className="text-xl font-semibold text-white">{title}</h3>

                {/* Confirmation Message */}
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                    Are you sure you want to {action}{" "}
                    <span className="font-semibold text-white">{itemName}</span>?
                    {details && ` ${details}`}
                    {action === "delete" && " This action cannot be undone."}
                </p>

                {/* Dialog Actions */}
                <div className="mt-6 flex justify-end gap-3">
                    {/* Cancel Button */}
                    <button
                        onClick={onCancel}
                        className="rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
                    >
                        Cancel
                    </button>

                    {/* Confirm Delete Button */}
                    <button
                        onClick={onConfirm}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

// makes the ConfirmDialog component available to other files
export default ConfirmDialog;