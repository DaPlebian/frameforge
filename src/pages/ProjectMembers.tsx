/*
    ProjectMembers.tsx

    Purpose:
    Displays the Members tab of a project's page: who belongs to the project, and their roles.

    Responsibilities:
    - List the members, the owner first, with their roles.
    - Let administrators and the owner add people by email, change roles, and remove members.
    - Let any member except the owner leave the project.
    - Explain what each role allows.

    Properties:
    - onAddMember: Runs with the project ID, an email, and a role; resolves to true if it worked.
    - onChangeRole: Runs with the project ID, a member's user ID, and their new role.
    - onRemoveMember: Runs with the project ID and a member's user ID (the user's own ID to leave).
*/

// imports React's hook and form event type
import { useState, type FormEvent } from "react";

// imports the router tool for reading the information shared by the project page
import { useOutletContext } from "react-router";

// imports icons from the Lucide React library
import { LogOut, UserMinus, UserPlus } from "lucide-react";

// imports the small icon-only button and the shared confirmation dialog
import IconButton from "../components/IconButton";
import ConfirmDialog from "../components/ConfirmDialog";

// imports the roles, the role helpers, and the data types
import {
    ASSIGNABLE_ROLES,
    hasRole,
    PROJECT_ROLES,
    ROLE_LABELS,
    type ProjectMember,
    type ProjectRole,
} from "../data/projects";

// imports the hook that reads the signed-in user
import { useCurrentUser } from "../data/user";

// imports the role descriptions and the initials helper
import { ROLE_DESCRIPTIONS } from "../utils/roles";
import { getInitials } from "../utils/users";

// imports the type describing the information the project page shares with its tabs
import type { ProjectOutletContext } from "./ProjectDetails";

// defines the information this component receives from App.tsx
interface ProjectMembersProps {
    onAddMember: (projectId: string, email: string, role: ProjectRole) => Promise<boolean>;
    onChangeRole: (projectId: string, userId: string, role: ProjectRole) => void;
    onRemoveMember: (projectId: string, userId: string) => void;
}

// the shared look of the text box and the role menus
const fieldClass =
    "rounded-xl border border-white/10 bg-[#11121A] px-3 py-2.5 text-sm text-white outline-none transition focus:border-violet-500";

