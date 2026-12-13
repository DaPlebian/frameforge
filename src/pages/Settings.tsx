/*
    Settings.tsx

    Purpose:
    Displays the Settings page, where the signed-in user manages their account.

    Responsibilities:
    - Show the signed-in user's name, email, and the projects they belong to, with their roles.
    - Let the user change their name and email.
    - Let the user change their password, after entering their current one.
    - Let the user sign out of every other browser they are signed in on.

    Properties:
    - onUpdateProfile: Runs with a new name and email; resolves to true if it worked.
    - onChangePassword: Runs with the current and new passwords; resolves to the number of
      other browsers signed out, or null if it didn't work.
    - onSignOutOthers: Resolves to the number of other browsers signed out, or null if it didn't work.
*/

// imports React's hook and form event type
import { useState, type FormEvent } from "react";

// imports the link component for moving between pages
import { Link } from "react-router";

// imports icons from the Lucide React library
import { KeyRound, LogOut, Save, UserRound } from "lucide-react";

// imports the role names and the data types
import { ROLE_LABELS, type Project, type ProjectMember } from "../data/projects";

// imports the hook that reads the signed-in user
import { useCurrentUser } from "../data/user";

// imports the helpers that find the user's role and initials
import { findProjectRole } from "../utils/roles";
import { getInitials } from "../utils/users";

// defines the information this component receives from App.tsx
interface SettingsProps {
    projects: Project[];
    members: ProjectMember[];
    onUpdateProfile: (name: string, email: string) => Promise<boolean>;
    onChangePassword: (currentPassword: string, newPassword: string) => Promise<number | null>;
    onSignOutOthers: () => Promise<number | null>;
}

// the shortest password the server accepts (matches server/src/validation.ts)
const MIN_PASSWORD_LENGTH = 8;

// the shared look of every text box
const fieldClass =
    "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500";

// the shared look of every label
const labelClass = "mb-2 block text-sm font-medium text-slate-300";

// the shared look of every card
const cardClass = "rounded-2xl border border-white/10 bg-[#191A25] p-6";

// writes how many other browsers were signed out (e.g. "1 other browser", "2 other browsers")
function countBrowsers(count: number): string {
    return `${count} other browser${count === 1 ? "" : "s"}`;
}

