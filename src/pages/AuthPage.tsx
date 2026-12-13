/*
    AuthPage.tsx

    Purpose:
    Displays the sign-in screen shown to anyone who isn't signed in, where they can
    also create an account.

    Responsibilities:
    - Switch between signing in, creating an account, and asking for a password reset link.
    - Send the details to the server, and show its message if something is wrong.
    - After signing up, ask the user to open the link emailed to them, and send it again if asked.
    - Tell App when the user has signed in, so it can load their data.

    Properties:
    - onSignedIn: Called after the user signs in or creates an account.
*/

// imports React's FormEvent type and useState hook
import { useState, type FormEvent } from "react";

// imports icons from the Lucide React library
import { KeyRound, LoaderCircle, LogIn, MailCheck, Sparkles, UserPlus } from "lucide-react";

// imports the functions that sign in, create accounts, and send emailed links,
// and the server's error type
import { requestPasswordReset, resendVerification, ServerError, signIn, signUp } from "../data/api";

// the three things this page's form can do
type AuthMode = "signIn" | "signUp" | "forgotPassword";

// the message shown when the server can't be reached at all
const OFFLINE_MESSAGE =
    "FrameForge couldn't reach its server. Check that the server is running, then try again.";

// turns a caught error into a message to show: the server's explanation, or the offline message
function describeError(caught: unknown): string {
    return caught instanceof ServerError ? caught.message : OFFLINE_MESSAGE;
}

// defines the information this component receives from App.tsx
interface AuthPageProps {
    onSignedIn: () => void;
}

// the shared look of every text box on this page
const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500";

// returns the look of a mode button, highlighted when its mode is chosen
function getModeButtonClass(isActive: boolean): string {
    return `rounded-lg py-2 text-sm font-medium transition ${
        isActive ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"
    }`;
}

