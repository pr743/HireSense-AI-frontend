"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    BriefcaseBusiness,
    MapPin,
    CalendarDays,
    IndianRupee,
    Search,
    Clock3,
    Sparkles,
    ArrowUpRight,
    Building2,
    CheckCircle2,
    XCircle,
    Target,
    Loader2,
    FileSearch,
    SlidersHorizontal,
} from "lucide-react";
import api from "@/app/lib/api";

interface Job {
    id: number;
    title: string;
    company_name: string;
    location: string;
    description: string;
    responsibilities: string;
    requirements: string;
    qualifications: string;
    job_type: string;
    experience_level: string;
    required_skills: string[];
    optional_skills: string[];
    salary_min: string | null;
    salary_max: string | null;
    application_deadline: string | null;
    status: string;
}

interface JobMatch {
    id: number;
    resume: number;
    resume_filename: string;
    job: number;
    job_title: string;
    company_name: string;
    overall_score: string;
    skills_score: string;
    experience_score: string;
    education_score: string;
    matched_skills: string[];
    missing_skills: string[];
    explanation: string;
    created_at: string;
}

interface PaginatedResponse<T> {
    count: number;
    results: T[];
}

function getList<T>(
    data: T[] | PaginatedResponse<T>
): T[] {
    return Array.isArray(data) ? data : data.results;
}

function getApiError(error: unknown): string {
    if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
    ) {
        const response = (
            error as {
                response?: {
                    status?: number;
                    data?: {
                        detail?: string;
                        error?: string;
                        message?: string;
                    };
                };
            }
        ).response;

        if (response?.status === 401) {
            return "Your session has expired. Please log in again.";
        }

        if (response?.status === 403) {
            return "You do not have permission to perform this action.";
        }

        if (response?.status && response.status >= 500) {
            return "The server encountered an error. Please try again later.";
        }

        return (
            response?.data?.error ||
            response?.data?.detail ||
            response?.data?.message ||
            "Something went wrong. Please try again."
        );
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Unable to connect to the server. Please check your connection.";
}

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