// defines the Settings component
function Settings({
    projects,
    members,
    onUpdateProfile,
    onChangePassword,
    onSignOutOthers,
}: SettingsProps) {
    // reads the signed-in user
    const currentUser = useCurrentUser();

    // stores the profile form, filled in with the user's current details
    const [name, setName] = useState(currentUser?.name ?? "");
    const [email, setEmail] = useState(currentUser?.email ?? "");
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const [profileMessage, setProfileMessage] = useState("");

    // stores the password form
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isSavingPassword, setIsSavingPassword] = useState(false);
    const [passwordMessage, setPasswordMessage] = useState("");

    // stores the "sign out everywhere else" button's state
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [sessionMessage, setSessionMessage] = useState("");

    // checks whether the profile form differs from the saved details
    const profileChanged =
        name.trim() !== currentUser?.name || email.trim().toLowerCase() !== currentUser?.email;

    // checks whether the two new passwords match (only once something is typed in the second box)
    const passwordsDiffer = confirmPassword !== "" && newPassword !== confirmPassword;

    // saves a new name and email
    async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setProfileMessage("");

        // checked before saving, while currentUser still has the old email
        const emailChanged = email.trim().toLowerCase() !== currentUser?.email;

        setIsSavingProfile(true);
        const saved = await onUpdateProfile(name.trim(), email.trim());
        setIsSavingProfile(false);

        if (saved) {
            // shows the email as the server saved it (in lowercase)
            setEmail(email.trim().toLowerCase());
            setName(name.trim());

            // a new email has to be verified before it can be used to sign in again
            setProfileMessage(
                emailChanged
                    ? "Saved. Open the link we emailed to your new address before you next sign in."
                    : "Your profile has been saved.",
            );
        }
    }

    // changes the password, then clears the form
    async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPasswordMessage("");

        if (passwordsDiffer) return;

        setIsSavingPassword(true);
        const endedCount = await onChangePassword(currentPassword, newPassword);
        setIsSavingPassword(false);

        if (endedCount === null) return;

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordMessage(
            endedCount > 0
                ? `Your password has been changed, and ${countBrowsers(endedCount)} signed out.`
                : "Your password has been changed.",
        );
    }

    // signs out of every other browser
    async function handleSignOutOthers() {
        setSessionMessage("");

        setIsSigningOut(true);
        const endedCount = await onSignOutOthers();
        setIsSigningOut(false);

        if (endedCount === null) return;

        setSessionMessage(
            endedCount > 0
                ? `Signed out of ${countBrowsers(endedCount)}.`
                : "You weren't signed in anywhere else.",
        );
    }

    return (
        // main container for the settings page
        <div className="mx-auto max-w-7xl space-y-9 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
            {/* PAGE HEADER */}
            <section>
                <h2 className="text-3xl font-bold tracking-tight">Settings</h2>

                <p className="mt-2 text-sm text-slate-400">
                    Your account, your password, and where you're signed in.
                </p>
            </section>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_380px]">
                {/* LEFT COLUMN: The Profile and Password Forms */}
                <div className="space-y-6">
                    {/* PROFILE FORM */}
                    <form onSubmit={handleSaveProfile} className={cardClass}>
                        <h3 className="flex items-center gap-2 text-lg font-semibold">
                            <UserRound size={18} className="text-slate-500" />
                            Profile
                        </h3>
                        <p className="mt-1 text-sm text-slate-400">
                            Your name is shown to the people in your projects. You sign in with your
                            email.
                        </p>

                        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="settings-name" className={labelClass}>
                                    Name
                                </label>
                                <input
                                    id="settings-name"
                                    type="text"
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    required
                                    className={fieldClass}
                                />
                            </div>

                            <div>
                                <label htmlFor="settings-email" className={labelClass}>
                                    Email
                                </label>
                                <input
                                    id="settings-email"
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    required
                                    className={fieldClass}
                                />
                            </div>
                        </div>

                        <div className="mt-5 flex items-center justify-end gap-4">
                            {/* shows a confirmation once the profile is saved */}
                            {profileMessage && (
                                <p className="text-sm text-emerald-400">{profileMessage}</p>
                            )}

                            <button
                                type="submit"
                                disabled={!profileChanged || isSavingProfile}
                                className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Save size={16} />
                                Save Profile
                            </button>
                        </div>
                    </form>

                    {/* PASSWORD FORM */}
                    <form onSubmit={handleChangePassword} className={cardClass}>
                        <h3 className="flex items-center gap-2 text-lg font-semibold">
                            <KeyRound size={18} className="text-slate-500" />
                            Password
                        </h3>
                        <p className="mt-1 text-sm text-slate-400">
                            Changing your password signs you out of every other browser.
                        </p>

                        <div className="mt-5">
                            <label htmlFor="settings-current-password" className={labelClass}>
                                Current Password
                            </label>
                            <input
                                id="settings-current-password"
                                type="password"
                                value={currentPassword}
                                onChange={(event) => setCurrentPassword(event.target.value)}
                                autoComplete="current-password"
                                required
                                className={fieldClass}
                            />
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="settings-new-password" className={labelClass}>
                                    New Password
                                </label>
                                <input
                                    id="settings-new-password"
                                    type="password"
                                    value={newPassword}
                                    onChange={(event) => setNewPassword(event.target.value)}
                                    autoComplete="new-password"
                                    minLength={MIN_PASSWORD_LENGTH}
                                    required
                                    className={fieldClass}
                                />
                            </div>

                            <div>
                                <label htmlFor="settings-confirm-password" className={labelClass}>
                                    Confirm New Password
                                </label>
                                <input
                                    id="settings-confirm-password"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                    autoComplete="new-password"
                                    required
                                    className={fieldClass}
                                />
                            </div>
                        </div>

                        {/* explains the rule, or warns when the two new passwords differ */}
                        <p
                            className={`mt-2 text-xs ${passwordsDiffer ? "text-red-400" : "text-slate-500"}`}
                        >
                            {passwordsDiffer
                                ? "The new passwords don't match."
                                : `At least ${MIN_PASSWORD_LENGTH} characters.`}
                        </p>

                        <div className="mt-5 flex items-center justify-end gap-4">
                            {/* shows a confirmation once the password is changed */}
                            {passwordMessage && (
                                <p className="text-sm text-emerald-400">{passwordMessage}</p>
                            )}

                            <button
                                type="submit"
                                disabled={passwordsDiffer || isSavingPassword}
                                className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <KeyRound size={16} />
                                Change Password
                            </button>
                        </div>
                    </form>
                </div>

                {/* RIGHT COLUMN: Account Summary, Projects, and Sessions */}
                <div className="space-y-6">
                    {/* ACCOUNT SUMMARY */}
                    <section className={`${cardClass} flex items-center gap-4`}>
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-lg font-semibold text-violet-300">
                            {getInitials(currentUser?.name ?? "")}
                        </span>

                        <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-100">
                                {currentUser?.name}
                            </p>
                            <p className="truncate text-sm text-slate-400">{currentUser?.email}</p>
                        </div>
                    </section>

                    {/* YOUR PROJECTS: every project the user belongs to, with their role */}
                    <section className={cardClass}>
                        <h3 className="text-lg font-semibold">Your Projects</h3>
                        <p className="mt-1 text-sm text-slate-400">
                            {projects.length} {projects.length === 1 ? "project" : "projects"}, and
                            your role on each.
                        </p>

                        <ul className="mt-4 space-y-1">
                            {projects.map((project) => {
                                const role = findProjectRole(members, project.id, currentUser?.id);

                                return (
                                    <li key={project.id}>
                                        <Link
                                            to={`/projects/${project.id}/members`}
                                            className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm transition hover:bg-white/5"
                                        >
                                            <span className="truncate text-slate-200">
                                                {project.name}
                                            </span>
                                            <span className="shrink-0 text-xs text-slate-500">
                                                {role ? ROLE_LABELS[role] : ""}
                                            </span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>

                        {/* displays a message when the user has no projects */}
                        {projects.length === 0 && (
                            <p className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-slate-500">
                                You aren't in any projects yet.
                            </p>
                        )}
                    </section>

                    {/* SESSIONS: Sign Out Everywhere Else */}
                    <section className={cardClass}>
                        <h3 className="text-lg font-semibold">Signed-In Browsers</h3>
                        <p className="mt-1 text-sm text-slate-400">
                            Signed in on a shared or lost computer? This signs you out everywhere
                            except here.
                        </p>

                        <button
                            type="button"
                            onClick={handleSignOutOthers}
                            disabled={isSigningOut}
                            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400 disabled:cursor-wait disabled:opacity-60"
                        >
                            <LogOut size={16} />
                            Sign Out Everywhere Else
                        </button>

                        {/* shows how many browsers were signed out */}
                        {sessionMessage && (
                            <p className="mt-3 text-sm text-emerald-400">{sessionMessage}</p>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}

// makes the Settings component available to other files
export default Settings;