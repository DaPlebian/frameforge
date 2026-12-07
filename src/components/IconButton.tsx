/*
    IconButton.tsx

    Purpose:
    Displays a small button that shows only an icon, such as the edit and delete
    buttons on stage cards and asset cards.

    Properties:
    - label: Describes what the button does. Screen readers read it, and it appears on hover.
    - icon: The Lucide icon to display.
    - onClick: Runs when the button is clicked.
    - disabled: Optional. Stops the button from being clicked.
    - danger: Optional. Shows a red hover color for actions that delete something.
*/

// imports the type used for Lucide icons
import type { LucideIcon } from "lucide-react";

// defines the information this component receives
interface IconButtonProps {
    label: string;
    icon: LucideIcon;
    onClick: () => void;
    disabled?: boolean;
    danger?: boolean;
}

// defines the IconButton component
function IconButton({ label, icon: Icon, onClick, disabled = false, danger = false }: IconButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            title={label}
            className={`rounded-lg p-1.5 text-slate-500 transition disabled:cursor-not-allowed disabled:opacity-30 ${
                danger
                    ? "enabled:hover:bg-red-500/10 enabled:hover:text-red-400"
                    : "enabled:hover:bg-white/5 enabled:hover:text-white"
            }`}
        >
            <Icon size={15} />
        </button>
    );
}

// makes the IconButton component available to other files
export default IconButton;