"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
    ClipboardCheck,
    Clock,
    BookOpen,
    Play,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    BrainCircuit,
    ArrowRight,
    Sparkles,
    Target,
    Loader2,
    CalendarDays,
    Trophy,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import api from "@/app/lib/api";
import axios from "axios";

const displayFont = Bricolage_Grotesque({
    subsets: ["latin"],
    variable: "--font-display",
});

interface SkillAssessment {
    id: number;
    application_id: number | null;
    skill_name: string;
    total_questions: number;
    duration_minutes: number | null;
    status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "FAILED";
    created_at: string;
    started_at: string | null;
    expires_at: string | null;
}

interface AssessmentListResponse {
    count?: number;
    results?: SkillAssessment[];
}

function getApiErrorMessage(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const data = error.response?.data;

        if (status === 401) {
            return "Your session has expired. Please log in again.";
        }

        if (status === 403) {
            return "Your request could not be verified. Refresh the page and try again.";
        }

        if (status && status >= 500) {
            return "A server error occurred. Please try again later.";
        }

        if (typeof data === "string") {
            return data;
        }

        if (data && typeof data === "object") {
            const responseData = data as Record<string, unknown>;

            for (const key of ["error", "detail", "message"]) {
                const value = responseData[key];

                if (typeof value === "string") {
                    return value;
                }
            }

            for (const [key, value] of Object.entries(responseData)) {
                if (Array.isArray(value)) {
                    const messages = value.filter(
                        (item): item is string => typeof item === "string"
                    );

                    if (messages.length > 0) {
                        return `${key}: ${messages.join(", ")}`;
                    }
                }

                if (typeof value === "string") {
                    return `${key}: ${value}`;
                }
            }
        }

        if (error.message === "Network Error") {
            return "Unable to connect to the server. Check your internet connection.";
        }
    }

    if (error instanceof Error) {
        return error.message;
    }

    return fallback;
}

