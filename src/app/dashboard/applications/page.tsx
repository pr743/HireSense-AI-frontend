"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    BriefcaseBusiness,
    Building2,
    CalendarDays,
    FileText,
    ArrowUpRight,
    ClipboardList,
    CheckCircle2,
    Clock3,
    XCircle,
    Send,
    Loader2,
    Sparkles,
    RefreshCw,
    Ban,
} from "lucide-react";
import api from "@/app/lib/api";

interface Application {
    id: number;
    candidate: number;
    candidate_name: string;
    job: number;
    job_title: string;
    company_name: string;
    resume: number;
    resume_filename: string;
    status: string;
    cover_letter: string;
    applied_at: string;
    updated_at: string;
}

interface ApplicationsResponse {
    count?: number;
    results?: Application[];
}

type ApplicationListResponse = Application[] | ApplicationsResponse;

const normalizeStatus = (status: string): string =>
    status.trim().toUpperCase();

const getApplications = (data: ApplicationListResponse): Application[] => {
    if (Array.isArray(data)) {
        return data;
    }

    return Array.isArray(data.results) ? data.results : [];
};

const getApiError = (err: unknown): string => {
    const error = err as {
        response?: {
            data?: Record<string, unknown>;
        };
        message?: string;
    };

    const data = error.response?.data;

    if (data) {
        if (typeof data.detail === "string") {
            return data.detail;
        }

        if (typeof data.error === "string") {
            return data.error;
        }

        for (const value of Object.values(data)) {
            if (typeof value === "string") {
                return value;
            }

            if (Array.isArray(value) && value.length > 0) {
                const firstMessage = value[0];

                if (typeof firstMessage === "string") {
                    return firstMessage;
                }
            }
        }
    }

    return error.message || "An unexpected error occurred. Please try again.";
};

async function getCsrfToken(): Promise<string> {
    const response = await api.get<{ csrfToken: string }>(
        "/accounts/login/"
    );

    const csrfToken = response.data?.csrfToken;

    if (!csrfToken) {
        throw new Error(
            "Unable to obtain CSRF token. Please refresh the page."
        );
    }

    return csrfToken;
}

