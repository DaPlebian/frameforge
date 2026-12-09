/*
    AuthPage.tsx

    Purpose:
    Displays the sign-in screen shown to anyone who isn't signed in, where they can
    also create an account.

    Responsibilities:
    - Switch between signing in and creating an account.
    - Send the details to the server, and show its message if something is wrong.
    - Tell App when the user has signed in, so it can load their data.

    Properties:
    - onSignedIn: Called after the user signs in or creates an account.
*/

// imports React's FormEvent type and useState hook
import { useState, type FormEvent } from "react";

// imports icons from the Lucide React library
import { LoaderCircle, LogIn, Sparkles, UserPlus } from "lucide-react";

// imports the functions that sign in and create accounts, and the server's error type
import { ServerError, signIn, signUp } from "../data/api";

// the two things this page can do
type AuthMode = "signIn" | "signUp";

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

    // stores the message shown when signing in fails, or null when there is none
    const [error, setError] = useState<string | null>(null);

    // tracks whether the form is waiting for the server, so it can't be sent twice
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isSignUp = mode === "signUp";

    // switches between signing in and creating an account, clearing any old message
    function switchMode(newMode: AuthMode) {
        setMode(newMode);
        setError(null);
    }

    // signs in, or creates the account, then tells App
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        // prevents the browser from refreshing the page
        event.preventDefault();

        setIsSubmitting(true);
        setError(null);

        try {
            if (isSignUp) {
                await signUp(name, email, password);
            } else {
                await signIn(email, password);
            }

            onSignedIn();
        } catch (caught) {
            // shows the server's explanation, or says that the server couldn't be reached
            setError(
                caught instanceof ServerError
                    ? caught.message
                    : "FrameForge couldn't reach its server. Check that the server is running, then try again.",
            );
            setIsSubmitting(false);
        }
    }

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

                <form
                    onSubmit={handleSubmit}
                    className="rounded-2xl border border-white/10 bg-[#191A25] p-7 shadow-2xl"
                >
                    {/* Sign In and Create Account Buttons */}
                    <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-[#11121A] p-1">
                        <button
                            type="button"
                            onClick={() => switchMode("signIn")}
                            aria-pressed={!isSignUp}
                            className={getModeButtonClass(!isSignUp)}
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
                    <h2 className="text-xl font-semibold">
                        {isSignUp ? "Create your account" : "Welcome back"}
                    </h2>
                    <p className="mt-1 mb-6 text-sm text-slate-400">
                        {isSignUp
                            ? "Start organizing your creative projects."
                            : "Sign in to continue to your projects."}
                    </p>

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

                    {/* Password */}
                    <div className="mb-6">
                        <label
                            htmlFor="auth-password"
                            className="mb-2 block text-sm font-medium text-slate-300"
                        >
                            Password
                        </label>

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
                            <p className="mt-2 text-xs text-slate-500">At least 8 characters.</p>
                        )}
                    </div>

                    {/* displays the server's message when signing in fails */}
                    {error && (
                        <p
                            role="alert"
                            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                        >
                            {error}
                        </p>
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
                        ) : (
                            <LogIn size={18} />
                        )}
                        {isSignUp ? "Create Account" : "Sign In"}
                    </button>
                </form>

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