"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/app/lib/api";
import {
    BriefcaseBusiness,
    MapPin,
    CalendarDays,
    RefreshCw,
    Plus,
    Pencil,
    Trash2,
    Building2,
    Clock,
    Sparkles,
    AlertCircle,
    CheckCircle2,
    Loader2,
    FileText,
    Search,
    X,
    Lock,
} from "lucide-react";

interface Job {
    id: number;
    title: string;
    company_name: string;
    location: string;
    description: string;
    job_type: string;
    experience_level: string;
    required_skills: string[];
    optional_skills: string[];
    salary_min: string | null;
    salary_max: string | null;
    application_deadline: string;
    status: string;
    recruiter: number;
    application_count?: number;
}

interface ApiError {
    response?: {
        data?: Record<string, unknown>;
    };
    message?: string;
}

interface JobListResponse {
    results?: Job[];
}

function formatDate(date: string) {
    if (!date) return "Not specified";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return date;
    }

    return parsedDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function formatLabel(value: string) {
    return value ? value.replaceAll("_", " ") : "Not specified";
}

function getStatusStyle(status: string) {
    switch (status) {
        case "PUBLISHED":
            return "border-green-100 bg-green-50 text-green-700";
        case "DRAFT":
            return "border-slate-200 bg-slate-100 text-slate-600";
        case "CLOSED":
            return "border-red-100 bg-red-50 text-red-700";
        default:
            return "border-violet-100 bg-violet-50 text-violet-700";
    }
}

function getApiError(error: unknown, fallback: string): string {
    const apiError = error as ApiError;
    const data = apiError.response?.data;

    if (data) {
        if (typeof data.detail === "string") {
            return data.detail;
        }

        if (typeof data.message === "string") {
            return data.message;
        }

        const messages = Object.entries(data).flatMap(([field, value]) => {
            if (typeof value === "string") {
                return [`${field}: ${value}`];
            }

            if (Array.isArray(value)) {
                return value
                    .map((item) =>
                        typeof item === "string" ? `${field}: ${item}` : ""
                    )
                    .filter(Boolean);
            }

            return [];
        });

        if (messages.length > 0) {
            return messages.join(" ");
        }
    }

    return apiError.message || fallback;
}

function normalizeJobs(data: Job[] | JobListResponse): Job[] {
    if (Array.isArray(data)) {
        return data;
    }

    if (data && Array.isArray(data.results)) {
        return data.results;
    }

    return [];
}

async function getCsrfToken(): Promise<string> {
    const response = await api.get<{ csrfToken: string }>(
        "/accounts/login/"
    );

    const csrfToken = response.data?.csrfToken;

    if (!csrfToken) {
        throw new Error(
            "Unable to obtain CSRF token. Please refresh the page and try again."
        );
    }

    return csrfToken;
}