export default function ApplicationsPage() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [withdrawingId, setWithdrawingId] = useState<number | null>(null);
    const [actionError, setActionError] = useState("");
    const [actionSuccess, setActionSuccess] = useState("");

    const fetchApplications = useCallback(async (showLoading = true) => {
        try {
            if (showLoading) {
                setLoading(true);
                setError("");
            }

            const response = await api.get<ApplicationListResponse>(
                "/applications/my-applications/"
            );

            setApplications(getApplications(response.data));
        } catch (err: unknown) {
            console.error("Failed to load applications:", err);

            const message = getApiError(err);

            if (showLoading) {
                setError(message);
            } else {
                setActionError(
                    `Application withdrawn, but the list could not refresh. ${message}`
                );
            }
        } finally {
            if (showLoading) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchApplications();
    }, [fetchApplications]);

    const withdrawApplication = async (applicationId: number) => {
        if (withdrawingId !== null) {
            return;
        }

        const application = applications.find(
            (item) => item.id === applicationId
        );

        if (
            !application ||
            normalizeStatus(application.status) !== "APPLIED"
        ) {
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to withdraw this application? This action cannot be undone."
        );

        if (!confirmed) {
            return;
        }

        try {
            setWithdrawingId(applicationId);
            setActionError("");
            setActionSuccess("");

            const csrfToken = await getCsrfToken();

            await api.patch(
                `/applications/${applicationId}/withdraw/`,
                {},
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            setApplications((previous) =>
                previous.map((item) =>
                    item.id === applicationId
                        ? { ...item, status: "WITHDRAWN" }
                        : item
                )
            );

            setActionSuccess(
                "Your application has been withdrawn successfully."
            );

            await fetchApplications(false);
        } catch (err: unknown) {
            console.error("Failed to withdraw application:", err);
            setActionError(getApiError(err));
        } finally {
            setWithdrawingId(null);
        }
    };

    const formatDate = (date: string) => {
        if (!date) {
            return "Date unavailable";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Date unavailable";
        }

        return parsedDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const getStatusStyle = (status: string) => {
        switch (normalizeStatus(status)) {
            case "APPLIED":
                return {
                    badge: "border-blue-200 bg-blue-50 text-blue-700",
                    icon: <Send size={14} />,
                    description: "Your application has been submitted.",
                };

            case "UNDER_REVIEW":
                return {
                    badge: "border-amber-200 bg-amber-50 text-amber-700",
                    icon: <Clock3 size={14} />,
                    description: "Your application is being reviewed.",
                };

            case "SHORTLISTED":
                return {
                    badge: "border-green-200 bg-green-50 text-green-700",
                    icon: <CheckCircle2 size={14} />,
                    description: "You have been shortlisted.",
                };

            case "INTERVIEW":
                return {
                    badge: "border-violet-200 bg-violet-50 text-violet-700",
                    icon: <CalendarDays size={14} />,
                    description: "Your application has reached the interview stage.",
                };

            case "SELECTED":
                return {
                    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
                    icon: <CheckCircle2 size={14} />,
                    description: "You have been selected for this position.",
                };

            case "REJECTED":
                return {
                    badge: "border-red-200 bg-red-50 text-red-700",
                    icon: <XCircle size={14} />,
                    description: "Your application was not selected.",
                };

            case "WITHDRAWN":
                return {
                    badge: "border-slate-200 bg-slate-100 text-slate-600",
                    icon: <XCircle size={14} />,
                    description: "This application has been withdrawn.",
                };

            default:
                return {
                    badge: "border-amber-200 bg-amber-50 text-amber-700",
                    icon: <Clock3 size={14} />,
                    description: "Your application status is being updated.",
                };
        }
    };

    const appliedCount = applications.filter(
        (item) => normalizeStatus(item.status) === "APPLIED"
    ).length;

    const reviewCount = applications.filter((item) =>
        ["UNDER_REVIEW", "SHORTLISTED", "INTERVIEW"].includes(
            normalizeStatus(item.status)
        )
    ).length;

    const selectedCount = applications.filter(
        (item) => normalizeStatus(item.status) === "SELECTED"
    ).length;

    if (loading) {
        return (
            <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10">
                <Loader2 size={32} className="animate-spin text-violet-600" />
                <p className="mt-4 text-sm font-medium text-slate-500">
                    Loading your applications...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-500">
                    <XCircle size={25} />
                </div>

                <h2 className="mt-4 text-lg font-bold text-[#17172b]">
                    Could not load applications
                </h2>

                <p className="mt-2 text-sm text-slate-500">{error}</p>

                <button
                    type="button"
                    onClick={() => fetchApplications()}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                >
                    <RefreshCw size={16} />
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-7xl space-y-7 pb-8">
            <section>
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-wide text-violet-600">
                    <ClipboardList size={17} />
                    CAREER ACTIVITY
                </div>

                <h1 className="font-[family-name:var(--font-bricolage)] text-3xl font-bold tracking-tight text-[#17172b] sm:text-4xl">
                    My Applications
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
                    Track your submitted applications, monitor recruitment
                    progress and stay updated on your opportunities.
                </p>
            </section>

            <section className="relative overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white shadow-lg sm:p-8">
                <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative z-10 max-w-2xl">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d4f56a]">
                        <Sparkles size={14} />
                        YOUR CAREER JOURNEY
                    </div>

                    <h2 className="font-[family-name:var(--font-bricolage)] text-2xl font-bold leading-tight sm:text-3xl">
                        Every application brings you
                        <span className="text-[#d4f56a]"> closer.</span>
                    </h2>

                    <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">
                        Keep track of your job applications in one place.
                        Check their latest status and prepare for the next
                        step in your career.
                    </p>

                    <Link
                        href="/dashboard/jobs"
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#d4f56a] px-5 py-3 text-sm font-bold text-[#17172b] transition hover:bg-[#c5e957]"
                    >
                        Explore More Jobs
                        <ArrowUpRight size={17} />
                    </Link>
                </div>

                <div className="pointer-events-none absolute bottom-5 right-8 hidden opacity-10 lg:block">
                    <BriefcaseBusiness size={145} strokeWidth={1} />
                </div>
            </section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    {
                        label: "TOTAL",
                        title: "Total Applications",
                        value: applications.length,
                        icon: <BriefcaseBusiness size={20} />,
                        color: "bg-violet-50 text-violet-600",
                    },
                    {
                        label: "SUBMITTED",
                        title: "Awaiting Review",
                        value: appliedCount,
                        icon: <Send size={20} />,
                        color: "bg-blue-50 text-blue-600",
                    },
                    {
                        label: "IN PROGRESS",
                        title: "Under Consideration",
                        value: reviewCount,
                        icon: <Clock3 size={20} />,
                        color: "bg-amber-50 text-amber-600",
                    },
                    {
                        label: "SUCCESS",
                        title: "Selected Applications",
                        value: selectedCount,
                        icon: <CheckCircle2 size={20} />,
                        color: "bg-green-50 text-green-600",
                    },
                ].map((stat) => (
                    <div
                        key={stat.label}
                        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
                    >
                        <div className="flex items-center justify-between">
                            <div
                                className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.color}`}
                            >
                                {stat.icon}
                            </div>
                            <span className="text-xs font-semibold text-slate-400">
                                {stat.label}
                            </span>
                        </div>

                        <p className="mt-5 text-3xl font-bold text-[#17172b]">
                            {stat.value}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                            {stat.title}
                        </p>
                    </div>
                ))}
            </section>

            <section>
                <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-bold tracking-widest text-violet-600">
                            APPLICATION HISTORY
                        </p>
                        <h2 className="mt-1 font-[family-name:var(--font-bricolage)] text-xl font-bold text-[#17172b] sm:text-2xl">
                            Your Applications
                        </h2>
                    </div>

                    <span className="inline-flex w-fit items-center gap-2 rounded-full bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">
                        <FileText size={14} />
                        {applications.length} records
                    </span>
                </div>

                {actionError && (
                    <div
                        role="alert"
                        className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {actionError}
                    </div>
                )}

                {actionSuccess && (
                    <div
                        role="status"
                        className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                    >
                        {actionSuccess}
                    </div>
                )}

                {applications.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50">
                            <BriefcaseBusiness
                                size={29}
                                className="text-violet-600"
                            />
                        </div>

                        <h2 className="mt-5 font-[family-name:var(--font-bricolage)] text-xl font-bold text-[#17172b]">
                            No applications yet
                        </h2>

                        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                            Your submitted job applications will appear here.
                            Start exploring opportunities that match your skills.
                        </p>

                        <Link
                            href="/dashboard/jobs"
                            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                        >
                            Explore Jobs
                            <ArrowUpRight size={16} />
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                        {applications.map((application) => {
                            const status = getStatusStyle(application.status);
                            const normalizedStatus = normalizeStatus(
                                application.status
                            );
                            const isWithdrawing =
                                withdrawingId === application.id;

                            return (
                                <article
                                    key={application.id}
                                    className="group flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/40 sm:p-6"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                                <Building2 size={21} />
                                            </div>

                                            <div className="min-w-0">
                                                <h3 className="break-words font-[family-name:var(--font-bricolage)] text-lg font-bold leading-snug text-[#17172b] transition group-hover:text-violet-700">
                                                    {application.job_title || "Job title unavailable"}
                                                </h3>
                                                <p className="mt-1 break-words text-sm font-medium text-violet-600">
                                                    {application.company_name || "Company unavailable"}
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide sm:text-xs ${status.badge}`}
                                        >
                                            {status.icon}
                                            {normalizedStatus.replaceAll("_", " ")}
                                        </span>
                                    </div>

                                    <div className="mt-5 rounded-xl bg-[#f7f8fc] p-3">
                                        <p className="text-xs leading-5 text-slate-600">
                                            {status.description}
                                        </p>
                                    </div>

                                    <div className="mt-5 grid grid-cols-1 gap-4 border-b border-slate-100 pb-5 sm:grid-cols-2">
                                        <div className="flex items-start gap-2.5">
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                                                <ClipboardList size={16} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                                    Application ID
                                                </p>
                                                <p className="mt-1 text-sm font-bold text-[#17172b]">
                                                    #{application.id}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-2.5">
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                                                <CalendarDays size={16} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                                    Applied On
                                                </p>
                                                <p className="mt-1 text-sm font-bold text-[#17172b]">
                                                    {formatDate(application.applied_at)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex min-w-0 items-start gap-2.5 sm:col-span-2">
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                                                <FileText size={16} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                                    Resume Submitted
                                                </p>
                                                <p className="mt-1 break-all text-sm font-medium text-[#17172b]">
                                                    {application.resume_filename || "Filename unavailable"}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {application.cover_letter && (
                                        <div className="mt-5">
                                            <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                                                <FileText
                                                    size={14}
                                                    className="text-violet-600"
                                                />
                                                Cover Letter
                                            </p>
                                            <div className="rounded-xl border border-slate-100 bg-[#f7f8fc] p-4">
                                                <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                                                    {application.cover_letter}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="mt-auto flex flex-col gap-3 pt-5">
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                            <p className="text-[11px] text-slate-400">
                                                Updated: {formatDate(application.updated_at)}
                                            </p>

                                            <Link
                                                href={`/dashboard/jobs/${application.job}`}
                                                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100"
                                            >
                                                View Job Details
                                                <ArrowUpRight size={15} />
                                            </Link>
                                        </div>

                                        {normalizedStatus === "APPLIED" && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    withdrawApplication(application.id)
                                                }
                                                disabled={withdrawingId !== null}
                                                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                {isWithdrawing ? (
                                                    <>
                                                        <Loader2
                                                            size={16}
                                                            className="animate-spin"
                                                        />
                                                        Withdrawing...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Ban size={16} />
                                                        Withdraw Application
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}
