"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
    ArrowLeft,
    ArrowRight,
    Clock,
    CheckCircle2,
    Loader2,
    BrainCircuit,
    Trophy,
    Target,
    AlertCircle,
    Sparkles,
    ShieldCheck,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import api from "@/app/lib/api";
import axios from "axios";

const displayFont = Bricolage_Grotesque({
    subsets: ["latin"],
    variable: "--font-display",
});

interface Question {
    id: number;
    question_text: string;
    question_type: string;
    difficulty: string;
    options: string[];
    points: number;
    order: number;
    is_answered: boolean;
}

interface Assessment {
    id: number;
    skill_name: string;
    total_questions: number;
    duration_minutes: number;
    started_at: string;
    expires_at: string;
    status: string;
    questions: Question[];
}

interface AssessmentResult {
    score: number | string;
    correct_answers: number;
    total_questions: number;
    proficiency_level: string;
    status: string;
}

function getApiErrorMessage(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const data = error.response?.data;

        if (status === 401) {
            return "Your session has expired. Please log in again.";
        }

        if (status === 403) {
            return "Your request could not be verified. Please refresh the page and try again.";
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

export default function SkillAssessmentPage() {
    const params = useParams();
    const router = useRouter();
    const assessmentId = params.id as string;

    const [assessment, setAssessment] = useState<Assessment | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
    const [remainingSeconds, setRemainingSeconds] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState<AssessmentResult | null>(null);

    const mountedRef = useRef(false);
    const submitLockRef = useRef(false);
    const resultRequestRef = useRef(false);

    const loadAssessment = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const csrfToken = await getCsrfToken();

            const response = await api.post(
                `/skill-assessments/${assessmentId}/start/`,
                {},
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            if (!mountedRef.current) return;

            const data = response.data as Assessment;

            if (!Array.isArray(data.questions)) {
                throw new Error("Invalid assessment response.");
            }

            setAssessment(data);

            const unanswered = data.questions.findIndex(
                (question) => !question.is_answered
            );

            setCurrentIndex(unanswered === -1 ? 0 : unanswered);

            const expiryTime = new Date(data.expires_at).getTime();

            if (Number.isNaN(expiryTime)) {
                throw new Error("The assessment expiry time is invalid.");
            }

            setRemainingSeconds(
                Math.max(
                    0,
                    Math.floor((expiryTime - Date.now()) / 1000)
                )
            );
        } catch (err: unknown) {
            if (!mountedRef.current) return;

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
                    err instanceof Error
                        ? err.message
                        : "Unable to load this assessment."
                )
            );
        } finally {
            if (mountedRef.current) {
                setLoading(false);
            }
        }
    }, [assessmentId, router]);

    const loadResult = useCallback(async () => {
        if (resultRequestRef.current || !mountedRef.current) {
            return;
        }

        resultRequestRef.current = true;

        try {
            const response = await api.get(
                `/skill-assessments/${assessmentId}/result/`
            );

            if (!mountedRef.current) return;

            setResult(response.data);
            setError("");
        } catch (err: unknown) {
            if (!mountedRef.current) return;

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
                    "Unable to load assessment result."
                )
            );
        } finally {
            resultRequestRef.current = false;
        }
    }, [assessmentId, router]);

    useEffect(() => {
        mountedRef.current = true;

        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadAssessment();

        return () => {
            mountedRef.current = false;
        };
    }, [loadAssessment]);

    useEffect(() => {
        if (!assessment || result || remainingSeconds <= 0) {
            return;
        }

        const timer = window.setInterval(() => {
            setRemainingSeconds((previous) => Math.max(0, previous - 1));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [assessment, result, remainingSeconds > 0]);

    useEffect(() => {
        if (
            remainingSeconds !== 0 ||
            !assessment ||
            result ||
            loading
        ) {
            return;
        }

        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadResult();
    }, [remainingSeconds, assessment, result, loading, loadResult]);

    const submitAnswer = async () => {
        if (!assessment || submitLockRef.current) return;

        const question = assessment.questions[currentIndex];

        if (!question || question.is_answered) return;

        const answer = selectedAnswers[question.id];

        if (!answer) {
            setError("Please select an answer before submitting.");
            return;
        }

        try {
            submitLockRef.current = true;
            setSubmitting(true);
            setError("");

            const csrfToken = await getCsrfToken();

            const response = await api.post(
                `/skill-assessments/${assessmentId}/submit-answer/`,
                {
                    question_id: question.id,
                    answer_text: answer,
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            if (!mountedRef.current) return;

            const updatedQuestions = assessment.questions.map((item) =>
                item.id === question.id
                    ? { ...item, is_answered: true }
                    : item
            );

            setAssessment({
                ...assessment,
                questions: updatedQuestions,
            });

            const responseStatus = response.data?.assessment_status;

            if (responseStatus === "COMPLETED") {
                await loadResult();
                return;
            }

            const nextIndex = updatedQuestions.findIndex(
                (item) => !item.is_answered
            );

            if (nextIndex === -1) {
                await loadResult();
            } else {
                setCurrentIndex(nextIndex);
            }
        } catch (err: unknown) {
            if (!mountedRef.current) return;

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
                    "Unable to submit your answer."
                )
            );

            if (
                axios.isAxiosError(err) &&
                err.response?.data?.assessment_status === "COMPLETED"
            ) {
                await loadResult();
            }
        } finally {
            submitLockRef.current = false;

            if (mountedRef.current) {
                setSubmitting(false);
            }
        }
    };

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const remaining = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(
            remaining
        ).padStart(2, "0")}`;
    };

    if (loading) {
        return (
            <div className={`${displayFont.variable} flex min-h-[70vh] items-center justify-center`}>
                <div className="text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50">
                        <Loader2 className="animate-spin text-violet-600" size={30} />
                    </div>
                    <p className="mt-5 text-sm font-medium text-slate-500">
                        Loading your assessment...
                    </p>
                </div>
            </div>
        );
    }

    if (result) {
        const score = Math.min(
            100,
            Math.max(0, Number(result.score) || 0)
        );

        return (
            <div className={`${displayFont.variable} mx-auto max-w-4xl space-y-6 py-4`}>
                <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
                    <div className="relative overflow-hidden bg-[#17172b] px-6 py-12 text-center text-white sm:px-10 sm:py-16">
                        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
                        <div className="absolute -bottom-24 -left-12 h-56 w-56 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                        <div className="relative">
                            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#d4f56a] text-[#17172b] shadow-lg">
                                <Trophy size={38} />
                            </div>

                            <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#d4f56a]">
                                Assessment completed
                            </p>

                            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
                                Your results are ready.
                            </h1>

                            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-300">
                                Your {assessment?.skill_name || "skill"} assessment has been evaluated.
                                Here is a summary of your performance.
                            </p>
                        </div>
                    </div>

                    <div className="p-5 sm:p-8">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="rounded-2xl border border-slate-200 bg-[#f7f8fc] p-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                                        <Target size={22} />
                                    </div>
                                    <span className="text-xs font-semibold text-slate-400">
                                        PERFORMANCE
                                    </span>
                                </div>
                                <p className="mt-5 text-sm font-medium text-slate-500">
                                    Your score
                                </p>
                                <p className={`${displayFont.className} mt-1 text-4xl font-bold text-[#17172b]`}>
                                    {score.toFixed(2)}%
                                </p>
                                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200">
                                    <div
                                        className="h-full rounded-full bg-violet-600"
                                        style={{ width: `${score}%` }}
                                    />
                                </div>
                            </div>

                            <div className="rounded-2xl border border-slate-200 bg-[#f7f8fc] p-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                                        <CheckCircle2 size={22} />
                                    </div>
                                    <span className="text-xs font-semibold text-slate-400">
                                        ACCURACY
                                    </span>
                                </div>
                                <p className="mt-5 text-sm font-medium text-slate-500">
                                    Correct answers
                                </p>
                                <p className={`${displayFont.className} mt-1 text-4xl font-bold text-[#17172b]`}>
                                    {result.correct_answers}
                                    <span className="text-2xl text-slate-400">
                                        /{result.total_questions}
                                    </span>
                                </p>
                                <p className="mt-4 text-xs text-slate-500">
                                    Questions answered correctly
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-violet-100 bg-violet-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700">
                                    <BrainCircuit size={23} />
                                </div>
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                                        Proficiency level
                                    </p>
                                    <p className={`${displayFont.className} mt-1 text-xl font-bold text-[#17172b]`}>
                                        {result.proficiency_level}
                                    </p>
                                </div>
                            </div>
                            <ShieldCheck className="hidden text-violet-400 sm:block" size={30} />
                        </div>

                        <button
                            onClick={() => router.push("/dashboard/skill-assessments")}
                            className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#17172b] px-6 py-4 text-sm font-semibold text-white transition hover:bg-violet-700"
                        >
                            Back to My Assessments
                            <ArrowRight size={18} />
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (error && !assessment) {
        return (
            <div className={`${displayFont.variable} mx-auto mt-12 max-w-lg rounded-[28px] border border-slate-200 bg-white p-8 text-center shadow-sm`}>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                    <AlertCircle size={32} />
                </div>
                <h2 className={`${displayFont.className} mt-5 text-2xl font-bold text-[#17172b]`}>
                    Unable to open assessment
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-500">{error}</p>
                <button
                    onClick={() => router.back()}
                    className="mt-6 rounded-xl bg-[#17172b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                >
                    Go Back
                </button>
            </div>
        );
    }

    if (!assessment) return null;

    const question = assessment.questions[currentIndex];

    if (!question) {
        return (
            <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="text-sm text-slate-600">
                    No questions are available for this assessment.
                </p>
                <button
                    onClick={() => router.push("/dashboard/skill-assessments")}
                    className="mt-5 rounded-xl bg-[#17172b] px-5 py-3 text-sm font-semibold text-white"
                >
                    Back to Assessments
                </button>
            </div>
        );
    }

    const answeredCount = assessment.questions.filter(
        (item) => item.is_answered
    ).length;

    const progress = assessment.total_questions > 0
        ? (answeredCount / assessment.total_questions) * 100
        : 0;

    const isTimeLow = remainingSeconds <= 60;

    return (
        <div className={`${displayFont.variable} mx-auto max-w-6xl space-y-5 py-3 sm:space-y-6 sm:py-5`}>
            <button
                onClick={() => router.push("/dashboard/skill-assessments")}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-700"
            >
                <ArrowLeft size={17} />
                Back to My Assessments
            </button>

            <section className="relative overflow-hidden rounded-[26px] bg-[#17172b] p-5 text-white shadow-sm sm:p-7">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
                <div className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#d4f56a] text-[#17172b]">
                                <BrainCircuit size={28} />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d4f56a]">
                                    Skill assessment
                                </p>
                                <h1 className={`${displayFont.className} mt-1 text-2xl font-bold sm:text-3xl`}>
                                    {assessment.skill_name}
                                </h1>
                                <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                                    Assessment #{assessment.id} · {assessment.total_questions} Questions
                                </p>
                            </div>
                        </div>

                        <div className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 sm:w-auto sm:min-w-[175px] ${isTimeLow
                            ? "border-red-400/40 bg-red-500/15 text-red-200"
                            : "border-white/10 bg-white/10 text-white"
                            }`}>
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                                    Time remaining
                                </p>
                                <div className="mt-1 flex items-center gap-2">
                                    <Clock size={18} />
                                    <span className="text-2xl font-bold tabular-nums">
                                        {formatTime(remainingSeconds)}
                                    </span>
                                </div>
                            </div>
                            {isTimeLow && (
                                <span className="rounded-lg bg-red-500/20 px-2 py-1 text-[10px] font-bold uppercase">
                                    Hurry
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="mt-7">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-200">
                                Assessment progress
                            </span>
                            <span className="font-bold text-[#d4f56a]">
                                {answeredCount} of {assessment.total_questions} completed
                            </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                            <div
                                className="h-full rounded-full bg-[#d4f56a] transition-all duration-500"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                </div>
            </section>

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_270px]">
                <section className="min-w-0 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:p-8">
                    {error && (
                        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                            <AlertCircle className="mt-0.5 shrink-0" size={18} />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="rounded-lg bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700">
                            QUESTION {currentIndex + 1} / {assessment.total_questions}
                        </span>

                        <span className={`rounded-lg px-3 py-2 text-xs font-bold ${question.difficulty?.toLowerCase() === "hard"
                            ? "bg-red-50 text-red-700"
                            : question.difficulty?.toLowerCase() === "easy"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}>
                            {question.difficulty}
                        </span>
                    </div>

                    <h2 className={`${displayFont.className} mt-6 text-xl font-bold leading-relaxed text-[#17172b] sm:text-2xl`}>
                        {question.question_text}
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        Select one correct answer from the options below.
                    </p>

                    <div className="mt-7 space-y-3">
                        {question.options.map((option, index) => {
                            const isSelected =
                                selectedAnswers[question.id] === option;

                            return (
                                <button
                                    key={index}
                                    disabled={question.is_answered || submitting}
                                    onClick={() => {
                                        setError("");
                                        setSelectedAnswers((previous) => ({
                                            ...previous,
                                            [question.id]: option,
                                        }));
                                    }}
                                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition sm:gap-4 sm:p-4 ${isSelected
                                        ? "border-violet-600 bg-violet-50 ring-2 ring-violet-100"
                                        : "border-slate-200 bg-white hover:border-violet-300 hover:bg-slate-50"
                                        } ${question.is_answered
                                            ? "cursor-not-allowed opacity-60"
                                            : ""
                                        }`}
                                >
                                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${isSelected
                                        ? "bg-violet-600 text-white"
                                        : "bg-slate-100 text-slate-600"
                                        }`}>
                                        {String.fromCharCode(65 + index)}
                                    </span>

                                    <span className="min-w-0 flex-1 text-sm font-medium leading-relaxed text-slate-800">
                                        {option}
                                    </span>

                                    {isSelected && (
                                        <CheckCircle2
                                            className="shrink-0 text-violet-600"
                                            size={20}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {question.is_answered && (
                        <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
                            <CheckCircle2 size={18} />
                            Your answer has been submitted.
                        </div>
                    )}

                    <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                        <button
                            disabled={currentIndex === 0 || submitting}
                            onClick={() => setCurrentIndex((previous) => previous - 1)}
                            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ArrowLeft size={17} />
                            Previous
                        </button>

                        {question.is_answered ? (
                            <button
                                disabled={
                                    currentIndex === assessment.questions.length - 1 ||
                                    submitting
                                }
                                onClick={() => setCurrentIndex((previous) => previous + 1)}
                                className="flex items-center justify-center gap-2 rounded-xl bg-[#17172b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-40"
                            >
                                Next Question
                                <ArrowRight size={17} />
                            </button>
                        ) : (
                            <button
                                disabled={!selectedAnswers[question.id] || submitting}
                                onClick={submitAnswer}
                                className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="animate-spin" size={17} />
                                        Submitting...
                                    </>
                                ) : (
                                    <>
                                        Submit Answer
                                        <ArrowRight size={17} />
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </section>

                <aside className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <h3 className={`${displayFont.className} font-bold text-[#17172b]`}>
                                Question Navigator
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                                Track your progress
                            </p>
                        </div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                            <Target size={20} />
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-5 gap-2">
                        {assessment.questions.map((item, index) => (
                            <button
                                key={item.id}
                                onClick={() => setCurrentIndex(index)}
                                disabled={submitting}
                                className={`flex h-10 w-full items-center justify-center rounded-lg text-sm font-bold transition ${currentIndex === index
                                    ? "bg-violet-600 text-white ring-2 ring-violet-200"
                                    : item.is_answered
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    }`}
                                title={`Question ${index + 1}`}
                            >
                                {index + 1}
                            </button>
                        ))}
                    </div>

                    <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                            <span className="h-3 w-3 rounded bg-violet-600" />
                            Current question
                        </div>
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                            <span className="h-3 w-3 rounded bg-emerald-200" />
                            Answered
                        </div>
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                            <span className="h-3 w-3 rounded bg-slate-200" />
                            Not answered
                        </div>
                    </div>

                    <div className="mt-6 rounded-xl bg-[#f7f8fc] p-4">
                        <div className="flex items-center gap-2 text-violet-700">
                            <Sparkles size={16} />
                            <span className="text-xs font-bold">Assessment tip</span>
                        </div>
                        <p className="mt-2 text-xs leading-5 text-slate-500">
                            Read each question carefully before selecting your answer.
                            Your progress is tracked as you submit.
                        </p>
                    </div>
                </aside>
            </div>
        </div>
    );
}
