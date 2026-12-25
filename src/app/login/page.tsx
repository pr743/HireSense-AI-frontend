"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import {
    BrainCircuit,
    KeyRound,
    UserRound,
    Eye,
    EyeOff,
    ArrowRight,
    ShieldCheck,
    CheckCircle2,
    Loader2,
} from "lucide-react";
import axios from "axios";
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
    "Intelligent candidate and job matching",
    "Simplified recruitment management",
];

type UserRole = "ADMIN" | "CANDIDATE" | "RECRUITER";

type LoginUser = {
    id: number;
    username: string;
    email: string;
    role: UserRole;
};

type LoginResponse = {
    message: string;
    user: LoginUser;
};

type CsrfResponse = {
    csrfToken: string;
};

function getRoleDashboard(role: UserRole): string {
    switch (role) {
        case "ADMIN":
            return "/dashboard/admin";
        case "RECRUITER":
            return "/dashboard/recruiter";
        case "CANDIDATE":
            return "/dashboard";
        default:
            return "/dashboard";
    }
}

export default function LoginPage() {
    const router = useRouter();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (loading) return;

        setError("");
        setLoading(true);

        try {

            const csrfResponse = await api.get<CsrfResponse>(
                "/accounts/login/"
            );

            const csrfToken = csrfResponse.data?.csrfToken;

            if (!csrfToken) {
                throw new Error(
                    "Unable to obtain a security token. Please refresh and try again."
                );
            }


            const response = await api.post<LoginResponse>(
                "/accounts/login/",
                {
                    username: username.trim(),
                    password,
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );


            const user = response.data?.user;

            if (!user || !user.role) {
                throw new Error(
                    "The server returned incomplete account information."
                );
            }


            const allowedRoles: UserRole[] = [
                "ADMIN",
                "CANDIDATE",
                "RECRUITER",
            ];

            if (!allowedRoles.includes(user.role)) {
                throw new Error(
                    "Your account has an invalid role. Contact the administrator."
                );
            }


            router.replace(getRoleDashboard(user.role));
            router.refresh();

        } catch (err: unknown) {
            if (axios.isAxiosError(err)) {
                const statusCode = err.response?.status;
                const responseData = err.response?.data;

                if (statusCode === 400 || statusCode === 401) {
                    setError(
                        responseData?.error ||
                        responseData?.detail ||
                        "Invalid username or password."
                    );
                } else if (statusCode === 403) {
                    setError(
                        responseData?.error ||
                        responseData?.detail ||
                        "Your account cannot sign in. Please check your credentials or security token."
                    );
                } else if (statusCode === 429) {
                    setError(
                        "Too many login attempts. Please wait and try again."
                    );
                } else if (statusCode && statusCode >= 500) {
                    setError(
                        "The server encountered an error. Please try again later."
                    );
                } else if (!err.response) {
                    setError(
                        "Cannot connect to the server. Check your connection and try again."
                    );
                } else {
                    setError(
                        responseData?.error ||
                        responseData?.detail ||
                        "Login failed. Please try again."
                    );
                }
            } else if (err instanceof Error) {
                setError(err.message);
            } else {
                setError("An unexpected error occurred. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }

    const inputBase =
        "h-[52px] w-full rounded-xl border border-slate-200 bg-white pl-12 text-sm text-[#17172b] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-600 focus:ring-4 focus:ring-violet-600/15 disabled:cursor-not-allowed disabled:opacity-60";

    return (
        <main
            className={`${body.className} min-h-screen bg-[#f7f8fc] text-[#17172b]`}
        >
            <div className="grid min-h-screen grid-cols-1 min-[1100px]:grid-cols-2">


                <section className="relative hidden min-h-screen flex-col overflow-hidden bg-[#17172b] px-12 py-10 text-white min-[1100px]:flex min-[1400px]:px-16">

                    <div
                        aria-hidden
                        className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl"
                    />

                    <div
                        aria-hidden
                        className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl"
                    />

                    <Link
                        href="/"
                        className="relative flex w-fit items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d4f56a]"
                    >
                        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#d4f56a] text-[#17172b]">
                            <BrainCircuit size={25} />
                        </span>

                        <span className={`${display.className} text-2xl font-bold`}>
                            HireSense AI
                        </span>
                    </Link>

                    <div className="relative my-auto max-w-xl py-12">

                        <h1
                            className={`${display.className} text-5xl font-bold leading-[1.1] tracking-tight min-[1400px]:text-6xl`}
                        >
                            Find the right talent.

                            <span className="mt-2 block text-[#d4f56a]">
                                Make smarter hires.
                            </span>
                        </h1>

                        <p className="mt-7 max-w-md text-lg leading-8 text-slate-300">
                            Analyze resumes, surface relevant skills, and match
                            qualified candidates to the right roles.
                        </p>

                        <ul className="mt-10 space-y-4">
                            {FEATURES.map((item) => (
                                <li
                                    key={item}
                                    className="flex items-center gap-3"
                                >
                                    <CheckCircle2
                                        size={20}
                                        aria-hidden
                                        className="shrink-0 text-[#d4f56a]"
                                    />

                                    <span className="text-sm text-slate-200">
                                        {item}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <p className="relative text-xs text-slate-400">
                        © 2026 HireSense AI. All rights reserved.
                    </p>
                </section>


                <section className="flex min-h-screen w-full flex-col px-5 py-6 sm:px-10 sm:py-8 min-[1100px]:px-12 min-[1400px]:px-20">


                    <div className="flex w-full items-center justify-between gap-3">

                        <Link
                            href="/"
                            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600 min-[1100px]:invisible"
                        >
                            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#17172b] text-[#d4f56a]">
                                <BrainCircuit size={22} />
                            </span>

                            <span className={`${display.className} text-xl font-bold`}>
                                HireSense AI
                            </span>
                        </Link>

                        <p className="text-right text-xs text-slate-500 sm:text-sm">
                            New to HireSense?{" "}

                            <Link
                                href="/register"
                                className="font-semibold text-violet-700 underline-offset-4 hover:text-violet-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                            >
                                Create account
                            </Link>
                        </p>
                    </div>


                    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">

                        <div className="mb-7 grid h-14 w-14 place-items-center rounded-2xl bg-violet-100 text-violet-700">
                            <KeyRound size={26} />
                        </div>

                        <h2
                            className={`${display.className} text-3xl font-bold tracking-tight sm:text-4xl`}
                        >
                            Welcome back
                        </h2>

                        <p className="mt-3 text-sm leading-7 text-slate-500 sm:text-base">
                            Sign in to your HireSense AI workspace.
                        </p>

                        <form
                            onSubmit={handleLogin}
                            className="mt-8 space-y-5"
                            aria-busy={loading}
                        >


                            <div>
                                <label
                                    htmlFor="username"
                                    className="mb-2 block text-sm font-semibold text-slate-700"
                                >
                                    Username
                                </label>

                                <div className="relative">

                                    <UserRound
                                        size={19}
                                        aria-hidden
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="username"
                                        name="username"
                                        type="text"
                                        required
                                        autoFocus
                                        autoComplete="username"
                                        maxLength={150}
                                        disabled={loading}
                                        placeholder="Enter your username"
                                        value={username}
                                        onChange={(e) =>
                                            setUsername(e.target.value)
                                        }
                                        className={`${inputBase} pr-4`}
                                    />
                                </div>
                            </div>


                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-2 block text-sm font-semibold text-slate-700"
                                >
                                    Password
                                </label>

                                <div className="relative">

                                    <KeyRound
                                        size={19}
                                        aria-hidden
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        autoComplete="current-password"
                                        disabled={loading}
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                        className={`${inputBase} pr-12`}
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword((value) => !value)
                                        }
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        aria-pressed={showPassword}
                                        className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"
                                    >
                                        {showPassword ? (
                                            <EyeOff size={19} />
                                        ) : (
                                            <Eye size={19} />
                                        )}
                                    </button>
                                </div>
                            </div>


                            <div aria-live="polite">
                                {error && (
                                    <div
                                        role="alert"
                                        className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                    >
                                        {error}
                                    </div>
                                )}
                            </div>


                            <button
                                type="submit"
                                disabled={loading || !username.trim() || !password}
                                className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading ? (
                                    <>
                                        <Loader2
                                            size={18}
                                            className="animate-spin motion-reduce:animate-none"
                                        />
                                        Signing in...
                                    </>
                                ) : (
                                    <>
                                        Sign in

                                        <ArrowRight
                                            size={18}
                                            className="transition group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                                        />
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-8 flex items-center justify-center gap-2 text-center text-xs text-slate-500 sm:text-sm">
                            <ShieldCheck
                                size={17}
                                aria-hidden
                                className="shrink-0 text-emerald-600"
                            />

                            Secure sign-in with protected access
                        </div>
                    </div>


                    <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-500">
                        <span>© 2026 HireSense AI</span>
                        <span>AI-powered recruitment platform</span>
                    </div>
                </section>
            </div>
        </main>
    );
}