export default function RecruiterJobsPage() {
    const router = useRouter();

    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [closingId, setClosingId] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [search, setSearch] = useState("");

    const requestSequence = useRef(0);

    const loadJobs = useCallback(async () => {
        const requestId = ++requestSequence.current;

        try {
            setLoading(true);
            setError("");

            const response = await api.get<Job[] | JobListResponse>("/jobs/");

            if (requestId !== requestSequence.current) {
                return;
            }

            setJobs(normalizeJobs(response.data));
        } catch (err: unknown) {
            if (requestId !== requestSequence.current) {
                return;
            }

            setError(getApiError(err, "Unable to load jobs."));
        } finally {
            if (requestId === requestSequence.current) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadJobs();

        return () => {
            requestSequence.current += 1;
        };
    }, [loadJobs]);

    const deleteJob = async (job: Job) => {
        if (
            typeof job.application_count === "number" &&
            job.application_count > 0
        ) {
            setError(
                "This job has applications. Close it instead of deleting it to preserve recruitment history."
            );
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete "${job.title}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            setDeletingId(job.id);
            setError("");
            setSuccess("");

            const csrfToken = await getCsrfToken();

            await api.delete(`/jobs/${job.id}/`, {
                headers: {
                    "X-CSRFToken": csrfToken,
                },
            });

            setJobs((previous) =>
                previous.filter((item) => item.id !== job.id)
            );

            setSuccess(`"${job.title}" was deleted successfully.`);
        } catch (err: unknown) {
            setError(
                getApiError(
                    err,
                    "Unable to delete this job. It may have existing applications."
                )
            );
        } finally {
            setDeletingId(null);
        }
    };

    const closeJob = async (job: Job) => {
        if (job.status === "CLOSED") return;

        const confirmed = window.confirm(
            `Are you sure you want to close "${job.title}"? Candidates will no longer be able to apply.`
        );

        if (!confirmed) return;

        try {
            setClosingId(job.id);
            setError("");
            setSuccess("");

            const csrfToken = await getCsrfToken();

            await api.patch(
                `/jobs/${job.id}/`,
                {
                    status: "CLOSED",
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            setJobs((previous) =>
                previous.map((item) =>
                    item.id === job.id
                        ? { ...item, status: "CLOSED" }
                        : item
                )
            );

            setSuccess(`"${job.title}" was closed successfully.`);
        } catch (err: unknown) {
            setError(getApiError(err, "Unable to close this job."));
        } finally {
            setClosingId(null);
        }
    };

    const filteredJobs = jobs.filter((job) => {
        const query = search.toLowerCase().trim();

        if (!query) return true;

        return (
            job.title?.toLowerCase().includes(query) ||
            job.company_name?.toLowerCase().includes(query) ||
            job.location?.toLowerCase().includes(query) ||
            job.status?.toLowerCase().includes(query)
        );
    });

    const publishedCount = jobs.filter(
        (job) => job.status === "PUBLISHED"
    ).length;

    const draftCount = jobs.filter(
        (job) => job.status === "DRAFT"
    ).length;

    const closedCount = jobs.filter(
        (job) => job.status === "CLOSED"
    ).length;

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6 pb-10 sm:space-y-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-violet-600">
                        <BriefcaseBusiness size={15} />
                        Recruiter Workspace
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight text-[#17172b] sm:text-3xl">
                        Manage Jobs
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                        Create, update, and manage your job opportunities.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={loadJobs}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    <button
                        onClick={() =>
                            router.push("/dashboard/recruiter/jobs/create")
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700"
                    >
                        <Plus size={17} />
                        Create Job
                    </button>
                </div>
            </div>

            <section className="relative overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white sm:p-8">
                <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-600/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-lime-300/10 blur-3xl" />

                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="max-w-2xl">
                        <div className="mb-3 flex items-center gap-2 text-lime-300">
                            <Sparkles size={17} />
                            <span className="text-xs font-bold uppercase tracking-widest">
                                Job Management
                            </span>
                        </div>

                        <h2 className="text-2xl font-bold leading-tight sm:text-3xl">
                            Your opportunities.
                            <span className="text-lime-300"> Your next hire.</span>
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-slate-300">
                            Keep your job listings organized and manage your
                            recruitment pipeline.
                        </p>
                    </div>

                    <div className="flex h-20 w-20 shrink-0 items-center justify-center self-start rounded-3xl border border-white/10 bg-white/5 text-lime-300 sm:h-24 sm:w-24 sm:self-center">
                        <BriefcaseBusiness size={42} strokeWidth={1.4} />
                    </div>
                </div>
            </section>

            {error && (
                <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    <p className="break-words">{error}</p>
                </div>
            )}

            {success && (
                <div className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                    <p>{success}</p>
                </div>
            )}

            <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {[
                    {
                        label: "Total Jobs",
                        value: jobs.length,
                        icon: BriefcaseBusiness,
                        color: "bg-violet-100 text-violet-700",
                    },
                    {
                        label: "Published",
                        value: publishedCount,
                        icon: CheckCircle2,
                        color: "bg-green-100 text-green-700",
                    },
                    {
                        label: "Drafts",
                        value: draftCount,
                        icon: FileText,
                        color: "bg-amber-100 text-amber-700",
                    },
                    {
                        label: "Closed",
                        value: closedCount,
                        icon: Clock,
                        color: "bg-slate-100 text-slate-600",
                    },
                ].map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-medium text-slate-500 sm:text-sm">
                                    {stat.label}
                                </p>

                                <div className={`rounded-xl p-2.5 ${stat.color}`}>
                                    <Icon size={19} />
                                </div>
                            </div>

                            <p className="mt-3 text-2xl font-bold text-[#17172b] sm:text-3xl">
                                {stat.value}
                            </p>
                        </div>
                    );
                })}
            </section>

            <section>
                <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-[#17172b]">
                            Your Job Listings
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            {filteredJobs.length} of {jobs.length} jobs displayed
                        </p>
                    </div>

                    <div className="relative w-full sm:max-w-sm">
                        <Search
                            size={18}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search jobs, company, location..."
                            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white">
                        <Loader2 size={32} className="animate-spin text-violet-600" />
                        <p className="text-sm font-medium text-slate-500">
                            Loading your job listings...
                        </p>
                    </div>
                ) : filteredJobs.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-white px-5 py-14 text-center shadow-sm">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                            {search ? (
                                <Search size={30} />
                            ) : (
                                <BriefcaseBusiness size={30} />
                            )}
                        </div>

                        <h3 className="text-lg font-bold text-[#17172b]">
                            {search ? "No matching jobs" : "No jobs found"}
                        </h3>

                        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                            {search
                                ? "Try a different search term or clear your search."
                                : "You haven't created any job postings yet. Create your first opportunity to get started."}
                        </p>

                        {search ? (
                            <button
                                onClick={() => setSearch("")}
                                className="mt-5 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                Clear Search
                            </button>
                        ) : (
                            <button
                                onClick={() =>
                                    router.push("/dashboard/recruiter/jobs/create")
                                }
                                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-700"
                            >
                                <Plus size={17} />
                                Create Your First Job
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid gap-5 lg:grid-cols-2">
                        {filteredJobs.map((job) => {
                            const hasApplications =
                                typeof job.application_count === "number" &&
                                job.application_count > 0;

                            return (
                                <article
                                    key={job.id}
                                    className="flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                                            <BriefcaseBusiness size={23} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <h3 className="break-words text-base font-bold leading-6 text-[#17172b] sm:text-lg">
                                                {job.title}
                                            </h3>

                                            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                                                <Building2 size={14} className="shrink-0" />
                                                <span className="break-words">
                                                    {job.company_name}
                                                </span>
                                            </p>
                                        </div>

                                        <span
                                            className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${getStatusStyle(job.status)}`}
                                        >
                                            {formatLabel(job.status)}
                                        </span>
                                    </div>

                                    <div className="mt-5 flex flex-wrap gap-x-4 gap-y-3 text-xs text-slate-500">
                                        <span className="inline-flex items-center gap-1.5">
                                            <MapPin size={14} className="text-violet-500" />
                                            {job.location || "Location not specified"}
                                        </span>

                                        <span className="inline-flex items-center gap-1.5">
                                            <BriefcaseBusiness size={14} className="text-violet-500" />
                                            {formatLabel(job.job_type)}
                                        </span>

                                        <span className="inline-flex items-center gap-1.5">
                                            <Clock size={14} className="text-violet-500" />
                                            {formatLabel(job.experience_level)}
                                        </span>
                                    </div>

                                    <p className="mt-5 line-clamp-3 text-sm leading-6 text-slate-600">
                                        {job.description}
                                    </p>

                                    <div className="mt-5">
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                            Required Skills
                                        </p>

                                        <div className="mt-2 flex flex-wrap gap-2">
                                            {(job.required_skills || []).length > 0 ? (
                                                job.required_skills.map((skill) => (
                                                    <span
                                                        key={skill}
                                                        className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700"
                                                    >
                                                        {skill}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-xs text-slate-400">
                                                    No required skills specified
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {(job.optional_skills || []).length > 0 && (
                                        <div className="mt-4">
                                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                                Optional Skills
                                            </p>

                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {job.optional_skills.map((skill) => (
                                                    <span
                                                        key={skill}
                                                        className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600"
                                                    >
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                Salary Range
                                            </p>

                                            <p className="mt-1 text-sm font-bold text-[#17172b]">
                                                {job.salary_min || "—"} - {job.salary_max || "—"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                Application Deadline
                                            </p>

                                            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                                                <CalendarDays size={14} className="text-violet-500" />
                                                {formatDate(job.application_deadline)}
                                            </p>
                                        </div>
                                    </div>

                                    {hasApplications && (
                                        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                                            <Lock size={15} className="mt-0.5 shrink-0" />
                                            <p>
                                                This job has {job.application_count} application(s).
                                                Close it instead of deleting it to preserve application history.
                                            </p>
                                        </div>
                                    )}

                                    <div className="mt-auto flex flex-col gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                                        <span className="text-xs text-slate-400">
                                            Job ID: #{job.id}
                                        </span>

                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                onClick={() =>
                                                    router.push(
                                                        `/dashboard/recruiter/jobs/${job.id}/edit`
                                                    )
                                                }
                                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-violet-200 px-4 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 sm:flex-none"
                                            >
                                                <Pencil size={15} />
                                                Edit
                                            </button>

                                            {job.status !== "CLOSED" && (
                                                <button
                                                    onClick={() => closeJob(job)}
                                                    disabled={
                                                        closingId === job.id ||
                                                        deletingId === job.id
                                                    }
                                                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-amber-200 px-4 py-2.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-50 disabled:opacity-50 sm:flex-none"
                                                >
                                                    {closingId === job.id ? (
                                                        <Loader2 size={15} className="animate-spin" />
                                                    ) : (
                                                        <Lock size={15} />
                                                    )}
                                                    Close
                                                </button>
                                            )}

                                            {!hasApplications && (
                                                <button
                                                    onClick={() => deleteJob(job)}
                                                    disabled={
                                                        deletingId === job.id ||
                                                        closingId === job.id
                                                    }
                                                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                                                >
                                                    {deletingId === job.id ? (
                                                        <Loader2 size={15} className="animate-spin" />
                                                    ) : (
                                                        <Trash2 size={15} />
                                                    )}
                                                    {deletingId === job.id ? "Deleting..." : "Delete"}
                                                </button>
                                            )}
                                        </div>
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
