"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import {
    BrainCircuit,
    UserRound,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    CheckCircle2,
    ShieldCheck,
    Sparkles,
    Loader2,
} from "lucide-react";
import api from "@/app/lib/api";

const display = Bricolage_Grotesque({
    subsets: ["latin"],
    weight: ["600", "700", "800"],
});

const body = Instrument_Sans({
    subsets: ["latin"],
    weight: ["400", "500", "600"],
});

const FEATURES = [
    "AI-powered resume analysis",
    "Discover relevant job opportunities",
    "Track applications in one workspace",
];

type ApiError = {
    response?: {
        data?: unknown;
    };
};

function formatApiError(value: unknown): string[] {
    if (typeof value === "string") {
        return [value];
    }

    if (typeof value === "number") {
        return [String(value)];
    }

    if (Array.isArray(value)) {
        return value.flatMap(formatApiError);
    }

    if (value && typeof value === "object") {
        return Object.entries(value).flatMap(([key, nestedValue]) => {
            const messages = formatApiError(nestedValue);

            return messages.map((message) =>
                key === "non_field_errors" || key === "detail" || key === "error"
                    ? message
                    : `${key.replaceAll("_", " ")}: ${message}`
            );
        });
    }

    return [];
}

export default function RegisterPage() {
    const router = useRouter();
    const submittingRef = useRef(false);

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [username, setUsername] = useState("");
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [passwordConfirm, setPasswordConfirm] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const inputBase =
        "h-[52px] w-full rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-sm text-[#17172b] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-600 focus:ring-4 focus:ring-violet-600/10";

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (submittingRef.current) return;

        setError("");

        const cleanUsername = username.trim();
        const cleanFullName = fullName.trim();
        const cleanEmail = email.trim();

        if (!cleanFullName) {
            setError("Please enter your full name.");
            return;
        }

        if (!cleanUsername) {
            setError("Please enter a username.");
            return;
        }

        if (!cleanEmail) {
            setError("Please enter your email address.");
            return;
        }

        if (password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (password !== passwordConfirm) {
            setError("Passwords do not match.");
            return;
        }

        const nameParts = cleanFullName.split(/\s+/);

        submittingRef.current = true;
        setLoading(true);

        try {
            await api.post("/accounts/register/", {
                username: cleanUsername,
                email: cleanEmail,
                password,
                password_confirm: passwordConfirm,
                role: "CANDIDATE",
                first_name: nameParts[0] || "",
                last_name: nameParts.slice(1).join(" "),
            });

            router.push("/login?registered=true");
        } catch (err: unknown) {
            const data = (err as ApiError)?.response?.data;
            const messages = formatApiError(data);

            setError(
                messages.length > 0
                    ? messages.join(" | ")
                    : "Registration failed. Please check your connection and try again."
            );
        } finally {
            submittingRef.current = false;
            setLoading(false);
        }
    };

    return (
        <main className={`${body.className} min-h-screen bg-[#f7f8fc] text-[#17172b]`}>
            <div className="grid min-h-screen grid-cols-1 min-[1100px]:grid-cols-2">

                {/* Brand panel */}
                <section className="relative hidden min-h-screen flex-col overflow-hidden bg-[#17172b] px-12 py-10 text-white min-[1100px]:flex min-[1400px]:px-16">

                    <div
                        aria-hidden
                        className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl"
                    />

                    <div
                        aria-hidden
                        className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl"
                    />

                    <Link href="/" className="relative flex w-fit items-center gap-3">
                        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#d4f56a] text-[#17172b]">
                            <BrainCircuit size={25} />
                        </span>

                        <span className={`${display.className} text-2xl font-bold`}>
                            HireSense AI
                        </span>
                    </Link>

                    <div className="relative my-auto max-w-xl py-12">

                        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-violet-200">
                            <Sparkles size={16} />
                            Your career starts here
                        </div>

                        <h1 className={`${display.className} text-5xl font-bold leading-[1.1] tracking-tight min-[1400px]:text-6xl`}>
                            Build your future.
                            <span className="mt-2 block text-[#d4f56a]">
                                Find your opportunity.
                            </span>
                        </h1>

                        <p className="mt-7 max-w-md text-lg leading-8 text-slate-300">
                            Create your candidate account and experience
                            smarter recruitment with AI-powered resume
                            analysis and intelligent job matching.
                        </p>

                        <ul className="mt-10 space-y-5">
                            {FEATURES.map((item) => (
                                <li key={item} className="flex items-center gap-3">
                                    <CheckCircle2
                                        size={20}
                                        className="shrink-0 text-[#d4f56a]"
                                    />
                                    <span className="text-sm text-slate-200">
                                        {item}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur">
                            <div className="flex items-center gap-4">
                                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#d4f56a] text-[#17172b]">
                                    <BrainCircuit size={25} />
                                </div>

                                <div>
                                    <p className="text-sm text-slate-400">
                                        HireSense AI
                                    </p>
                                    <p className={`${display.className} mt-1 text-lg font-bold`}>
                                        Your next opportunity begins here.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <p className="relative text-xs text-slate-400">
                        © 2026 HireSense AI. All rights reserved.
                    </p>
                </section>

                {/* Registration panel */}
                <section className="flex min-h-screen w-full flex-col px-5 py-6 sm:px-10 sm:py-8 min-[1100px]:px-12 min-[1400px]:px-20">

                    <div className="flex items-center justify-between gap-3">

                        <Link
                            href="/"
                            className="flex shrink-0 items-center gap-2.5 min-[1100px]:invisible"
                        >
                            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#17172b] text-[#d4f56a]">
                                <BrainCircuit size={22} />
                            </span>

                            <span className={`${display.className} text-xl font-bold`}>
                                HireSense AI
                            </span>
                        </Link>

                        <p className="ml-auto text-right text-xs text-slate-500 sm:text-sm">
                            Already registered?{" "}
                            <Link
                                href="/login"
                                className="font-semibold text-violet-700 hover:text-violet-900"
                            >
                                Sign in
                            </Link>
                        </p>
                    </div>

                    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 sm:py-10">

                        <div className="mb-6 grid h-14 w-14 place-items-center rounded-2xl bg-violet-100 text-violet-700">
                            <UserRound size={26} />
                        </div>

                        <h2 className={`${display.className} text-3xl font-bold tracking-tight sm:text-4xl`}>
                            Create your account
                        </h2>

                        <p className="mt-3 text-sm leading-7 text-slate-500 sm:text-base">
                            Join HireSense AI and take the next step in your career.
                        </p>

                        <form onSubmit={handleSubmit} className="mt-7 space-y-4">


                            <div>
                                <label htmlFor="fullName" className="mb-2 block text-sm font-semibold text-slate-700">
                                    Full name
                                </label>

                                <div className="relative">
                                    <UserRound
                                        size={19}
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="fullName"
                                        name="fullName"
                                        type="text"
                                        required
                                        autoComplete="name"
                                        maxLength={150}
                                        placeholder="Enter your full name"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        className={inputBase}
                                    />
                                </div>
                            </div>


                            <div>
                                <label htmlFor="username" className="mb-2 block text-sm font-semibold text-slate-700">
                                    Username
                                </label>

                                <div className="relative">
                                    <UserRound
                                        size={19}
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="username"
                                        name="username"
                                        type="text"
                                        required
                                        autoComplete="username"
                                        maxLength={150}
                                        placeholder="Choose a username"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        className={inputBase}
                                    />
                                </div>
                            </div>


                            <div>
                                <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                                    Email address
                                </label>

                                <div className="relative">
                                    <Mail
                                        size={19}
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        required
                                        autoComplete="email"
                                        maxLength={254}
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className={inputBase}
                                    />
                                </div>
                            </div>


                            <div>
                                <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                                    Password
                                </label>

                                <div className="relative">
                                    <LockKeyhole
                                        size={19}
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        placeholder="Create a password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className={`${inputBase} pr-12`}
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((value) => !value)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-violet-700"
                                    >
                                        {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                                    </button>
                                </div>
                            </div>


                            <div>
                                <label htmlFor="passwordConfirm" className="mb-2 block text-sm font-semibold text-slate-700">
                                    Confirm password
                                </label>

                                <div className="relative">
                                    <LockKeyhole
                                        size={19}
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="passwordConfirm"
                                        name="passwordConfirm"
                                        type={showConfirmPassword ? "text" : "password"}
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        placeholder="Enter your password again"
                                        value={passwordConfirm}
                                        onChange={(e) => setPasswordConfirm(e.target.value)}
                                        className={`${inputBase} pr-12`}
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword((value) => !value)}
                                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                        className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-violet-700"
                                    >
                                        {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                                    </button>
                                </div>
                            </div>


                            {error && (
                                <div
                                    role="alert"
                                    aria-live="polite"
                                    className="break-words rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                >
                                    {error}
                                </div>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        Creating account...
                                    </>
                                ) : (
                                    <>
                                        Create candidate account
                                        <ArrowRight size={18} className="transition group-hover:translate-x-1" />
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-7 flex items-center justify-center gap-2 text-center text-xs text-slate-500 sm:text-sm">
                            <ShieldCheck size={17} className="shrink-0 text-emerald-600" />
                            Your account is protected with secure authentication.
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-500">
                        <span>© 2026 HireSense AI</span>
                        <span>AI-powered recruitment platform</span>
                    </div>
                </section>
            </div>
        </main>
    );
}
