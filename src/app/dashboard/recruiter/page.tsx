"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
    BriefcaseBusiness,
    Users,
    Clock,
    CheckCircle2,
    ArrowRight,
    Plus,
    RefreshCw,
    MapPin,
    Building2,
    FileText,
    Sparkles,
    AlertCircle,
    Loader2,
    CalendarDays,
    LayoutDashboard,
} from "lucide-react";
import api from "@/app/lib/api";

interface Job {
    id: number;
    title: string;
    company_name: string;
    location: string;
    status: string;
    created_at: string;
}

interface Application {
    id: number;
    candidate_name: string;
    job_title: string;
    company_name: string;
    status: string;
    applied_at: string;
}

interface PaginatedResponse<T> {
    count: number;
    results: T[];
}

type ApiList<T> = T[] | PaginatedResponse<T>;

interface DashboardList<T> {
    items: T[];
    count: number;
}

function getResults<T>(data: ApiList<T>): DashboardList<T> {
    if (Array.isArray(data)) {
        return {
            items: data,
            count: data.length,
        };
    }

    return {
        items: Array.isArray(data?.results) ? data.results : [],
        count:
            typeof data?.count === "number"
                ? data.count
                : data?.results?.length ?? 0,
    };
}

function formatDate(date: string) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function getStatusStyle(status: string) {
    switch (status) {
        case "PUBLISHED":
        case "SELECTED":
        case "ACCEPTED":
            return "bg-green-50 text-green-700 border-green-100";

        case "DRAFT":
            return "bg-slate-100 text-slate-600 border-slate-200";

        case "CLOSED":
        case "REJECTED":
            return "bg-red-50 text-red-700 border-red-100";

        case "UNDER_REVIEW":
            return "bg-amber-50 text-amber-700 border-amber-100";

        case "SHORTLISTED":
            return "bg-violet-50 text-violet-700 border-violet-100";

        case "INTERVIEW":
            return "bg-blue-50 text-blue-700 border-blue-100";

        default:
            return "bg-slate-100 text-slate-600 border-slate-200";
    }
}

function formatStatus(status: string) {
    return status.replaceAll("_", " ");
}

function getApiErrorMessage(error: unknown): string {
    const apiError = error as {
        response?: {
            data?: {
                detail?: string;
                error?: string;
                message?: string;
            };
        };
        message?: string;
    };

    return (
        apiError.response?.data?.detail ||
        apiError.response?.data?.error ||
        apiError.response?.data?.message ||
        apiError.message ||
        "Unable to load dashboard data. Please try again."
    );
}

function sortJobs(jobs: Job[]) {
    return [...jobs].sort((a, b) => {
        const dateA = new Date(a.created_at).getTime();
        const dateB = new Date(b.created_at).getTime();

        return (
            (Number.isNaN(dateB) ? 0 : dateB) -
            (Number.isNaN(dateA) ? 0 : dateA)
        );
    });
}

function sortApplications(applications: Application[]) {
    return [...applications].sort((a, b) => {
        const dateA = new Date(a.applied_at).getTime();
        const dateB = new Date(b.applied_at).getTime();

        return (
            (Number.isNaN(dateB) ? 0 : dateB) -
            (Number.isNaN(dateA) ? 0 : dateA)
        );
    });
}

