
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
    ArrowLeft,
    ArrowUpRight,
    MapPin,
    BriefcaseBusiness,
    CalendarDays,
    IndianRupee,
    Building2,
    GraduationCap,
    CheckCircle2,
    ClipboardList,
    FileText,
    Send,
    Sparkles,
    Loader2,
    AlertCircle,
    CheckCircle,
    XCircle,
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

interface Resume {
    id: number;
    title: string;
    original_filename: string;
    status: string;
    is_active: boolean;
    candidate: number;
}

interface Application {
    id: number;
    job: number;
    resume: number;
    status: string;
    cover_letter: string;
    job_title: string;
}

interface PaginatedResponse<T> {
    count: number;
    results: T[];
}

type ApiListResponse<T> = T[] | PaginatedResponse<T>;

function getListData<T>(data: ApiListResponse<T>): T[] {
    if (Array.isArray(data)) {
        return data;
    }

    if (
        data &&
        typeof data === "object" &&
        Array.isArray(data.results)
    ) {
        return data.results;
    }

    return [];
}

function getApiError(error: unknown, fallback: string): string {
    const axiosError = error as {
        response?: {
            data?: unknown;
        };
    };

    const data = axiosError.response?.data;

    if (typeof data === "string" && data.trim()) {
        return data;
    }

    if (data && typeof data === "object") {
        const errorData = data as Record<string, unknown>;

        for (const key of ["detail", "error", "message"]) {
            const value = errorData[key];

            if (typeof value === "string" && value.trim()) {
                return value;
            }
        }

        for (const value of Object.values(errorData)) {
            if (typeof value === "string" && value.trim()) {
                return value;
            }

            if (Array.isArray(value) && value.length > 0) {
                return String(value[0]);
            }

            if (value && typeof value === "object") {
                const nested = Object.values(
                    value as Record<string, unknown>
                );

                if (nested.length > 0) {
                    const first = nested[0];

                    if (Array.isArray(first) && first.length > 0) {
                        return String(first[0]);
                    }

                    if (typeof first === "string") {
                        return first;
                    }
                }
            }
        }
    }

    if (error instanceof Error && error.message) {
        return error.message;
    }

    return fallback;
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

function getLocalDateString(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export default function JobDetailsPage() {
    const params = useParams();
    const id = String(params.id ?? "");

    const [job, setJob] = useState<Job | null>(null);
    const [resumes, setResumes] = useState<Resume[]>([]);
    const [selectedResume, setSelectedResume] = useState("");
    const [coverLetter, setCoverLetter] = useState("");
    const [application, setApplication] = useState<Application | null>(null);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [resumeError, setResumeError] = useState("");
    const [applicationError, setApplicationError] = useState("");

    useEffect(() => {
        if (!id || !/^\d+$/.test(id)) {
            setError("Invalid job ID.");
            setLoading(false);
            return;
        }

        let cancelled = false;

        const loadData = async () => {
            setLoading(true);
            setError("");
            setResumeError("");
            setApplicationError("");

            const [
                jobResult,
                resumeResult,
                applicationResult,
            ] = await Promise.allSettled([
                api.get<Job>(`/jobs/${id}/`),
                api.get<ApiListResponse<Resume>>("/resumes/"),
                api.get<ApiListResponse<Application>>(
                    "/applications/my-applications/"
                ),
            ]);

            if (cancelled) return;

            if (jobResult.status === "fulfilled") {
                setJob(jobResult.value.data);
            } else {
                setError(
                    getApiError(
                        jobResult.reason,
                        "Unable to load job details."
                    )
                );
            }

            if (resumeResult.status === "fulfilled") {
                const resumeList = getListData(
                    resumeResult.value.data
                );

                const activeResumes = resumeList.filter(
                    (resume) =>
                        resume.is_active &&
                        resume.status === "PROCESSED"
                );

                setResumes(activeResumes);

                if (activeResumes.length > 0) {
                    setSelectedResume(String(activeResumes[0].id));
                }
            } else {
                setResumes([]);
                setResumeError(
                    getApiError(
                        resumeResult.reason,
                        "Unable to load your resumes. Please try again."
                    )
                );
            }

            if (applicationResult.status === "fulfilled") {
                const applicationList = getListData(
                    applicationResult.value.data
                );

                const existingApplication = applicationList.find(
                    (item) => item.job === Number(id)
                );

                setApplication(existingApplication || null);
            } else {
                setApplication(null);
                setApplicationError(
                    getApiError(
                        applicationResult.reason,
                        "Unable to verify your existing applications."
                    )
                );
            }

            setLoading(false);
        };

        loadData();

        return () => {
            cancelled = true;
        };
    }, [id]);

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

        const formattedMin = format(min);
        const formattedMax = format(max);

        if (formattedMin && formattedMax) {
            return `₹${formattedMin} – ₹${formattedMax}`;
        }

        if (formattedMin) return `From ₹${formattedMin}`;
        if (formattedMax) return `Up to ₹${formattedMax}`;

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

    const isDeadlinePassed = Boolean(
        job?.application_deadline &&
        job.application_deadline < getLocalDateString()
    );

    const canApply =
        job?.status === "PUBLISHED" &&
        !isDeadlinePassed;

    const handleApply = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (submitting) return;

        setError("");
        setMessage("");

        if (!job || !canApply) {
            setError(
                "This job is not currently accepting applications."
            );
            return;
        }

        if (!selectedResume) {
            setError("Please select an active, processed resume.");
            return;
        }

        if (
            !resumes.some(
                (resume) => String(resume.id) === selectedResume
            )
        ) {
            setError(
                "The selected resume is no longer available. Please refresh the page."
            );
            return;
        }

        if (!coverLetter.trim()) {
            setError("Please enter your cover letter.");
            return;
        }

        if (application) {
            setError(
                `You have already applied for this job. Current status: ${application.status}.`
            );
            return;
        }

        if (applicationError) {
            setError(
                "Unable to verify your existing applications. Refresh the page before submitting."
            );
            return;
        }

        setSubmitting(true);

        try {
            const csrfToken = await getCsrfToken();

            const response = await api.post<Application>(
                "/applications/",
                {
                    job: Number(id),
                    resume: Number(selectedResume),
                    cover_letter: coverLetter.trim(),
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            setApplication(response.data);
            setMessage("Application submitted successfully.");
            setCoverLetter("");
        } catch (err: unknown) {
            setError(
                getApiError(
                    err,
                    "Unable to submit your application. Please try again."
                )
            );
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10">
                <Loader2
                    size={32}
                    className="animate-spin text-violet-600"
                />
                <p className="mt-4 text-sm font-medium text-slate-500">
                    Loading job details...
                </p>
            </div>
        );
    }

    if (!job) {
        return (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50">
                    <AlertCircle size={27} className="text-red-500" />
                </div>

                <h2 className="mt-4 text-xl font-bold text-[#17172b]">
                    Job not found
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                    {error || "This job could not be found."}
                </p>

                <Link
                    href="/dashboard/jobs"
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700"
                >
                    <ArrowLeft size={16} />
                    Back to Jobs
                </Link>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-7xl space-y-7 pb-8">
            <Link
                href="/dashboard/jobs"
                className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-violet-600 transition hover:text-violet-800"
            >
                <ArrowLeft size={17} />
                Back to Opportunities
            </Link>

            <section className="relative overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white shadow-lg sm:p-8 lg:p-10">
                <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative z-10">
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                            <div className="mb-5 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-green-300/20 bg-green-400/10 px-3 py-1.5 text-xs font-semibold text-green-300">
                                    <CheckCircle2 size={13} />
                                    {job.status}
                                </span>

                                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200">
                                    Job Opportunity
                                </span>
                            </div>

                            <h1 className="break-words font-[family-name:var(--font-bricolage)] text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">
                                {job.title}
                            </h1>

                            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-medium text-[#d4f56a]">
                                <Building2 size={18} />
                                {job.company_name}
                            </div>

                            <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300">
                                Review the job responsibilities and
                                qualifications, then submit your application
                                using your processed resume.
                            </p>
                        </div>

                        <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-[#d4f56a] sm:flex">
                            <BriefcaseBusiness size={38} />
                        </div>
                    </div>

                    <div className="mt-8 grid grid-cols-1 gap-3 border-t border-white/10 pt-6 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                            <MapPin size={19} className="shrink-0 text-[#d4f56a]" />
                            <div className="min-w-0">
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Location
                                </p>
                                <p className="mt-1 break-words text-sm font-medium text-white">
                                    {job.location || "Not specified"}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                            <BriefcaseBusiness size={19} className="shrink-0 text-[#d4f56a]" />
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Job Type
                                </p>
                                <p className="mt-1 text-sm font-medium text-white">
                                    {job.job_type}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                            <GraduationCap size={20} className="shrink-0 text-[#d4f56a]" />
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Experience Level
                                </p>
                                <p className="mt-1 text-sm font-medium text-white">
                                    {job.experience_level}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                            <IndianRupee size={19} className="shrink-0 text-[#d4f56a]" />
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Salary Range
                                </p>
                                <p className="mt-1 text-sm font-medium text-white">
                                    {formatSalary(job.salary_min, job.salary_max)}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                            <CalendarDays size={19} className="shrink-0 text-[#d4f56a]" />
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Application Deadline
                                </p>
                                <p className="mt-1 text-sm font-medium text-white">
                                    {formatDate(job.application_deadline)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {!canApply && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                    <AlertCircle size={20} className="mt-0.5 shrink-0" />
                    <div>
                        <p className="text-sm font-semibold">
                            Applications are unavailable
                        </p>
                        <p className="mt-1 text-sm">
                            {job.status !== "PUBLISHED"
                                ? "This job is not currently published."
                                : "The application deadline has passed."}
                        </p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
                <div className="space-y-5 lg:col-span-2">
                    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                <ClipboardList size={20} />
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">
                                    Position Overview
                                </p>
                                <h2 className="mt-0.5 font-[family-name:var(--font-bricolage)] text-lg font-bold text-[#17172b]">
                                    Job Description
                                </h2>
                            </div>
                        </div>
                        <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">
                            {job.description || "No description provided."}
                        </p>
                    </section>

                    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                <BriefcaseBusiness size={19} />
                            </div>
                            <h2 className="font-[family-name:var(--font-bricolage)] text-lg font-bold text-[#17172b]">
                                Responsibilities
                            </h2>
                        </div>
                        <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">
                            {job.responsibilities || "No responsibilities provided."}
                        </p>
                    </section>

                    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                <FileText size={19} />
                            </div>
                            <h2 className="font-[family-name:var(--font-bricolage)] text-lg font-bold text-[#17172b]">
                                Requirements
                            </h2>
                        </div>
                        <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">
                            {job.requirements || "No additional requirements provided."}
                        </p>
                    </section>

                    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                <GraduationCap size={20} />
                            </div>
                            <h2 className="font-[family-name:var(--font-bricolage)] text-lg font-bold text-[#17172b]">
                                Qualifications
                            </h2>
                        </div>
                        <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">
                            {job.qualifications || "No qualifications provided."}
                        </p>
                    </section>

                    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                <Sparkles size={19} />
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">
                                    Skills & Expertise
                                </p>
                                <h2 className="mt-0.5 font-[family-name:var(--font-bricolage)] text-lg font-bold text-[#17172b]">
                                    Skills Required
                                </h2>
                            </div>
                        </div>

                        <div className="mt-5">
                            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                                Required Skills
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {(job.required_skills || []).map((skill) => (
                                    <span
                                        key={skill}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700"
                                    >
                                        <CheckCircle2 size={14} />
                                        {skill}
                                    </span>
                                ))}
                                {(!job.required_skills ||
                                    job.required_skills.length === 0) && (
                                        <p className="text-sm text-slate-500">
                                            No required skills specified.
                                        </p>
                                    )}
                            </div>
                        </div>

                        {(job.optional_skills || []).length > 0 && (
                            <div className="mt-6">
                                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                                    Optional Skills
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {job.optional_skills.map((skill) => (
                                        <span
                                            key={skill}
                                            className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600"
                                        >
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                </div>

                <aside className="space-y-5 lg:sticky lg:top-6">
                    <section
                        id="apply"
                        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
                    >
                        <div className="bg-[#17172b] p-5 text-white">
                            <div className="flex items-center gap-2 text-[#d4f56a]">
                                <Send size={18} />
                                <span className="text-xs font-bold uppercase tracking-widest">
                                    Take the Next Step
                                </span>
                            </div>
                            <h2 className="mt-3 font-[family-name:var(--font-bricolage)] text-xl font-bold">
                                Apply for this Job
                            </h2>
                            <p className="mt-2 text-xs leading-6 text-slate-300">
                                Submit your resume and cover letter to apply
                                for this opportunity.
                            </p>
                        </div>

                        <div className="p-5">
                            {application ? (
                                <div className="space-y-4">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
                                        <CheckCircle size={25} />
                                    </div>
                                    <h3 className="font-bold text-[#17172b]">
                                        Application Already Submitted
                                    </h3>
                                    <p className="text-sm leading-6 text-slate-500">
                                        You have already applied for this position.
                                    </p>
                                    <div className="rounded-xl border border-slate-200 bg-[#f7f8fc] p-4">
                                        <p className="text-xs text-slate-500">
                                            Application ID
                                        </p>
                                        <p className="mt-1 font-bold text-[#17172b]">
                                            #{application.id}
                                        </p>
                                        <p className="mt-3 text-xs text-slate-500">
                                            Current Status
                                        </p>
                                        <span className="mt-2 inline-flex rounded-full bg-violet-100 px-3 py-1.5 text-xs font-bold text-violet-700">
                                            {application.status}
                                        </span>
                                    </div>
                                    <Link
                                        href="/dashboard/applications"
                                        className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                                    >
                                        View My Applications
                                        <ArrowUpRight size={16} />
                                    </Link>
                                </div>
                            ) : applicationError ? (
                                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                                    <AlertCircle size={22} className="text-amber-600" />
                                    <p className="mt-3 text-sm font-semibold text-amber-800">
                                        Application verification failed
                                    </p>
                                    <p className="mt-2 text-xs leading-6 text-amber-700">
                                        {applicationError}
                                    </p>
                                    <p className="mt-3 text-xs text-amber-700">
                                        Refresh the page before attempting to submit.
                                    </p>
                                </div>
                            ) : resumeError ? (
                                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                                    <AlertCircle size={22} className="text-amber-600" />
                                    <p className="mt-3 text-sm leading-6 text-amber-800">
                                        {resumeError}
                                    </p>
                                </div>
                            ) : resumes.length === 0 ? (
                                <div className="space-y-4">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                        <FileText size={24} />
                                    </div>
                                    <h3 className="font-bold text-[#17172b]">
                                        Resume Required
                                    </h3>
                                    <p className="text-sm leading-6 text-slate-500">
                                        Upload and process your resume before applying.
                                    </p>
                                    <Link
                                        href="/dashboard/resume"
                                        className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                                    >
                                        Upload My Resume
                                        <ArrowUpRight size={16} />
                                    </Link>
                                </div>
                            ) : !canApply ? (
                                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                                    <AlertCircle size={22} className="text-amber-600" />
                                    <p className="mt-3 text-sm font-semibold text-amber-800">
                                        Applications are closed
                                    </p>
                                    <p className="mt-2 text-xs leading-6 text-amber-700">
                                        This position is not currently accepting applications.
                                    </p>
                                </div>
                            ) : (
                                <form
                                    onSubmit={handleApply}
                                    className="space-y-5"
                                >
                                    {error && (
                                        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                            <XCircle size={17} className="mt-0.5 shrink-0" />
                                            <p>{error}</p>
                                        </div>
                                    )}

                                    {message && (
                                        <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                                            <CheckCircle size={17} className="mt-0.5 shrink-0" />
                                            <p>{message}</p>
                                        </div>
                                    )}

                                    <div>
                                        <label
                                            htmlFor="resume"
                                            className="mb-2 flex items-center gap-2 text-sm font-bold text-[#17172b]"
                                        >
                                            <FileText size={16} className="text-violet-600" />
                                            Select Your Resume
                                        </label>

                                        <select
                                            id="resume"
                                            value={selectedResume}
                                            onChange={(event) =>
                                                setSelectedResume(event.target.value)
                                            }
                                            required
                                            className="w-full rounded-xl border border-slate-200 bg-[#f7f8fc] px-3 py-3 text-sm text-[#17172b] outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                                        >
                                            {resumes.map((resume) => (
                                                <option
                                                    key={resume.id}
                                                    value={resume.id}
                                                >
                                                    {resume.original_filename || resume.title}
                                                </option>
                                            ))}
                                        </select>

                                        <p className="mt-2 text-[11px] text-slate-400">
                                            Only active, processed resumes are available.
                                        </p>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="coverLetter"
                                            className="mb-2 flex items-center gap-2 text-sm font-bold text-[#17172b]"
                                        >
                                            <ClipboardList size={16} className="text-violet-600" />
                                            Cover Letter
                                        </label>

                                        <textarea
                                            id="coverLetter"
                                            rows={7}
                                            value={coverLetter}
                                            onChange={(event) =>
                                                setCoverLetter(event.target.value)
                                            }
                                            placeholder="Introduce yourself and explain why you are suitable for this position..."
                                            required
                                            className="w-full resize-y rounded-xl border border-slate-200 bg-[#f7f8fc] px-3 py-3 text-sm leading-6 text-[#17172b] outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                                        />

                                        <p className="mt-2 text-[11px] text-slate-400">
                                            Explain your relevant skills, experience and interest in this role.
                                        </p>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={submitting || !selectedResume}
                                        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2 size={17} className="animate-spin" />
                                                Submitting Application...
                                            </>
                                        ) : (
                                            <>
                                                <Send size={17} />
                                                Submit Application
                                            </>
                                        )}
                                    </button>
                                </form>
                            )}
                        </div>
                    </section>

                    <section className="rounded-2xl border border-violet-100 bg-violet-50/70 p-5">
                        <div className="flex items-center gap-2">
                            <Sparkles size={18} className="text-violet-600" />
                            <h3 className="text-sm font-bold text-[#17172b]">
                                Application Tips
                            </h3>
                        </div>
                        <ul className="mt-4 space-y-3">
                            <li className="flex items-start gap-2.5 text-xs leading-5 text-slate-600">
                                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-violet-600" />
                                Use an updated and processed resume.
                            </li>
                            <li className="flex items-start gap-2.5 text-xs leading-5 text-slate-600">
                                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-violet-600" />
                                Highlight skills relevant to the job.
                            </li>
                            <li className="flex items-start gap-2.5 text-xs leading-5 text-slate-600">
                                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-violet-600" />
                                Write a clear and professional cover letter.
                            </li>
                        </ul>
                    </section>
                </aside>
            </div>

            <div className="border-t border-slate-200 pt-5">
                <Link
                    href="/dashboard/jobs"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-violet-600 transition hover:text-violet-800"
                >
                    <ArrowLeft size={16} />
                    Return to All Opportunities
                </Link>
            </div>
        </div>
    );
}