// defines the AuthPage component
function AuthPage({ onSignedIn }: AuthPageProps) {
    // tracks whether the form signs in or creates an account
    const [mode, setMode] = useState<AuthMode>("signIn");

    // stores what the user has typed
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    // stores the message shown when something fails, or null when there is none
    const [error, setError] = useState<string | null>(null);

    // stores a message saying something worked (for example, "a link is on its way")
    const [notice, setNotice] = useState<string | null>(null);

    // tracks whether the form is waiting for the server, so it can't be sent twice
    const [isSubmitting, setIsSubmitting] = useState(false);

    // the email a verification link was just sent to after signing up (null until then),
    // which swaps the form for a "check your email" message
    const [linkSentTo, setLinkSentTo] = useState<string | null>(null);

    // becomes true when signing in is refused because the email isn't verified yet,
    // which shows a button for sending the link again
    const [needsVerification, setNeedsVerification] = useState(false);

    const isSignUp = mode === "signUp";
    const isForgotPassword = mode === "forgotPassword";

    // switches what the form does, clearing any old messages
    function switchMode(newMode: AuthMode) {
        setMode(newMode);
        setError(null);
        setNotice(null);
        setNeedsVerification(false);
    }

    // goes back to the sign-in form from the "check your email" message
    function backToSignIn() {
        setLinkSentTo(null);
        setPassword("");
        switchMode("signIn");
    }

    // signs in, creates the account, or asks for a reset link
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        // prevents the browser from refreshing the page
        event.preventDefault();

        setIsSubmitting(true);
        setError(null);
        setNotice(null);
        setNeedsVerification(false);

        try {
            if (isSignUp) {
                // nobody is signed in until the emailed link is opened
                setLinkSentTo(await signUp(name, email, password));
            } else if (isForgotPassword) {
                setNotice(await requestPasswordReset(email));
            } else {
                await signIn(email, password);
                onSignedIn();
                return;
            }
        } catch (caught) {
            setError(describeError(caught));

            // the password was right, but the email still needs verifying
            if (caught instanceof ServerError && caught.code === "email_not_verified") {
                setNeedsVerification(true);
            }
        }

        setIsSubmitting(false);
    }

    // asks the server to email the verification link again
    async function handleResend(address: string) {
        setIsSubmitting(true);
        setError(null);
        setNotice(null);

        try {
            setNotice(await resendVerification(address));
        } catch (caught) {
            setError(describeError(caught));
        }

        setIsSubmitting(false);
    }

    // returns the heading and line under it for the current mode
    function getHeading() {
        if (isSignUp) return ["Create your account", "Start organizing your creative projects."];
        if (isForgotPassword) {
            return ["Reset your password", "We'll email you a link for choosing a new one."];
        }
        return ["Welcome back", "Sign in to continue to your projects."];
    }

    const [heading, subheading] = getHeading();

    // the green message shown when something worked
    const noticeMessage = notice && (
        <p
            role="status"
            className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
        >
            {notice}
        </p>
    );

    // the red message shown when something fails
    const errorMessage = error && (
        <p
            role="alert"
            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
            {error}
        </p>
    );

    return (
        // fills the whole window, with the form in the middle
        <div className="flex min-h-screen items-center justify-center bg-[#11121A] px-6 py-12 text-slate-100">
            <div className="w-full max-w-md">
                {/* Application Logo and Name */}
                <div className="mb-8 flex flex-col items-center text-center">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600 shadow-lg shadow-violet-600/30">
                        <Sparkles size={26} className="text-white" />
                    </div>

                    <h1 className="text-3xl font-bold tracking-tight">FrameForge</h1>
                    <p className="mt-2 text-sm text-slate-400">
                        Plan, produce, and deliver creative projects together.
                    </p>
                </div>

                {/* CHECK YOUR EMAIL: shown after signing up, instead of the form */}
                {linkSentTo ? (
                    <div className="rounded-2xl border border-white/10 bg-[#191A25] p-7 text-center shadow-2xl">
                        <MailCheck size={36} className="mx-auto mb-4 text-violet-400" />
                        <h2 className="text-xl font-semibold">Check your email</h2>
                        <p className="mt-2 mb-6 text-sm text-slate-400">
                            We sent a link to{" "}
                            <span className="font-medium text-slate-200">{linkSentTo}</span>. Open
                            it to verify your email and sign in. If it isn't there in a minute or
                            two, check your spam folder.
                        </p>

                        {noticeMessage}
                        {errorMessage}

                        <button
                            type="button"
                            onClick={() => handleResend(linkSentTo)}
                            disabled={isSubmitting}
                            className="mb-3 w-full rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/5 disabled:cursor-wait disabled:opacity-60"
                        >
                            Send the link again
                        </button>

                        <button
                            type="button"
                            onClick={backToSignIn}
                            className="text-sm text-violet-400 hover:text-violet-300"
                        >
                            Back to sign in
                        </button>
                    </div>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        className="rounded-2xl border border-white/10 bg-[#191A25] p-7 shadow-2xl"
                    >
                        {/* Sign In and Create Account Buttons */}
                        <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-[#11121A] p-1">
                            <button
                                type="button"
                                onClick={() => switchMode("signIn")}
                                aria-pressed={mode === "signIn"}
                                className={getModeButtonClass(mode === "signIn")}
                            >
                                Sign In
                            </button>

                            <button
                                type="button"
                                onClick={() => switchMode("signUp")}
                                aria-pressed={isSignUp}
                                className={getModeButtonClass(isSignUp)}
                            >
                                Create Account
                            </button>
                        </div>

                        {/* Form Heading */}
                        <h2 className="text-xl font-semibold">{heading}</h2>
                        <p className="mt-1 mb-6 text-sm text-slate-400">{subheading}</p>

                        {/* Name (only when creating an account) */}
                        {isSignUp && (
                            <div className="mb-5">
                                <label
                                    htmlFor="auth-name"
                                    className="mb-2 block text-sm font-medium text-slate-300"
                                >
                                    Name
                                </label>

                                <input
                                    id="auth-name"
                                    type="text"
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    placeholder="Your name"
                                    autoComplete="name"
                                    required
                                    className={inputClass}
                                />
                            </div>
                        )}

                        {/* Email */}
                        <div className="mb-5">
                            <label
                                htmlFor="auth-email"
                                className="mb-2 block text-sm font-medium text-slate-300"
                            >
                                Email
                            </label>

                            <input
                                id="auth-email"
                                type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="you@example.com"
                                autoComplete="email"
                                required
                                className={inputClass}
                            />
                        </div>

                        {/* Password (not needed for a reset link) */}
                        {!isForgotPassword && (
                            <div className="mb-6">
                                {/* the label, with a "Forgot?" link beside it when signing in */}
                                <div className="mb-2 flex items-center justify-between">
                                    <label
                                        htmlFor="auth-password"
                                        className="block text-sm font-medium text-slate-300"
                                    >
                                        Password
                                    </label>

                                    {!isSignUp && (
                                        <button
                                            type="button"
                                            onClick={() => switchMode("forgotPassword")}
                                            className="text-xs text-violet-400 hover:text-violet-300"
                                        >
                                            Forgot your password?
                                        </button>
                                    )}
                                </div>

                                <input
                                    id="auth-password"
                                    type="password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    autoComplete={isSignUp ? "new-password" : "current-password"}
                                    minLength={isSignUp ? 8 : undefined}
                                    required
                                    className={inputClass}
                                />

                                {isSignUp && (
                                    <p className="mt-2 text-xs text-slate-500">
                                        At least 8 characters.
                                    </p>
                                )}
                            </div>
                        )}

                        {/* displays what worked, or the server's message when something fails */}
                        {noticeMessage}
                        {errorMessage}

                        {/* offers a new verification link when signing in was refused for one */}
                        {needsVerification && (
                            <button
                                type="button"
                                onClick={() => handleResend(email)}
                                disabled={isSubmitting}
                                className="mb-5 w-full rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/5 disabled:cursor-wait disabled:opacity-60"
                            >
                                Send the link again
                            </button>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 disabled:cursor-wait disabled:opacity-60"
                        >
                            {/* shows a spinning icon while waiting for the server */}
                            {isSubmitting ? (
                                <LoaderCircle size={18} className="animate-spin" />
                            ) : isSignUp ? (
                                <UserPlus size={18} />
                            ) : isForgotPassword ? (
                                <KeyRound size={18} />
                            ) : (
                                <LogIn size={18} />
                            )}
                            {isSignUp
                                ? "Create Account"
                                : isForgotPassword
                                  ? "Email Me a Link"
                                  : "Sign In"}
                        </button>

                        {/* a way back from the reset form */}
                        {isForgotPassword && (
                            <button
                                type="button"
                                onClick={() => switchMode("signIn")}
                                className="mt-4 w-full text-center text-sm text-violet-400 hover:text-violet-300"
                            >
                                Back to sign in
                            </button>
                        )}
                    </form>
                )}

                {/* Sample Account Hint (for trying FrameForge with the sample data) */}
                <p className="mt-6 text-center text-xs text-slate-500">
                    Trying it out? Sign in as{" "}
                    <span className="font-mono text-slate-300">alex@frameforge.test</span> with the
                    password <span className="font-mono text-slate-300">frameforge123</span>.
                </p>
            </div>
        </div>
    );
}

// makes the AuthPage component available to other files
export default AuthPage;