function getAssessmentArray(data: unknown): SkillAssessment[] {
    if (Array.isArray(data)) {
        return data as SkillAssessment[];
    }

    if (
        data &&
        typeof data === "object" &&
        Array.isArray((data as AssessmentListResponse).results)
    ) {
        return (data as AssessmentListResponse).results!;
    }

    return [];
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

export default function SkillAssessmentsPage() {
    const router = useRouter();

    const [assessments, setAssessments] = useState<SkillAssessment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [startingId, setStartingId] = useState<number | null>(null);

    const requestSequence = useRef(0);
    const startingRef = useRef(false);
    const mountedRef = useRef(true);

    const fetchAssessments = useCallback(async () => {
        const currentRequest = ++requestSequence.current;

        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                "/skill-assessments/my-assessments/"
            );

            if (
                !mountedRef.current ||
                currentRequest !== requestSequence.current
            ) {
                return;
            }

            setAssessments(getAssessmentArray(response.data));
        } catch (err: unknown) {
            if (
                !mountedRef.current ||
                currentRequest !== requestSequence.current
            ) {
                return;
            }

            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                router.replace("/login");
                return;
            }

            setError(
                getApiErrorMessage(
                    err,
                    "Unable to load your skill assessments."
                )
            );
        } finally {
            if (
                mountedRef.current &&
                currentRequest === requestSequence.current
            ) {
                setLoading(false);
            }
        }
    }, [router]);

    useEffect(() => {
        mountedRef.current = true;

        // eslint-disable-next-line react-hooks/set-state-in-effect
        void fetchAssessments();

        return () => {
            mountedRef.current = false;
            requestSequence.current += 1;
        };
    }, [fetchAssessments]);

    const startAssessment = async (assessmentId: number) => {
        if (startingRef.current) {
            return;
        }

        try {
            startingRef.current = true;
            setStartingId(assessmentId);
            setError("");

            const csrfToken = await getCsrfToken();

            await api.post(
                `/skill-assessments/${assessmentId}/start/`,
                {},
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            if (!mountedRef.current) {
                return;
            }

            router.push(
                `/dashboard/skill-assessments/${assessmentId}`
            );
        } catch (err: unknown) {
            if (!mountedRef.current) {
                return;
            }

            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                router.replace("/login");
                return;
            }

            setError(
                getApiErrorMessage(
                    err,
                    "Unable to start this assessment."
                )
            );

            await fetchAssessments();
        } finally {
            startingRef.current = false;

            if (mountedRef.current) {
                setStartingId(null);
            }
        }
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case "COMPLETED":
                return "border-emerald-200 bg-emerald-50 text-emerald-700";
            case "IN_PROGRESS":
                return "border-violet-200 bg-violet-50 text-violet-700";
            case "FAILED":
                return "border-red-200 bg-red-50 text-red-700";
            default:
                return "border-amber-200 bg-amber-50 text-amber-700";
        }
    };

    const getStatusDescription = (status: string) => {
        switch (status) {
            case "COMPLETED":
                return "You have completed this assessment.";
            case "IN_PROGRESS":
                return "Continue where you left off.";
            case "FAILED":
                return "This assessment was not completed successfully.";
            default:
                return "Ready when you are.";
        }
    };

    const formatDate = (date: string) => {
        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Date unavailable";
        }

        return parsedDate.toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const pendingCount = assessments.filter(
        (item) => item.status === "PENDING"
    ).length;

    const inProgressCount = assessments.filter(
        (item) => item.status === "IN_PROGRESS"
    ).length;

    const completedCount = assessments.filter(
        (item) => item.status === "COMPLETED"
    ).length;

    return (
        <div className={`${displayFont.variable} space-y-6 pb-6`}>
            <section className="relative overflow-hidden rounded-[26px] bg-[#17172b] p-6 text-white shadow-sm sm:p-8">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
                <div className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="max-w-xl">
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d4f56a]">
                            <Sparkles size={14} />
                            SKILLS & DEVELOPMENT
                        </div>

                        <h1 className={`${displayFont.className} text-3xl font-bold sm:text-4xl`}>
                            Skill Assessments
                        </h1>

                        <p className="mt-3 max-w-lg text-sm leading-6 text-slate-300 sm:text-base">
                            Demonstrate your skills, complete recruiter-assigned tests,
                            and track your assessment progress in one place.
                        </p>
                    </div>

                    <div className="flex h-20 w-20 shrink-0 items-center justify-center self-start rounded-3xl bg-[#d4f56a] text-[#17172b] sm:h-24 sm:w-24 sm:self-center">
                        <BrainCircuit size={42} />
                    </div>
                </div>
            </section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                            <ClipboardCheck size={22} />
                        </div>
                        <span className="text-xs font-semibold text-slate-400">
                            PENDING
                        </span>
                    </div>
                    <p className={`${displayFont.className} mt-4 text-3xl font-bold text-[#17172b]`}>
                        {pendingCount}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                        Awaiting completion
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                            <Clock size={22} />
                        </div>
                        <span className="text-xs font-semibold text-slate-400">
                            IN PROGRESS
                        </span>
                    </div>
                    <p className={`${displayFont.className} mt-4 text-3xl font-bold text-[#17172b]`}>
                        {inProgressCount}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                        Currently active
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                            <Trophy size={22} />
                        </div>
                        <span className="text-xs font-semibold text-slate-400">
                            COMPLETED
                        </span>
                    </div>
                    <p className={`${displayFont.className} mt-4 text-3xl font-bold text-[#17172b]`}>
                        {completedCount}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                        Successfully completed
                    </p>
                </div>
            </section>

            <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className={`${displayFont.className} text-xl font-bold text-[#17172b]`}>
                        Your Assessments
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Tests assigned to you by recruiters.
                    </p>
                </div>

                <button
                    onClick={fetchAssessments}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-violet-300 hover:bg-violet-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </section>

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 shrink-0" size={18} />
                    <span>{error}</span>
                </div>
            )}

            {loading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                    <Loader2 className="mx-auto animate-spin text-violet-600" size={34} />
                    <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading your assessments...
                    </p>
                </div>
            ) : assessments.length === 0 ? (
                <div className="rounded-[24px] border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                        <ClipboardCheck size={32} />
                    </div>

                    <h2 className={`${displayFont.className} mt-5 text-xl font-bold text-[#17172b]`}>
                        No assessments assigned yet
                    </h2>

                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                        Recruiters can assign skill assessments after reviewing your
                        application. Your assigned tests will appear here.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {assessments.map((assessment) => (
                        <article
                            key={assessment.id}
                            className="flex min-w-0 flex-col rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md sm:p-6"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                                        <BookOpen size={23} />
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-slate-400">
                                            ASSESSMENT #{assessment.id}
                                        </p>
                                        <h3 className={`${displayFont.className} mt-1 break-words text-lg font-bold text-[#17172b]`}>
                                            {assessment.skill_name}
                                        </h3>
                                    </div>
                                </div>

                                <span
                                    className={`shrink-0 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide sm:text-xs ${getStatusStyle(assessment.status)}`}
                                >
                                    {assessment.status.replace("_", " ")}
                                </span>
                            </div>

                            <p className="mt-4 text-sm text-slate-500">
                                {getStatusDescription(assessment.status)}
                            </p>

                            <div className="mt-5 grid grid-cols-2 gap-3">
                                <div className="rounded-xl bg-[#f7f8fc] p-3">
                                    <div className="flex items-center gap-2 text-slate-500">
                                        <ClipboardCheck size={15} />
                                        <span className="text-xs font-medium">
                                            Questions
                                        </span>
                                    </div>
                                    <p className="mt-2 text-base font-bold text-[#17172b]">
                                        {assessment.total_questions}
                                    </p>
                                </div>

                                <div className="rounded-xl bg-[#f7f8fc] p-3">
                                    <div className="flex items-center gap-2 text-slate-500">
                                        <Clock size={15} />
                                        <span className="text-xs font-medium">
                                            Duration
                                        </span>
                                    </div>
                                    <p className="mt-2 text-base font-bold text-[#17172b]">
                                        {assessment.duration_minutes ?? "—"}
                                        <span className="ml-1 text-xs font-medium text-slate-500">
                                            min
                                        </span>
                                    </p>
                                </div>
                            </div>

                            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                                <CalendarDays size={15} />
                                Assigned: {formatDate(assessment.created_at)}
                            </div>

                            <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                                {assessment.status === "COMPLETED" ? (
                                    <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                                        <CheckCircle2 size={18} />
                                        Assessment completed
                                    </div>
                                ) : assessment.status === "FAILED" ? (
                                    <div className="flex items-center gap-2 text-sm font-semibold text-red-600">
                                        <AlertCircle size={18} />
                                        Assessment unsuccessful
                                    </div>
                                ) : (
                                    <span className="text-xs font-medium text-slate-400">
                                        {assessment.status === "IN_PROGRESS"
                                            ? "Your assessment is in progress"
                                            : "Ready to begin"}
                                    </span>
                                )}

                                {(assessment.status === "PENDING" ||
                                    assessment.status === "IN_PROGRESS") && (
                                        <button
                                            onClick={() => startAssessment(assessment.id)}
                                            disabled={startingId !== null}
                                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                        >
                                            {startingId === assessment.id ? (
                                                <>
                                                    <Loader2 className="animate-spin" size={16} />
                                                    Starting...
                                                </>
                                            ) : (
                                                <>
                                                    <Play size={16} />
                                                    {assessment.status === "IN_PROGRESS"
                                                        ? "Continue Assessment"
                                                        : "Start Assessment"}
                                                    <ArrowRight size={15} />
                                                </>
                                            )}
                                        </button>
                                    )}
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {!loading && assessments.length > 0 && (
                <div className="flex flex-col gap-3 rounded-2xl border border-violet-100 bg-violet-50 p-5 sm:flex-row sm:items-center">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700">
                        <Target size={21} />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-[#17172b]">
                            Keep developing your skills
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-600">
                            Complete your assigned assessments to demonstrate your
                            knowledge and strengthen your candidate profile.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
