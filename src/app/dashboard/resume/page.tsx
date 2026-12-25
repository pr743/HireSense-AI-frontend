"use client";

import {
    useCallback,
    useEffect,
    useState,
    type ChangeEvent,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import {
    ArrowLeft,
    BrainCircuit,
    FileText,
    UploadCloud,
    CheckCircle2,
    AlertCircle,
    Loader2,
    X,
    Sparkles,
    GraduationCap,
    BriefcaseBusiness,
    Lightbulb,
    ShieldCheck,
    Target,
    FileCheck2,
    Clock3,
    Trash2,
    RefreshCw,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import api from "@/app/lib/api";

const display = Bricolage_Grotesque({
    subsets: ["latin"],
    weight: ["600", "700", "800"],
});

interface Resume {
    id: number;
    original_filename: string;
    uploaded_at: string;
}

interface Analysis {
    id: number;
    extracted_skills: string[];
    extracted_education: string[];
    extracted_experience: string[];
    extracted_entities: {
        text: string;
        label: string;
        section: string;
    }[];
    quality_score: string;
    improvement_suggestions: string[];
    status: "PROCESSING" | "COMPLETED" | "FAILED" | string;
    resume: number;
    error_message?: string;
}

interface ApiList<T> {
    results?: T[];
}

function getListData<T>(
    data: T[] | ApiList<T> | null | undefined
): T[] {
    if (Array.isArray(data)) {
        return data;
    }

    if (data && Array.isArray(data.results)) {
        return data.results;
    }

    return [];
}

function getApiError(error: unknown): string {
    if (!axios.isAxiosError(error)) {
        return error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.";
    }

    const status = error.response?.status;
    const data: unknown = error.response?.data;

    if (status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (status === 403) {
        return "You do not have permission to perform this action. Please refresh the page and try again.";
    }

    if (status === 413) {
        return "The uploaded file is too large.";
    }

    if (status === 429) {
        return "Too many requests. Please wait and try again.";
    }

    if (status && status >= 500) {
        return "A server error occurred. Please try again later.";
    }

    if (data && typeof data === "object") {
        const messages: string[] = [];

        for (const [field, value] of Object.entries(data)) {
            if (typeof value === "string") {
                messages.push(
                    field === "detail" ? value : `${field}: ${value}`
                );
            } else if (Array.isArray(value)) {
                messages.push(
                    `${field}: ${value
                        .map((item) =>
                            typeof item === "string"
                                ? item
                                : JSON.stringify(item)
                        )
                        .join(", ")}`
                );
            } else if (value && typeof value === "object") {
                messages.push(`${field}: ${JSON.stringify(value)}`);
            }
        }

        if (messages.length > 0) {
            return messages.join(" | ");
        }
    }

    if (error.message === "Network Error") {
        return "Unable to connect to the server. Check your connection.";
    }

    return error.message || "Something went wrong. Please try again.";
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

export default function ResumePage() {
    const router = useRouter();

    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [uploadProgress, setUploadProgress] = useState(0);

    const [resumeId, setResumeId] = useState<number | null>(null);
    const [analysis, setAnalysis] = useState<Analysis | null>(null);

    const [existingResumes, setExistingResumes] = useState<Resume[]>([]);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [resumesLoading, setResumesLoading] = useState(true);

    const handleApiError = useCallback(
        (err: unknown) => {
            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                router.replace("/login");
                return;
            }

            setError(getApiError(err));
        },
        [router]
    );

    const fetchResumes = useCallback(async () => {
        setResumesLoading(true);

        try {
            const response = await api.get<Resume[] | ApiList<Resume>>(
                "/resumes/"
            );

            setExistingResumes(getListData(response.data));
        } catch (err: unknown) {
            handleApiError(err);
        } finally {
            setResumesLoading(false);
        }
    }, [handleApiError]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void fetchResumes();
    }, [fetchResumes]);

    const handleFileChange = (
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const selected = event.target.files?.[0];

        setError("");
        setSuccess("");
        setAnalysis(null);
        setResumeId(null);

        if (!selected) {
            setFile(null);
            return;
        }

        const extension = selected.name
            .split(".")
            .pop()
            ?.toLowerCase();

        if (!["pdf", "docx"].includes(extension || "")) {
            setError("Only PDF and DOCX files are allowed.");
            setFile(null);
            event.target.value = "";
            return;
        }

        if (selected.size === 0) {
            setError("The selected file is empty.");
            setFile(null);
            event.target.value = "";
            return;
        }

        if (selected.size > 5 * 1024 * 1024) {
            setError("File size must not exceed 5 MB.");
            setFile(null);
            event.target.value = "";
            return;
        }

        setFile(selected);
    };

    const handleUpload = async () => {
        if (!file || loading || analyzing || deletingId !== null) {
            return;
        }

        setLoading(true);
        setError("");
        setSuccess("");
        setUploadProgress(0);
        setResumeId(null);
        setAnalysis(null);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const csrfToken = await getCsrfToken();

            const response = await api.post<Resume>(
                "/resumes/",
                formData,
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                    onUploadProgress: (event) => {
                        if (event.total) {
                            setUploadProgress(
                                Math.round(
                                    (event.loaded / event.total) * 100
                                )
                            );
                        }
                    },
                }
            );

            const uploadedResume = response.data;

            if (
                !uploadedResume ||
                typeof uploadedResume.id !== "number"
            ) {
                throw new Error(
                    "The server did not return a valid resume ID."
                );
            }

            setResumeId(uploadedResume.id);
            setFile(null);
            setUploadProgress(100);
            setSuccess("Resume uploaded successfully.");

            await fetchResumes();
        } catch (err: unknown) {
            handleApiError(err);
        } finally {
            setLoading(false);
        }
    };

    const handleAnalyze = async () => {
        if (resumeId === null || analyzing || loading) {
            setError("Please upload a resume first.");
            return;
        }

        setAnalyzing(true);
        setError("");
        setSuccess("");
        setAnalysis(null);

        try {
            const csrfToken = await getCsrfToken();

            const response = await api.post<Analysis>(
                "/analysis/",
                {
                    resume: resumeId,
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            const result = response.data;
            setAnalysis(result);

            if (result.status === "COMPLETED") {
                setSuccess(
                    "Resume analysis completed successfully."
                );
            } else if (result.status === "FAILED") {
                setError(
                    result.error_message ||
                    "Resume analysis failed. Please check your resume and try again."
                );
            } else {
                setSuccess(
                    `Analysis returned status: ${result.status}.`
                );
            }

            await fetchResumes();
        } catch (err: unknown) {
            handleApiError(err);
        } finally {
            setAnalyzing(false);
        }
    };

    const handleDeleteResume = async (id: number) => {
        if (deletingId !== null || loading || analyzing) {
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to permanently delete this resume?"
        );

        if (!confirmed) {
            return;
        }

        setDeletingId(id);
        setError("");
        setSuccess("");

        try {
            const csrfToken = await getCsrfToken();

            await api.delete(`/resumes/${id}/`, {
                headers: {
                    "X-CSRFToken": csrfToken,
                },
            });

            setExistingResumes((previous) =>
                previous.filter((resume) => resume.id !== id)
            );

            if (resumeId === id) {
                setResumeId(null);
                setAnalysis(null);
            }

            setSuccess("Resume deleted successfully.");
        } catch (err: unknown) {
            handleApiError(err);
        } finally {
            setDeletingId(null);
        }
    };

    const score = Number(analysis?.quality_score);

    const safeScore = Number.isFinite(score)
        ? Math.max(0, Math.min(100, score))
        : 0;

    const formatFileSize = (size: number) =>
        (size / (1024 * 1024)).toFixed(2);

    const formatDate = (date: string) => {
        const parsed = new Date(date);

        return Number.isNaN(parsed.getTime())
            ? "Date unavailable"
            : parsed.toLocaleDateString();
    };

    return (
        <div className="mx-auto max-w-7xl space-y-8">
            <section className="flex flex-col gap-5">
                <Link
                    href="/dashboard"
                    className="inline-flex w-fit items-center gap-2 rounded-lg text-sm font-semibold text-slate-500 transition hover:text-violet-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600"
                >
                    <ArrowLeft size={17} />
                    Back to Dashboard
                </Link>

                <div>
                    <div className="mb-2 flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-violet-600" />
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                            AI Resume Intelligence
                        </p>
                    </div>

                    <h1
                        className={`${display.className} text-3xl font-bold tracking-tight text-[#17172b] sm:text-4xl`}
                    >
                        Resume Analysis
                    </h1>

                    <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500 sm:text-base">
                        Upload your resume and let HireSense AI evaluate your
                        professional profile, identify your skills and suggest
                        improvements.
                    </p>
                </div>
            </section>

            <section className="relative isolate overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-9">
                <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-64 w-64 rounded-full bg-violet-600/30 blur-3xl" />

                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="max-w-2xl">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-[#d4f56a]">
                            <Sparkles size={15} />
                            SMARTER RESUME ANALYSIS
                        </div>

                        <h2
                            className={`${display.className} mt-5 text-2xl font-bold leading-tight sm:text-3xl`}
                        >
                            Make your resume
                            <span className="text-[#d4f56a]">
                                {" "}stand out.
                            </span>
                        </h2>

                        <p className="mt-3 text-sm leading-7 text-slate-300">
                            Get insights into your skills, education,
                            experience and resume quality.
                        </p>
                    </div>

                    <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-white/10 bg-white/5 text-[#d4f56a] sm:flex">
                        <BrainCircuit size={52} strokeWidth={1.5} />
                    </div>
                </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
                    <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                            <UploadCloud size={24} />
                        </div>

                        <div>
                            <h2
                                className={`${display.className} text-xl font-bold text-[#17172b]`}
                            >
                                Upload your resume
                            </h2>

                            <p className="mt-1 text-sm leading-6 text-slate-500">
                                Select your latest resume from your device.
                            </p>
                        </div>
                    </div>

                    <label
                        className={`mt-7 flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-5 py-10 text-center transition ${file
                                ? "border-violet-400 bg-violet-50/60"
                                : "border-slate-300 bg-slate-50 hover:border-violet-400 hover:bg-violet-50/40"
                            }`}
                    >
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-violet-600 shadow-sm">
                            <UploadCloud size={30} />
                        </div>

                        <h3 className="mt-5 text-base font-bold text-[#17172b]">
                            Click to browse files
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            or select a resume from your computer
                        </p>

                        <span className="mt-4 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
                            PDF or DOCX · Maximum 5 MB
                        </span>

                        <input
                            type="file"
                            accept=".pdf,.docx"
                            onChange={handleFileChange}
                            disabled={
                                loading ||
                                analyzing ||
                                deletingId !== null
                            }
                            className="hidden"
                        />
                    </label>

                    {file && (
                        <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50/60 p-4">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-violet-600">
                                    <FileText size={22} />
                                </div>

                                <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-[#17172b]">
                                        {file.name}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        {formatFileSize(file.size)} MB
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setFile(null);
                                    setError("");
                                    setSuccess("");
                                }}
                                disabled={loading || analyzing}
                                aria-label="Remove selected file"
                                className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-red-600 disabled:opacity-50"
                            >
                                <X size={19} />
                            </button>
                        </div>
                    )}

                    {loading && (
                        <div className="mt-5 rounded-xl bg-slate-50 p-4">
                            <div className="mb-3 flex justify-between text-sm font-medium text-slate-600">
                                <span>Uploading resume...</span>
                                <span>{uploadProgress}%</span>
                            </div>

                            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                                <div
                                    className="h-full rounded-full bg-violet-600 transition-all duration-300"
                                    style={{
                                        width: `${uploadProgress}%`,
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {error && (
                        <div
                            role="alert"
                            className="mt-5 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
                        >
                            <AlertCircle
                                size={19}
                                className="mt-0.5 shrink-0"
                            />
                            <p className="break-words">{error}</p>
                        </div>
                    )}

                    {success && (
                        <div
                            role="status"
                            className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-700"
                        >
                            <CheckCircle2
                                size={19}
                                className="mt-0.5 shrink-0"
                            />
                            <p>{success}</p>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={handleUpload}
                        disabled={
                            !file ||
                            loading ||
                            analyzing ||
                            deletingId !== null
                        }
                        className="mt-7 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-600/15 transition hover:-translate-y-0.5 hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                    >
                        {loading ? (
                            <>
                                <Loader2
                                    size={19}
                                    className="animate-spin"
                                />
                                Uploading Resume...
                            </>
                        ) : (
                            <>
                                <UploadCloud size={19} />
                                Upload Resume
                            </>
                        )}
                    </button>

                    {resumeId !== null && (
                        <button
                            type="button"
                            onClick={handleAnalyze}
                            disabled={
                                analyzing ||
                                loading ||
                                deletingId !== null
                            }
                            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#17172b] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#292943] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {analyzing ? (
                                <>
                                    <Loader2
                                        size={19}
                                        className="animate-spin"
                                    />
                                    Analyzing Resume...
                                </>
                            ) : (
                                <>
                                    <Sparkles
                                        size={19}
                                        className="text-[#d4f56a]"
                                    />
                                    Analyze Resume with AI
                                </>
                            )}
                        </button>
                    )}
                </div>

                <aside className="space-y-4">
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                        <h3
                            className={`${display.className} text-lg font-bold text-[#17172b]`}
                        >
                            Upload Guidelines
                        </h3>

                        <div className="mt-5 space-y-4">
                            <div className="flex items-center gap-3">
                                <FileCheck2
                                    className="shrink-0 text-violet-600"
                                    size={20}
                                />
                                <div>
                                    <p className="text-sm font-semibold text-slate-800">
                                        Supported formats
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        PDF and DOCX
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <UploadCloud
                                    className="shrink-0 text-violet-600"
                                    size={20}
                                />
                                <div>
                                    <p className="text-sm font-semibold text-slate-800">
                                        Maximum file size
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        5 MB per file
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <ShieldCheck
                                    className="shrink-0 text-emerald-600"
                                    size={20}
                                />
                                <div>
                                    <p className="text-sm font-semibold text-slate-800">
                                        Secure upload
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Authenticated account access
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-6">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm">
                            <Lightbulb size={21} />
                        </div>

                        <h3 className="mt-4 font-bold text-[#17172b]">
                            Improve your results
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-slate-600">
                            Use a clear, up-to-date resume with your skills,
                            education and work experience included.
                        </p>
                    </div>
                </aside>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                            Resume Management
                        </p>

                        <h2
                            className={`${display.className} mt-2 text-xl font-bold text-[#17172b]`}
                        >
                            Your Uploaded Resumes
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            View and manage your previously uploaded resumes.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={fetchResumes}
                        disabled={resumesLoading || deletingId !== null}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={resumesLoading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>

                <div className="mt-6">
                    {resumesLoading ? (
                        <div className="flex items-center justify-center gap-3 rounded-xl bg-slate-50 p-8 text-sm text-slate-500">
                            <Loader2
                                size={20}
                                className="animate-spin"
                            />
                            Loading your resumes...
                        </div>
                    ) : existingResumes.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                            <FileText
                                size={32}
                                className="mx-auto text-slate-400"
                            />

                            <p className="mt-3 font-semibold text-[#17172b]">
                                No uploaded resumes
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                                Your uploaded resumes will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {existingResumes.map((resume) => (
                                <div
                                    key={resume.id}
                                    className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-violet-200 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                            <FileText size={21} />
                                        </div>

                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-[#17172b]">
                                                {resume.original_filename}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-500">
                                                Resume ID: {resume.id}
                                                {" · "}
                                                Uploaded:{" "}
                                                {formatDate(resume.uploaded_at)}
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDeleteResume(resume.id)
                                        }
                                        disabled={
                                            deletingId !== null ||
                                            loading ||
                                            analyzing
                                        }
                                        className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {deletingId === resume.id ? (
                                            <Loader2
                                                size={16}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Trash2 size={16} />
                                        )}

                                        {deletingId === resume.id
                                            ? "Deleting..."
                                            : "Delete Resume"}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {analysis && (
                <section className="space-y-6">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                                AI Evaluation
                            </p>

                            <h2
                                className={`${display.className} mt-2 text-2xl font-bold text-[#17172b] sm:text-3xl`}
                            >
                                Resume Analysis Results
                            </h2>

                            <p className="mt-2 text-sm text-slate-500">
                                Analysis ID: {analysis.id}
                            </p>
                        </div>

                        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700">
                            <Clock3 size={14} />
                            {analysis.status}
                        </span>
                    </div>

                    {analysis.status === "FAILED" && (
                        <div
                            role="alert"
                            className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
                        >
                            <AlertCircle
                                size={19}
                                className="mt-0.5 shrink-0"
                            />
                            <p>
                                {analysis.error_message ||
                                    "Resume analysis failed. Please try again."}
                            </p>
                        </div>
                    )}

                    {analysis.status === "COMPLETED" && (
                        <>
                            <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
                                <div className="rounded-2xl bg-[#17172b] p-6 text-white shadow-lg sm:p-8">
                                    <p className="text-sm font-semibold text-slate-300">
                                        Resume Quality Score
                                    </p>

                                    <div className="mt-5 flex items-end gap-2">
                                        <span
                                            className={`${display.className} text-5xl font-bold text-[#d4f56a]`}
                                        >
                                            {analysis.quality_score || "0"}
                                        </span>

                                        <span className="mb-1 text-xl text-slate-300">
                                            / 100
                                        </span>
                                    </div>

                                    <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                                        <div
                                            className="h-full rounded-full bg-[#d4f56a]"
                                            style={{
                                                width: `${safeScore}%`,
                                            }}
                                        />
                                    </div>

                                    <p className="mt-4 text-xs leading-5 text-slate-400">
                                        Your resume evaluation score based on
                                        the available analysis.
                                    </p>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-3">
                                    {[
                                        {
                                            title: "Skills",
                                            value: analysis.extracted_skills?.length || 0,
                                            icon: Target,
                                        },
                                        {
                                            title: "Education",
                                            value: analysis.extracted_education?.length || 0,
                                            icon: GraduationCap,
                                        },
                                        {
                                            title: "Experience",
                                            value: analysis.extracted_experience?.length || 0,
                                            icon: BriefcaseBusiness,
                                        },
                                    ].map((item) => {
                                        const Icon = item.icon;

                                        return (
                                            <div
                                                key={item.title}
                                                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                                            >
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                                    <Icon size={20} />
                                                </div>

                                                <p className="mt-5 text-3xl font-bold text-[#17172b]">
                                                    {item.value}
                                                </p>

                                                <p className="mt-1 text-sm text-slate-500">
                                                    {item.title} identified
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
                                <h3
                                    className={`${display.className} text-lg font-bold text-[#17172b]`}
                                >
                                    Extracted Skills
                                </h3>

                                <div className="mt-4 flex flex-wrap gap-2">
                                    {analysis.extracted_skills?.length > 0 ? (
                                        analysis.extracted_skills.map(
                                            (skill, index) => (
                                                <span
                                                    key={`${skill}-${index}`}
                                                    className="rounded-full border border-violet-100 bg-violet-50 px-3 py-2 text-sm font-medium text-violet-700"
                                                >
                                                    {skill}
                                                </span>
                                            )
                                        )
                                    ) : (
                                        <p className="text-sm text-slate-500">
                                            No skills were identified.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid gap-5 lg:grid-cols-2">
                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                            <GraduationCap size={21} />
                                        </div>

                                        <h3
                                            className={`${display.className} text-lg font-bold text-[#17172b]`}
                                        >
                                            Education
                                        </h3>
                                    </div>

                                    {analysis.extracted_education?.length > 0 ? (
                                        <ul className="mt-5 space-y-3">
                                            {analysis.extracted_education.map(
                                                (item, index) => (
                                                    <li
                                                        key={`${item}-${index}`}
                                                        className="flex items-start gap-3 text-sm leading-6 text-slate-600"
                                                    >
                                                        <CheckCircle2
                                                            size={17}
                                                            className="mt-1 shrink-0 text-emerald-500"
                                                        />
                                                        {item}
                                                    </li>
                                                )
                                            )}
                                        </ul>
                                    ) : (
                                        <p className="mt-5 text-sm text-slate-500">
                                            No education details were identified.
                                        </p>
                                    )}
                                </div>

                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                            <BriefcaseBusiness size={20} />
                                        </div>

                                        <h3
                                            className={`${display.className} text-lg font-bold text-[#17172b]`}
                                        >
                                            Work Experience
                                        </h3>
                                    </div>

                                    {analysis.extracted_experience?.length > 0 ? (
                                        <ul className="mt-5 space-y-3">
                                            {analysis.extracted_experience.map(
                                                (item, index) => (
                                                    <li
                                                        key={`${item}-${index}`}
                                                        className="flex items-start gap-3 text-sm leading-6 text-slate-600"
                                                    >
                                                        <CheckCircle2
                                                            size={17}
                                                            className="mt-1 shrink-0 text-emerald-500"
                                                        />
                                                        {item}
                                                    </li>
                                                )
                                            )}
                                        </ul>
                                    ) : (
                                        <p className="mt-5 text-sm text-slate-500">
                                            No experience details were identified.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm sm:p-7">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                        <Lightbulb size={21} />
                                    </div>

                                    <h3
                                        className={`${display.className} text-lg font-bold text-[#17172b]`}
                                    >
                                        Improvement Suggestions
                                    </h3>
                                </div>

                                {analysis.improvement_suggestions?.length > 0 ? (
                                    <div className="mt-5 space-y-3">
                                        {analysis.improvement_suggestions.map(
                                            (item, index) => (
                                                <div
                                                    key={`${item}-${index}`}
                                                    className="flex items-start gap-3 rounded-xl bg-amber-50/60 p-4"
                                                >
                                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700">
                                                        {index + 1}
                                                    </span>

                                                    <p className="text-sm leading-6 text-slate-700">
                                                        {item}
                                                    </p>
                                                </div>
                                            )
                                        )}
                                    </div>
                                ) : (
                                    <p className="mt-5 text-sm text-slate-500">
                                        No improvement suggestions are available.
                                    </p>
                                )}
                            </div>
                        </>
                    )}
                </section>
            )}

            <section>
                <div className="mb-5">
                    <h2
                        className={`${display.className} text-xl font-bold text-[#17172b]`}
                    >
                        What HireSense AI Evaluates
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Key areas covered by your resume analysis.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    {[
                        {
                            title: "Skills Analysis",
                            description:
                                "Identify technical and professional skills from your resume.",
                            icon: Target,
                        },
                        {
                            title: "Resume Quality",
                            description:
                                "Evaluate your resume quality and professional presentation.",
                            icon: FileCheck2,
                        },
                        {
                            title: "Improvement Tips",
                            description:
                                "Discover areas where your resume can be strengthened.",
                            icon: Lightbulb,
                        },
                    ].map((item) => {
                        const Icon = item.icon;

                        return (
                            <div
                                key={item.title}
                                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                            >
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                    <Icon size={21} />
                                </div>

                                <h3 className="mt-4 font-bold text-[#17172b]">
                                    {item.title}
                                </h3>

                                <p className="mt-2 text-sm leading-6 text-slate-500">
                                    {item.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