// defines the ProjectMembers component
function ProjectMembers({ onAddMember, onChangeRole, onRemoveMember }: ProjectMembersProps) {
    // reads the project, its members, and the user's role from the project page
    const { project, members, role } = useOutletContext<ProjectOutletContext>();

    // reads the signed-in user, to mark their own row
    const currentUser = useCurrentUser();

    // stores what is typed into the add member form
    const [email, setEmail] = useState("");
    const [newRole, setNewRole] = useState<ProjectRole>("contributor");

    // tracks whether the add member form is waiting for the server
    const [isAdding, setIsAdding] = useState(false);

    // stores the member chosen for removal (the user themselves when leaving)
    const [removingMember, setRemovingMember] = useState<ProjectMember | null>(null);

    // administrators and the owner manage the members
    const canManage = hasRole(role, "admin");

    // whether the open dialog is for the user leaving, rather than removing someone else
    const isLeaving = removingMember?.userId === currentUser?.id;

    // sorts the members: the highest role first, then by name
    const sortedMembers = [...members].sort(
        (a, b) =>
            PROJECT_ROLES.indexOf(b.role) - PROJECT_ROLES.indexOf(a.role) ||
            a.name.localeCompare(b.name),
    );

    // adds the person, and clears the email box if it worked
    async function handleAddMember(event: FormEvent<HTMLFormElement>) {
        // prevents the browser from refreshing the page
        event.preventDefault();

        setIsAdding(true);
        const added = await onAddMember(project.id, email, newRole);
        setIsAdding(false);

        if (added) setEmail("");
    }

    // removes the chosen member (or leaves the project), then closes the dialog
    function handleConfirmRemove() {
        if (!removingMember) return;

        onRemoveMember(project.id, removingMember.userId);
        setRemovingMember(null);
    }

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* MEMBER LIST */}
            <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6 lg:col-span-2">
                <h3 className="text-lg font-semibold">Members</h3>
                <p className="mt-1 text-sm text-slate-400">
                    {members.length} {members.length === 1 ? "person" : "people"} can open this
                    project.
                </p>

                <ul className="mt-5 divide-y divide-white/5">
                    {sortedMembers.map((member) => {
                        const isMe = member.userId === currentUser?.id;
                        const isOwner = member.role === "owner";

                        return (
                            <li key={member.userId} className="flex items-center gap-3 py-3">
                                {/* Member's Initials */}
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-sm font-semibold text-violet-300">
                                    {getInitials(member.name)}
                                </span>

                                {/* Member's Name and Email */}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-slate-200">
                                        {member.name}
                                        {isMe && <span className="text-slate-500"> (you)</span>}
                                    </p>
                                    <p className="truncate text-xs text-slate-500">
                                        {member.email}
                                    </p>
                                </div>

                                {/* Member's Role: a menu for managers, except on the owner */}
                                {canManage && !isOwner ? (
                                    <select
                                        value={member.role}
                                        onChange={(event) =>
                                            onChangeRole(
                                                project.id,
                                                member.userId,
                                                event.target.value as ProjectRole,
                                            )
                                        }
                                        aria-label={`Role for ${member.name}`}
                                        className={fieldClass}
                                    >
                                        {ASSIGNABLE_ROLES.map((option) => (
                                            <option key={option} value={option}>
                                                {ROLE_LABELS[option]}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <span className="rounded-lg bg-white/5 px-3 py-1.5 text-xs text-slate-300">
                                        {ROLE_LABELS[member.role]}
                                    </span>
                                )}

                                {/* Remove Button (managers, on anyone but the owner and themselves) */}
                                {canManage && !isOwner && !isMe && (
                                    <IconButton
                                        label={`Remove ${member.name}`}
                                        icon={UserMinus}
                                        onClick={() => setRemovingMember(member)}
                                        danger
                                    />
                                )}

                                {/* Leave Button (on the user's own row, unless they're the owner) */}
                                {isMe && !isOwner && (
                                    <IconButton
                                        label="Leave project"
                                        icon={LogOut}
                                        onClick={() => setRemovingMember(member)}
                                        danger
                                    />
                                )}
                            </li>
                        );
                    })}
                </ul>
            </section>

            <div className="space-y-6">
                {/* ADD MEMBER FORM (administrators and the owner) */}
                {canManage && (
                    <form
                        onSubmit={handleAddMember}
                        className="rounded-2xl border border-white/10 bg-[#191A25] p-6"
                    >
                        <h3 className="text-lg font-semibold">Add a Member</h3>
                        <p className="mt-1 text-sm text-slate-400">
                            They need a FrameForge account with this email.
                        </p>

                        <label
                            htmlFor="member-email"
                            className="mt-5 mb-2 block text-sm font-medium text-slate-300"
                        >
                            Email
                        </label>
                        <input
                            id="member-email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="name@example.com"
                            required
                            className={`w-full ${fieldClass}`}
                        />

                        <label
                            htmlFor="member-role"
                            className="mt-4 mb-2 block text-sm font-medium text-slate-300"
                        >
                            Role
                        </label>
                        <select
                            id="member-role"
                            value={newRole}
                            onChange={(event) => setNewRole(event.target.value as ProjectRole)}
                            className={`w-full ${fieldClass}`}
                        >
                            {ASSIGNABLE_ROLES.map((option) => (
                                <option key={option} value={option}>
                                    {ROLE_LABELS[option]}
                                </option>
                            ))}
                        </select>

                        <button
                            type="submit"
                            disabled={isAdding}
                            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-wait disabled:opacity-60"
                        >
                            <UserPlus size={16} />
                            Add Member
                        </button>
                    </form>
                )}

                {/* ROLE GUIDE: what each role allows, from the most access to the least */}
                <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
                    <h3 className="text-lg font-semibold">Roles</h3>

                    <dl className="mt-4 space-y-3">
                        {[...PROJECT_ROLES].reverse().map((item) => (
                            <div key={item}>
                                <dt className="text-sm font-medium text-slate-200">
                                    {ROLE_LABELS[item]}
                                </dt>
                                <dd className="text-xs text-slate-500">
                                    {ROLE_DESCRIPTIONS[item]}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>
            </div>

            {/* Remove Member / Leave Project Confirmation Dialog */}
            {removingMember && (
                <ConfirmDialog
                    title={isLeaving ? "Leave Project?" : "Remove Member?"}
                    action={isLeaving ? "leave" : "remove"}
                    itemName={isLeaving ? project.name : removingMember.name}
                    details={
                        isLeaving
                            ? "You'll need an administrator to add you again."
                            : "They'll lose access to this project straight away."
                    }
                    confirmLabel={isLeaving ? "Leave Project" : "Remove Member"}
                    onConfirm={handleConfirmRemove}
                    onCancel={() => setRemovingMember(null)}
                />
            )}
        </div>
    );
}

// makes the ProjectMembers component available to other files
export default ProjectMembers;