export default function RecruiterDashboardPage() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [applications, setApplications] = useState<Application[]>([]);

    const [jobCount, setJobCount] = useState(0);
    const [applicationCount, setApplicationCount] = useState(0);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const requestSequence = useRef(0);
    const mounted = useRef(false);

    const loadDashboard = useCallback(async (isRefresh = false) => {
        const requestId = ++requestSequence.current;

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const [jobsResponse, applicationsResponse] = await Promise.all([
                api.get<ApiList<Job>>("/jobs/recruiter/"),
                api.get<ApiList<Application>>("/applications/recruiter/"),
            ]);

            if (!mounted.current || requestId !== requestSequence.current) {
                return;
            }

            const jobsData = getResults(jobsResponse.data);
            const applicationsData = getResults(applicationsResponse.data);

            setJobs(sortJobs(jobsData.items));
            setApplications(sortApplications(applicationsData.items));

            setJobCount(jobsData.count);
            setApplicationCount(applicationsData.count);
        } catch (err: unknown) {
            if (!mounted.current || requestId !== requestSequence.current) {
                return;
            }

            setError(getApiErrorMessage(err));
        } finally {
            if (mounted.current && requestId === requestSequence.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mounted.current = true;

        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadDashboard();

        return () => {
            mounted.current = false;
            requestSequence.current += 1;
        };
    }, [loadDashboard]);

    const underReview = applications.filter(
        (application) => application.status === "UNDER_REVIEW"
    ).length;

    const selectedCandidates = applications.filter(
        (application) =>
            application.status === "SELECTED" ||
            application.status === "ACCEPTED"
    ).length;

    const stats = [
        {
            label: "Total Jobs",
            value: jobCount,
            description: "Jobs in your account",
            icon: BriefcaseBusiness,
            color: "bg-violet-100 text-violet-700",
            accent: "border-l-violet-500",
        },
        {
            label: "Applications",
            value: applicationCount,
            description: "Candidates who applied",
            icon: Users,
            color: "bg-blue-100 text-blue-700",
            accent: "border-l-blue-500",
        },
        {
            label: "Under Review",
            value: underReview,
            description: "Applications being reviewed",
            icon: Clock,
            color: "bg-amber-100 text-amber-700",
            accent: "border-l-amber-500",
        },
        {
            label: "Selected",
            value: selectedCandidates,
            description: "Selected candidates",
            icon: CheckCircle2,
            color: "bg-green-100 text-green-700",
            accent: "border-l-green-500",
        },
    ];

    if (loading) {
        return (
            <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
                <Loader2 size={34} className="animate-spin text-violet-600" />
                <p className="text-sm font-medium text-slate-500">
                    Loading recruiter dashboard...
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6 pb-10 sm:space-y-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-violet-600">
                        <LayoutDashboard size={15} />
                        Recruiter Workspace
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight text-[#17172b] sm:text-3xl">
                        Recruiter Dashboard
                    </h1>

                    <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                        Manage your job listings, monitor applications, and
                        track your recruitment activity.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => void loadDashboard(true)}
                        disabled={refreshing}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    <Link
                        href="/dashboard/recruiter/jobs/create"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700"
                    >
                        <Plus size={17} />
                        Post a Job
                    </Link>
                </div>
            </div>

            {error && (
                <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3 text-sm text-red-700">
                        <AlertCircle size={19} className="mt-0.5 shrink-0" />
                        <p>{error}</p>
                    </div>

                    <button
                        type="button"
                        onClick={() => void loadDashboard(true)}
                        disabled={refreshing}
                        className="self-start text-sm font-bold text-red-700 underline disabled:opacity-50 sm:self-center"
                    >
                        Retry
                    </button>
                </div>
            )}

            <section className="relative overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white sm:p-8">
                <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-violet-600/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-lime-300/10 blur-3xl" />

                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="max-w-2xl">
                        <div className="mb-3 flex items-center gap-2 text-lime-300">
                            <Sparkles size={17} />
                            <span className="text-xs font-bold uppercase tracking-widest">
                                Recruitment Overview
                            </span>
                        </div>

                        <h2 className="text-2xl font-bold leading-tight sm:text-3xl">
                            Build your team with
                            <span className="text-lime-300">
                                {" "}better hiring.
                            </span>
                        </h2>

                        <p className="mt-3 max-w-lg text-sm leading-6 text-slate-300">
                            Your recruitment workspace gives you a central
                            place to manage opportunities and review
                            candidate applications.
                        </p>
                    </div>

                    <div className="flex h-24 w-24 shrink-0 items-center justify-center self-start rounded-3xl border border-white/10 bg-white/5 text-lime-300 sm:h-28 sm:w-28 sm:self-center">
                        <BriefcaseBusiness size={48} strokeWidth={1.4} />
                    </div>
                </div>

                <div className="relative mt-7 flex flex-wrap gap-3 border-t border-white/10 pt-5">
                    <Link
                        href="/dashboard/recruiter/jobs"
                        className="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-4 py-2.5 text-sm font-bold text-[#17172b] transition hover:bg-lime-200"
                    >
                        Manage Jobs
                        <ArrowRight size={16} />
                    </Link>

                    <Link
                        href="/dashboard/recruiter/applications"
                        className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                    >
                        View Applications
                        <ArrowRight size={16} />
                    </Link>
                </div>
            </section>

            <section>
                <div className="mb-4">
                    <h2 className="text-lg font-bold text-[#17172b]">
                        Recruitment Statistics
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Overview of your current recruitment activity.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {stats.map((stat) => {
                        const Icon = stat.icon;

                        return (
                            <div
                                key={stat.label}
                                className={`rounded-2xl border border-slate-200 border-l-4 ${stat.accent} bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-medium text-slate-500">
                                            {stat.label}
                                        </p>

                                        <p className="mt-3 text-3xl font-bold tracking-tight text-[#17172b]">
                                            {stat.value}
                                        </p>
                                    </div>

                                    <div className={`rounded-xl p-3 ${stat.color}`}>
                                        <Icon size={22} />
                                    </div>
                                </div>

                                <p className="mt-3 text-xs text-slate-400">
                                    {stat.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
                        <div>
                            <div className="flex items-center gap-2">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                                    <BriefcaseBusiness size={18} />
                                </div>

                                <h2 className="font-bold text-[#17172b]">
                                    Recent Jobs
                                </h2>
                            </div>

                            <p className="mt-2 text-xs text-slate-500">
                                Your latest job listings
                            </p>
                        </div>

                        <Link
                            href="/dashboard/recruiter/jobs"
                            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-violet-600 transition hover:text-violet-800 sm:text-sm"
                        >
                            View all
                            <ArrowRight size={15} />
                        </Link>
                    </div>

                    <div className="divide-y divide-slate-100">
                        {jobs.length === 0 ? (
                            <div className="flex flex-col items-center px-5 py-12 text-center">
                                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                                    <BriefcaseBusiness size={26} />
                                </div>

                                <h3 className="font-semibold text-[#17172b]">
                                    No jobs found
                                </h3>

                                <p className="mt-1 text-sm text-slate-500">
                                    Create your first job listing to get started.
                                </p>

                                <Link
                                    href="/dashboard/recruiter/jobs/create"
                                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-700"
                                >
                                    <Plus size={16} />
                                    Create Job
                                </Link>
                            </div>
                        ) : (
                            jobs.slice(0, 5).map((job) => (
                                <div
                                    key={job.id}
                                    className="p-5 transition hover:bg-slate-50/70 sm:px-6"
                                >
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="min-w-0 flex-1">
                                            <h3 className="break-words font-bold text-[#17172b]">
                                                {job.title}
                                            </h3>

                                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Building2 size={14} />
                                                    {job.company_name}
                                                </span>

                                                <span className="inline-flex items-center gap-1.5">
                                                    <MapPin size={14} />
                                                    {job.location}
                                                </span>
                                            </div>

                                            {job.created_at && (
                                                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-400">
                                                    <CalendarDays size={13} />
                                                    Created {formatDate(job.created_at)}
                                                </p>
                                            )}
                                        </div>

                                        <span
                                            className={`w-fit shrink-0 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${getStatusStyle(job.status)}`}
                                        >
                                            {formatStatus(job.status)}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {jobCount > 5 && (
                        <div className="border-t border-slate-100 p-4 text-center">
                            <Link
                                href="/dashboard/recruiter/jobs"
                                className="text-sm font-semibold text-violet-600 hover:text-violet-800"
                            >
                                View all {jobCount} jobs
                            </Link>
                        </div>
                    )}
                </section>

                <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
                        <div>
                            <div className="flex items-center gap-2">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                                    <Users size={18} />
                                </div>

                                <h2 className="font-bold text-[#17172b]">
                                    Recent Applications
                                </h2>
                            </div>

                            <p className="mt-2 text-xs text-slate-500">
                                Latest applications from candidates
                            </p>
                        </div>

                        <Link
                            href="/dashboard/recruiter/applications"
                            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-violet-600 transition hover:text-violet-800 sm:text-sm"
                        >
                            View all
                            <ArrowRight size={15} />
                        </Link>
                    </div>

                    <div className="divide-y divide-slate-100">
                        {applications.length === 0 ? (
                            <div className="flex flex-col items-center px-5 py-12 text-center">
                                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                                    <FileText size={26} />
                                </div>

                                <h3 className="font-semibold text-[#17172b]">
                                    No applications yet
                                </h3>

                                <p className="mt-1 text-sm text-slate-500">
                                    Candidate applications will appear here.
                                </p>
                            </div>
                        ) : (
                            applications.slice(0, 5).map((application) => (
                                <div
                                    key={application.id}
                                    className="p-5 transition hover:bg-slate-50/70 sm:px-6"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-sm font-bold text-violet-700">
                                            {(application.candidate_name || "C")
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                                <div className="min-w-0">
                                                    <h3 className="break-words font-bold text-[#17172b]">
                                                        {application.candidate_name}
                                                    </h3>

                                                    <p className="mt-1 break-words text-sm text-slate-500">
                                                        {application.job_title}
                                                    </p>
                                                </div>

                                                <span
                                                    className={`w-fit shrink-0 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${getStatusStyle(application.status)}`}
                                                >
                                                    {formatStatus(application.status)}
                                                </span>
                                            </div>

                                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                                <span className="text-xs text-slate-400">
                                                    Application #{application.id}
                                                </span>

                                                {application.applied_at && (
                                                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                                                        <CalendarDays size={13} />
                                                        {formatDate(application.applied_at)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {applicationCount > 5 && (
                        <div className="border-t border-slate-100 p-4 text-center">
                            <Link
                                href="/dashboard/recruiter/applications"
                                className="text-sm font-semibold text-violet-600 hover:text-violet-800"
                            >
                                View all {applicationCount} applications
                            </Link>
                        </div>
                    )}
                </section>
            </div>

            <section className="rounded-3xl border border-violet-100 bg-violet-50/70 p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-bold text-[#17172b]">
                            Quick Actions
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Access your recruitment tools.
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                        <Link
                            href="/dashboard/recruiter/jobs/create"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#17172b] px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                        >
                            <Plus size={16} />
                            Create New Job
                        </Link>

                        <Link
                            href="/dashboard/recruiter/applications"
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-4 py-3 text-sm font-semibold text-violet-700 transition hover:bg-violet-100"
                        >
                            <Users size={16} />
                            Review Applications
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
