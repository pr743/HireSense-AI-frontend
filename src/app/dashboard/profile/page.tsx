"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    User,
    Mail,
    ShieldCheck,
    Save,
    Loader2,
    AlertCircle,
    CheckCircle2,
    AtSign,
    Sparkles,
    LockKeyhole,
    RefreshCw,
} from "lucide-react";
import api from "@/app/lib/api";

interface UserProfile {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    role: string;
}

const getApiError = (err: unknown): string => {
    const error = err as {
        response?: {
            status?: number;
            data?: Record<string, unknown>;
        };
        message?: string;
    };

    const data = error.response?.data;

    if (error.response?.status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (error.response?.status === 403) {
        return "You do not have permission to perform this action.";
    }

    if (data) {
        if (typeof data.detail === "string") {
            return data.detail;
        }

        if (typeof data.error === "string") {
            return data.error;
        }

        const messages = Object.entries(data)
            .map(([field, value]) => {
                const message = Array.isArray(value)
                    ? value.join(", ")
                    : typeof value === "string"
                        ? value
                        : "";

                return message ? `${field}: ${message}` : "";
            })
            .filter(Boolean);

        if (messages.length > 0) {
            return messages.join(" | ");
        }
    }

    return error.message || "An unexpected error occurred. Please try again.";
}

async function getCsrfToken(): Promise<string> {
    const response = await api.get<{ csrfToken: string }>(
        "/accounts/login/"
    );

    if (!response.data?.csrfToken) {
        throw new Error(
            "Unable to obtain CSRF token. Please refresh the page."
        );
    }

    return response.data.csrfToken;
}

export default function ProfilePage() {
    const router = useRouter();

    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchProfile = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get<UserProfile>(
                "/accounts/profile/"
            );

            const data = response.data;

            setProfile(data);
            setFirstName(data.first_name || "");
            setLastName(data.last_name || "");
            setEmail(data.email || "");
        } catch (err: unknown) {
            console.error("Failed to load profile:", err);

            const apiError = err as {
                response?: {
                    status?: number;
                };
            };

            if (apiError.response?.status === 401) {
                router.replace("/login");
                return;
            }

            setError(getApiError(err));
        } finally {
            setLoading(false);
        }
    }, [router]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchProfile();
    }, [fetchProfile]);

    const handleSave = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (saving || !profile) {
            return;
        }

        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const csrfToken = await getCsrfToken();

            const response = await api.patch<UserProfile>(
                "/accounts/profile/",
                {
                    first_name: firstName.trim(),
                    last_name: lastName.trim(),
                    email: email.trim(),
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            const updatedProfile = response.data;

            setProfile(updatedProfile);
            setFirstName(updatedProfile.first_name || "");
            setLastName(updatedProfile.last_name || "");
            setEmail(updatedProfile.email || "");

            setSuccess("Your profile has been updated successfully.");
        } catch (err: unknown) {
            console.error("Failed to update profile:", err);

            const apiError = err as {
                response?: {
                    status?: number;
                };
            };

            if (apiError.response?.status === 401) {
                router.replace("/login");
                return;
            }

            setError(getApiError(err));
        } finally {
            setSaving(false);
        }
    };

    const dashboardPath =
        profile?.role === "ADMIN"
            ? "/dashboard/admin"
            : profile?.role === "RECRUITER"
                ? "/dashboard/recruiter"
                : "/dashboard";

    const displayName = profile
        ? `${profile.first_name || profile.username} ${profile.last_name || ""}`.trim()
        : "";

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <Loader2
                        className="animate-spin text-violet-600"
                        size={34}
                    />
                    <p className="text-sm font-medium text-slate-500">
                        Loading your profile...
                    </p>
                </div>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="mx-auto max-w-2xl px-4 py-16">
                <div className="rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
                    <AlertCircle
                        className="mx-auto mb-4 text-red-500"
                        size={38}
                    />

                    <h2 className="text-xl font-bold text-[#17172b]">
                        Unable to load profile
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        {error || "Please try again."}
                    </p>

                    <button
                        type="button"
                        onClick={fetchProfile}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                    >
                        <RefreshCw size={16} />
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 pb-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Link
                        href={dashboardPath}
                        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-600"
                    >
                        <ArrowLeft size={17} />
                        Back to Dashboard
                    </Link>

                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                            <User size={22} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-[#17172b] sm:text-3xl">
                                My Profile
                            </h1>
                            <p className="mt-1 text-sm text-slate-500">
                                Manage your personal account information.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-start rounded-full border border-lime-200 bg-lime-50 px-4 py-2">
                    <ShieldCheck size={16} className="text-[#17172b]" />
                    <span className="text-xs font-bold text-[#17172b]">
                        Account Protected
                    </span>
                </div>
            </div>

            <section className="relative overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white sm:p-8">
                <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-600/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 right-1/3 h-52 w-52 rounded-full bg-lime-300/10 blur-3xl" />

                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl border border-white/20 bg-white/10 text-lime-300">
                        <User size={38} />
                    </div>

                    <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-lime-300 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#17172b]">
                                {profile.role}
                            </span>
                            <span className="text-xs text-slate-400">
                                HireSense AI Account
                            </span>
                        </div>

                        <h2 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
                            {displayName}
                        </h2>

                        <p className="mt-2 flex items-center gap-2 break-all text-sm text-slate-300">
                            <Mail size={15} className="shrink-0" />
                            {profile.email}
                        </p>
                    </div>

                    <div className="hidden h-16 w-16 items-center justify-center rounded-2xl bg-white/5 text-lime-300 sm:flex">
                        <Sparkles size={30} />
                    </div>
                </div>
            </section>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    <p className="break-words">{error}</p>
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                >
                    <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                    <p>{success}</p>
                </div>
            )}

            <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
                <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-5 py-5 sm:px-8">
                        <h3 className="text-lg font-bold text-[#17172b]">
                            Personal Information
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Update the information associated with your account.
                        </p>
                    </div>

                    <form
                        onSubmit={handleSave}
                        className="space-y-6 p-5 sm:p-8"
                    >
                        <div>
                            <label
                                htmlFor="username"
                                className="mb-2 block text-sm font-semibold text-slate-700"
                            >
                                Username
                            </label>

                            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
                                <AtSign
                                    size={18}
                                    className="shrink-0 text-slate-400"
                                />
                                <input
                                    id="username"
                                    value={profile.username}
                                    disabled
                                    className="min-w-0 w-full bg-transparent text-sm font-medium text-slate-500 outline-none"
                                />
                                <LockKeyhole
                                    size={16}
                                    className="shrink-0 text-slate-400"
                                />
                            </div>

                            <p className="mt-2 text-xs text-slate-400">
                                Your username cannot be changed.
                            </p>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="firstName"
                                    className="mb-2 block text-sm font-semibold text-slate-700"
                                >
                                    First Name
                                </label>

                                <input
                                    id="firstName"
                                    type="text"
                                    value={firstName}
                                    onChange={(e) =>
                                        setFirstName(e.target.value)
                                    }
                                    required
                                    maxLength={150}
                                    autoComplete="given-name"
                                    placeholder="Enter first name"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="lastName"
                                    className="mb-2 block text-sm font-semibold text-slate-700"
                                >
                                    Last Name
                                </label>

                                <input
                                    id="lastName"
                                    type="text"
                                    value={lastName}
                                    onChange={(e) =>
                                        setLastName(e.target.value)
                                    }
                                    maxLength={150}
                                    autoComplete="family-name"
                                    placeholder="Enter last name"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="email"
                                className="mb-2 block text-sm font-semibold text-slate-700"
                            >
                                Email Address
                            </label>

                            <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3.5 transition focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-500/10">
                                <Mail
                                    size={18}
                                    className="shrink-0 text-slate-400"
                                />

                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) =>
                                        setEmail(e.target.value)
                                    }
                                    required
                                    maxLength={254}
                                    autoComplete="email"
                                    placeholder="Enter email address"
                                    className="min-w-0 w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Account Role
                            </label>

                            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
                                <ShieldCheck
                                    size={19}
                                    className="shrink-0 text-violet-600"
                                />
                                <span className="text-sm font-semibold text-slate-700">
                                    {profile.role}
                                </span>
                                <span className="ml-auto rounded-full bg-violet-100 px-3 py-1 text-[10px] font-bold text-violet-700">
                                    Verified
                                </span>
                            </div>

                            <p className="mt-2 text-xs text-slate-400">
                                Your account role is managed by the administrator.
                            </p>
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => {
                                    setFirstName(profile.first_name || "");
                                    setLastName(profile.last_name || "");
                                    setEmail(profile.email || "");
                                    setError("");
                                    setSuccess("");
                                }}
                                disabled={saving}
                                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                                Reset Changes
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving ? (
                                    <Loader2
                                        size={18}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Save size={18} />
                                )}
                                {saving ? "Saving Changes..." : "Save Changes"}
                            </button>
                        </div>
                    </form>
                </section>

                <aside className="space-y-5">
                    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-100 text-[#17172b]">
                            <ShieldCheck size={22} />
                        </div>

                        <h3 className="font-bold text-[#17172b]">
                            Account Security
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            Your account information is protected through authenticated
                            access. Keep your login credentials private.
                        </p>
                    </div>

                    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                        <h3 className="font-bold text-[#17172b]">
                            Profile Information
                        </h3>

                        <div className="mt-5 space-y-4">
                            <div className="flex items-start justify-between gap-3">
                                <span className="text-xs text-slate-500">
                                    Account ID
                                </span>
                                <span className="text-sm font-bold text-slate-700">
                                    #{profile.id}
                                </span>
                            </div>

                            <div className="h-px bg-slate-100" />

                            <div className="flex items-start justify-between gap-3">
                                <span className="text-xs text-slate-500">
                                    Username
                                </span>
                                <span className="max-w-[150px] break-all text-right text-sm font-semibold text-slate-700">
                                    {profile.username}
                                </span>
                            </div>

                            <div className="h-px bg-slate-100" />

                            <div className="flex items-start justify-between gap-3">
                                <span className="text-xs text-slate-500">
                                    Role
                                </span>
                                <span className="text-sm font-semibold text-violet-700">
                                    {profile.role}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-3xl bg-[#17172b] p-5 text-white sm:p-6">
                        <Sparkles size={22} className="mb-3 text-lime-300" />

                        <h3 className="font-bold">
                            Keep your profile updated
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-slate-300">
                            Accurate contact information helps maintain reliable
                            communication across HireSense AI.
                        </p>
                    </div>
                </aside>
            </div>
        </div>
    );
}
