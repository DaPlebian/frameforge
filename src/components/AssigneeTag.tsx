/*
    AssigneeTag.tsx

    Purpose:
    Displays who a task is assigned to, as a small avatar circle and a name.

    Properties:
    - name: The assignee's name, or null when nobody is assigned.
*/

// imports the helper that turns a name into initials
import { getInitials } from "../utils/users";

// defines the information this component receives
interface AssigneeTagProps {
    name: string | null;
}

// defines the AssigneeTag component
function AssigneeTag({ name }: AssigneeTagProps) {
    // shows an empty dashed circle when nobody is assigned
    if (name === null) {
        return (
            <span className="flex items-center gap-2 text-sm text-slate-500">
                <span className="h-7 w-7 shrink-0 rounded-full border border-dashed border-white/20" />
                Unassigned
            </span>
        );
    }

    return (
        <span className="flex min-w-0 items-center gap-2 text-sm text-slate-200">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-xs font-semibold text-violet-300">
                {getInitials(name)}
            </span>

            <span className="truncate">{name}</span>
        </span>
    );
}

// makes the AssigneeTag component available to other files
export default AssigneeTag;