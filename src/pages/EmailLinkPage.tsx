/*
    EmailLinkPage.tsx

    Purpose:
    Displays the page that a link in a FrameForge email opens: either verifying an email
    address, or choosing a new password.

    Responsibilities:
    - Read the link's token from the address (the part after "?token=").
    - Verify the email when the user presses the button, which also signs them in.
    - Let the user choose and confirm a new password, then send them to sign in.
    - Show the server's message if the link has expired or was already used.

    Properties:
    - purpose: "verify" for an email verification link, "reset" for a password reset link.
    - onDone: Called when the user is finished here, to leave this page for the app.
*/

// imports React's FormEvent type and useState hook
import { useState, type FormEvent } from "react";

// imports the hook that reads the "?token=" part of the address
import { useSearchParams } from "react-router";

// imports icons from the Lucide React library
import { KeyRound, LoaderCircle, MailCheck, Sparkles } from "lucide-react";

// imports the functions that use the link's token, and the server's error type
import { resetPassword, ServerError, verifyEmail } from "../data/api";

// defines the information this component receives from App.tsx
interface EmailLinkPageProps {
    purpose: "verify" | "reset";
    onDone: () => void;
}

// the shared look of every text box on this page
const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500";

// the shared look of the main button
const buttonClass =
    "flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 disabled:cursor-wait disabled:opacity-60";

// defines the EmailLinkPage component
function EmailLinkPage({ purpose, onDone }: EmailLinkPageProps) {
    // reads the token from the address (an empty string if the link was cut short)
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token") ?? "";

    // stores the new password form (only used for a reset link)
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    // stores the message shown when something fails, or null when there is none
    const [error, setError] = useState<string | null>(null);

    // stores the message shown once the password has been changed
    const [doneMessage, setDoneMessage] = useState<string | null>(null);

    // tracks whether the page is waiting for the server, so nothing is sent twice
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isReset = purpose === "reset";

    // checks whether the two passwords match (only once something is typed in the second box)
    const passwordsDiffer = confirmPassword !== "" && password !== confirmPassword;

    // verifies the email, or sets the new password
    // (verifying waits for a button press, rather than happening as soon as the page opens,
    // because some email apps open links by themselves to check them for danger)
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setIsSubmitting(true);
        setError(null);

        try {
            if (isReset) {
                setDoneMessage(await resetPassword(token, password));
                setIsSubmitting(false);
            } else {
                // the server signs the user in, so the app can open straight away
                await verifyEmail(token);
                onDone();
            }
        } catch (caught) {
            setError(
                caught instanceof ServerError
                    ? caught.message
                    : "FrameForge couldn't reach its server. Check your connection, then try again.",
            );
            setIsSubmitting(false);
        }
    }

    return (
        // fills the whole window, with the card in the middle (the same look as the sign-in page)
        <div className="flex min-h-screen items-center justify-center bg-[#11121A] px-6 py-12 text-slate-100">
            <div className="w-full max-w-md">
                {/* Application Logo and Name */}
                <div className="mb-8 flex flex-col items-center text-center">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600 shadow-lg shadow-violet-600/30">
                        <Sparkles size={26} className="text-white" />
                    </div>

                    <h1 className="text-3xl font-bold tracking-tight">FrameForge</h1>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="rounded-2xl border border-white/10 bg-[#191A25] p-7 shadow-2xl"
                >
                    {/* Heading */}
                    <h2 className="flex items-center gap-2 text-xl font-semibold">
                        {isReset ? (
                            <KeyRound size={20} className="text-violet-400" />
                        ) : (
                            <MailCheck size={20} className="text-violet-400" />
                        )}
                        {isReset ? "Choose a new password" : "Verify your email"}
                    </h2>
                    <p className="mt-1 mb-6 text-sm text-slate-400">
                        {isReset
                            ? "You'll be signed out everywhere, then you can sign in with it."
                            : "Press the button to finish setting up your account."}
                    </p>

                    {/* New Password and Confirmation (reset links only, until it's done) */}
                    {isReset && !doneMessage && (
                        <>
                            <div className="mb-5">
                                <label
                                    htmlFor="new-password"
                                    className="mb-2 block text-sm font-medium text-slate-300"
                                >
                                    New password
                                </label>

                                <input
                                    id="new-password"
                                    type="password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                    className={inputClass}
                                />
                                <p className="mt-2 text-xs text-slate-500">
                                    At least 8 characters.
                                </p>
                            </div>

                            <div className="mb-6">
                                <label
                                    htmlFor="confirm-password"
                                    className="mb-2 block text-sm font-medium text-slate-300"
                                >
                                    Confirm new password
                                </label>

                                <input
                                    id="confirm-password"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                    autoComplete="new-password"
                                    required
                                    className={inputClass}
                                />

                                {passwordsDiffer && (
                                    <p className="mt-2 text-xs text-red-300">
                                        The passwords don't match.
                                    </p>
                                )}
                            </div>
                        </>
                    )}

                    {/* the message once the password has changed */}
                    {doneMessage && (
                        <p
                            role="status"
                            className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
                        >
                            {doneMessage}
                        </p>
                    )}

                    {/* the server's message when the link doesn't work */}
                    {error && (
                        <p
                            role="alert"
                            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                        >
                            {error}
                        </p>
                    )}

                    {/* Main Button: verify, save the password, or (once done) go to sign in */}
                    {doneMessage ? (
                        <button type="button" onClick={onDone} className={buttonClass}>
                            Go to Sign In
                        </button>
                    ) : (
                        <button
                            type="submit"
                            disabled={isSubmitting || passwordsDiffer}
                            className={buttonClass}
                        >
                            {isSubmitting && <LoaderCircle size={18} className="animate-spin" />}
                            {isReset ? "Save New Password" : "Verify My Email"}
                        </button>
                    )}

                    {/* a way out if the link didn't work */}
                    {error && (
                        <button
                            type="button"
                            onClick={onDone}
                            className="mt-4 w-full text-center text-sm text-violet-400 hover:text-violet-300"
                        >
                            Back to sign in
                        </button>
                    )}
                </form>
            </div>
        </div>
    );
}

// makes the EmailLinkPage component available to other files
export default EmailLinkPage;