export default function JobsPage() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const [matchingJobId, setMatchingJobId] =
        useState<number | null>(null);

    const [matchResults, setMatchResults] =
        useState<Record<number, JobMatch>>({});

    const [matchErrors, setMatchErrors] =
        useState<Record<number, string>>({});

    const [matchesLoading, setMatchesLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const loadJobs = async () => {
            try {
                const response = await api.get<
                    Job[] | PaginatedResponse<Job>
                >("/jobs/");

                const jobList = getList(response.data);

                if (isMounted) {
                    setJobs(
                        jobList.filter(
                            (job) => job.status === "PUBLISHED"
                        )
                    );
                }
            } catch (error) {
                if (isMounted) {
                    setError(getApiError(error));
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        loadJobs();

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        let isMounted = true;

        const loadPreviousMatches = async () => {
            try {
                const response = await api.get<
                    JobMatch[] | PaginatedResponse<JobMatch>
                >("/matching/my-matches/");

                const matches = getList(response.data);

                const savedMatches: Record<number, JobMatch> = {};

                matches.forEach((match) => {
                    savedMatches[match.job] = match;
                });

                if (isMounted) {
                    setMatchResults(savedMatches);
                }
            } catch (error) {
                console.error(
                    "Unable to load previous job matches:",
                    error
                );
            } finally {
                if (isMounted) {
                    setMatchesLoading(false);
                }
            }
        };

        loadPreviousMatches();

        return () => {
            isMounted = false;
        };
    }, []);

    const generateMatch = async (jobId: number) => {
        if (matchingJobId !== null) return;

        setMatchingJobId(jobId);

        setMatchErrors((previous) => ({
            ...previous,
            [jobId]: "",
        }));

        try {
            const csrfToken = await getCsrfToken();

            const response = await api.post<{
                message: string;
                match: JobMatch;
            }>(
                "/matching/generate/",
                {
                    job_id: jobId,
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            if (!response.data?.match) {
                throw new Error(
                    "The server returned an invalid match result."
                );
            }

            setMatchResults((previous) => ({
                ...previous,
                [jobId]: response.data.match,
            }));
        } catch (error) {
            const message =
                error instanceof Error &&
                    error.message ===
                    "The server returned an invalid match result."
                    ? error.message
                    : getApiError(error);

            setMatchErrors((previous) => ({
                ...previous,
                [jobId]: message,
            }));
        } finally {
            setMatchingJobId(null);
        }
    };

    const filteredJobs = jobs.filter((job) => {
        const query = search.trim().toLowerCase();

        if (!query) return true;

        return (
            (job.title || "").toLowerCase().includes(query) ||
            (job.company_name || "").toLowerCase().includes(query) ||
            (job.location || "").toLowerCase().includes(query) ||
            (job.required_skills || []).some((skill) =>
                skill.toLowerCase().includes(query)
            )
        );
    });

    const formatSalary = (
        min: string | null,
        max: string | null
    ) => {
        const format = (value: string | null) => {
            if (value === null || value === "") return null;

            const number = Number(value);

            if (!Number.isFinite(number)) return null;

            return number.toLocaleString("en-IN", {
                maximumFractionDigits: 0,
            });
        };

        const minimum = format(min);
        const maximum = format(max);

        if (minimum && maximum) {
            return `₹${minimum} – ₹${maximum}`;
        }

        if (minimum) return `From ₹${minimum}`;

        if (maximum) return `Up to ₹${maximum}`;

        return "Not specified";
    };

    const formatDate = (date: string | null) => {
        if (!date) return "Not specified";

        const parsedDate = new Date(`${date}T00:00:00`);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Not specified";
        }

        return parsedDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const getScore = (value: string) => {
        const score = Number(value);

        if (!Number.isFinite(score)) return 0;

        return Math.min(100, Math.max(0, score));
    };

    return (
        <div className="mx-auto w-full max-w-7xl space-y-7 pb-8">
            <section>
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-wide text-violet-600">
                    <BriefcaseBusiness size={17} />
                    CAREER OPPORTUNITIES
                </div>

                <h1 className="font-[family-name:var(--font-bricolage)] text-3xl font-bold tracking-tight text-[#17172b] sm:text-4xl">
                    Explore Jobs
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
                    Discover opportunities, find your next internship and
                    understand how well your resume matches each position.
                </p>
            </section>

            <section className="relative overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white shadow-lg sm:p-8 lg:p-10">
                <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative z-10 max-w-2xl">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d4f56a]">
                        <Sparkles size={14} />
                        AI-POWERED CAREER DISCOVERY
                    </div>

                    <h2 className="font-[family-name:var(--font-bricolage)] text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">
                        Your next opportunity
                        <span className="text-[#d4f56a]"> starts here.</span>
                    </h2>

                    <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                        Explore published jobs and use HireSense AI to
                        evaluate your resume against the skills and
                        requirements employers are looking for.
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm text-white">
                            <Target size={17} className="text-[#d4f56a]" />
                            AI Resume Matching
                        </div>

                        <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm text-white">
                            <BriefcaseBusiness
                                size={17}
                                className="text-[#d4f56a]"
                            />
                            Internship Opportunities
                        </div>
                    </div>
                </div>

                <div className="pointer-events-none absolute bottom-5 right-7 hidden opacity-10 lg:block">
                    <BriefcaseBusiness size={150} strokeWidth={1} />
                </div>
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-3 flex items-center gap-2">
                    <SlidersHorizontal size={17} className="text-violet-600" />

                    <h2 className="text-sm font-bold text-[#17172b]">
                        Find your opportunity
                    </h2>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#f7f8fc] px-4 py-3 transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100">
                    <Search size={19} className="shrink-0 text-slate-400" />

                    <input
                        type="text"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search job title, company, location or skill..."
                        aria-label="Search jobs"
                        className="w-full bg-transparent text-sm text-[#17172b] outline-none placeholder:text-slate-400"
                    />

                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                            className="shrink-0 text-xs font-semibold text-violet-600 hover:text-violet-800"
                        >
                            Clear
                        </button>
                    )}
                </div>
            </section>

            <section>
                <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-bold tracking-widest text-violet-600">
                            OPEN POSITIONS
                        </p>

                        <h2 className="mt-1 font-[family-name:var(--font-bricolage)] text-xl font-bold text-[#17172b] sm:text-2xl">
                            Available Opportunities
                        </h2>
                    </div>

                    <div className="inline-flex w-fit items-center gap-2 rounded-full bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">
                        <BriefcaseBusiness size={14} />
                        {filteredJobs.length} jobs found
                    </div>
                </div>

                {loading && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                        <Loader2
                            size={30}
                            className="mx-auto animate-spin text-violet-600"
                        />

                        <p className="mt-4 text-sm font-medium text-slate-500">
                            Loading available opportunities...
                        </p>
                    </div>
                )}

                {!loading && error && (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                        <XCircle
                            size={28}
                            className="mx-auto text-red-500"
                        />

                        <p className="mt-3 text-sm font-medium text-red-700">
                            {error}
                        </p>
                    </div>
                )}

                {!loading && !error && filteredJobs.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50">
                            <FileSearch
                                size={27}
                                className="text-violet-600"
                            />
                        </div>

                        <h3 className="mt-4 text-lg font-bold text-[#17172b]">
                            No jobs found
                        </h3>

                        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                            We could not find any opportunities matching
                            your search. Try another job title, company
                            or skill.
                        </p>

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                className="mt-5 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
                            >
                                Clear Search
                            </button>
                        )}
                    </div>
                )}

                {!loading && !error && filteredJobs.length > 0 && (
                    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                        {filteredJobs.map((job) => {
                            const match = matchResults[job.id];
                            const score = match
                                ? getScore(match.overall_score)
                                : 0;

                            return (
                                <article
                                    key={job.id}
                                    className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/40"
                                >
                                    <div className="p-5 sm:p-6">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-start gap-3">
                                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                                    <Building2 size={21} />
                                                </div>

                                                <div className="min-w-0">
                                                    <h3 className="break-words font-[family-name:var(--font-bricolage)] text-lg font-bold leading-snug text-[#17172b] transition group-hover:text-violet-700">
                                                        {job.title}
                                                    </h3>

                                                    <p className="mt-1 break-words text-sm font-semibold text-violet-600">
                                                        {job.company_name}
                                                    </p>
                                                </div>
                                            </div>

                                            <span className="shrink-0 rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-green-700">
                                                Published
                                            </span>
                                        </div>

                                        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-3 border-y border-slate-100 py-4 text-xs text-slate-500 sm:text-sm">
                                            <span className="flex items-center gap-1.5">
                                                <MapPin size={15} className="shrink-0 text-violet-500" />
                                                {job.location || "Location not specified"}
                                            </span>

                                            <span className="flex items-center gap-1.5">
                                                <BriefcaseBusiness size={15} className="shrink-0 text-violet-500" />
                                                {job.job_type}
                                            </span>

                                            <span className="flex items-center gap-1.5">
                                                <Clock3 size={15} className="shrink-0 text-violet-500" />
                                                {job.experience_level}
                                            </span>
                                        </div>

                                        <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-600">
                                            {job.description}
                                        </p>

                                        <div className="mt-5">
                                            <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#17172b]">
                                                Required Skills
                                            </p>

                                            <div className="flex flex-wrap gap-2">
                                                {(job.required_skills || []).map((skill) => (
                                                    <span
                                                        key={skill}
                                                        className="rounded-lg border border-violet-100 bg-violet-50 px-2.5 py-1.5 text-xs font-medium text-violet-700"
                                                    >
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        {(job.optional_skills || []).length > 0 && (
                                            <div className="mt-4">
                                                <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                                                    Optional Skills
                                                </p>

                                                <div className="flex flex-wrap gap-2">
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

                                        <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl bg-[#f7f8fc] p-3 sm:grid-cols-2">
                                            <div className="flex items-center gap-2">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#d4f56a]/30 text-[#17172b]">
                                                    <IndianRupee size={17} />
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                                        Salary Range
                                                    </p>

                                                    <p className="mt-0.5 break-words text-xs font-bold text-[#17172b] sm:text-sm">
                                                        {formatSalary(
                                                            job.salary_min,
                                                            job.salary_max
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                                                    <CalendarDays size={17} />
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                                        Application Deadline
                                                    </p>

                                                    <p className="mt-0.5 text-xs font-bold text-[#17172b] sm:text-sm">
                                                        {formatDate(
                                                            job.application_deadline
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                                            <Link
                                                href={`/dashboard/jobs/${job.id}`}
                                                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#17172b] transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                                            >
                                                View Details
                                                <ArrowUpRight size={16} />
                                            </Link>

                                            <button
                                                type="button"
                                                onClick={() => generateMatch(job.id)}
                                                disabled={
                                                    matchingJobId !== null ||
                                                    matchesLoading
                                                }
                                                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                {matchingJobId === job.id ? (
                                                    <>
                                                        <Loader2 size={16} className="animate-spin" />
                                                        Analyzing...
                                                    </>
                                                ) : matchesLoading ? (
                                                    <>
                                                        <Loader2 size={16} className="animate-spin" />
                                                        Loading...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Sparkles size={16} />
                                                        Generate AI Match
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        {matchErrors[job.id] && (
                                            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                                <XCircle size={17} className="mt-0.5 shrink-0" />
                                                <p>{matchErrors[job.id]}</p>
                                            </div>
                                        )}

                                        {match && (
                                            <div className="mt-5 overflow-hidden rounded-2xl border border-violet-200 bg-[#faf9ff]">
                                                <div className="border-b border-violet-100 bg-violet-50/70 p-4 sm:p-5">
                                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                                        <div className="flex items-center gap-2">
                                                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white">
                                                                <Sparkles size={18} />
                                                            </div>

                                                            <div>
                                                                <h4 className="text-sm font-bold text-[#17172b]">
                                                                    AI Match Result
                                                                </h4>

                                                                <p className="text-xs text-slate-500">
                                                                    Resume compatibility
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="text-right">
                                                            <p className="text-2xl font-bold text-violet-700">
                                                                {score.toFixed(2)}%
                                                            </p>

                                                            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                                                Overall Match
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-violet-200">
                                                        <div
                                                            className="h-full rounded-full bg-violet-600 transition-all duration-500"
                                                            style={{
                                                                width: `${score}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-5 p-4 sm:p-5">
                                                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                                        {[
                                                            {
                                                                label: "Skills",
                                                                value: match.skills_score,
                                                            },
                                                            {
                                                                label: "Experience",
                                                                value: match.experience_score,
                                                            },
                                                            {
                                                                label: "Education",
                                                                value: match.education_score,
                                                            },
                                                        ].map((item) => (
                                                            <div
                                                                key={item.label}
                                                                className="rounded-xl border border-slate-100 bg-white p-3 text-center"
                                                            >
                                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 sm:text-xs">
                                                                    {item.label}
                                                                </p>

                                                                <p className="mt-1 text-base font-bold text-[#17172b] sm:text-lg">
                                                                    {getScore(item.value).toFixed(1)}%
                                                                </p>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    <div>
                                                        <div className="mb-2 flex items-center gap-2">
                                                            <CheckCircle2 size={16} className="text-green-600" />
                                                            <p className="text-xs font-bold text-[#17172b] sm:text-sm">
                                                                Matched Skills
                                                            </p>
                                                        </div>

                                                        {match.matched_skills?.length > 0 ? (
                                                            <div className="flex flex-wrap gap-2">
                                                                {match.matched_skills.map((skill) => (
                                                                    <span
                                                                        key={skill}
                                                                        className="rounded-lg border border-green-200 bg-green-50 px-2.5 py-1.5 text-xs font-medium text-green-700"
                                                                    >
                                                                        {skill}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <p className="text-xs text-slate-500">
                                                                No matched skills found.
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div>
                                                        <div className="mb-2 flex items-center gap-2">
                                                            <XCircle size={16} className="text-red-500" />
                                                            <p className="text-xs font-bold text-[#17172b] sm:text-sm">
                                                                Missing Skills
                                                            </p>
                                                        </div>

                                                        {match.missing_skills?.length > 0 ? (
                                                            <div className="flex flex-wrap gap-2">
                                                                {match.missing_skills.map((skill) => (
                                                                    <span
                                                                        key={skill}
                                                                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700"
                                                                    >
                                                                        {skill}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <p className="text-xs font-medium text-green-700">
                                                                No missing required skills.
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div className="rounded-xl border border-slate-100 bg-white p-3">
                                                        <p className="mb-2 text-xs font-bold text-[#17172b]">
                                                            AI Analysis
                                                        </p>

                                                        <p className="text-xs leading-6 text-slate-600 sm:text-sm">
                                                            {match.explanation}
                                                        </p>
                                                    </div>

                                                    <div className="flex flex-col gap-2 border-t border-violet-100 pt-3 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                                                        <span className="break-all">
                                                            Resume: {match.resume_filename}
                                                        </span>

                                                        <span>
                                                            Generated:{" "}
                                                            {new Date(
                                                                match.created_at
                                                            ).toLocaleString("en-IN")}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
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
