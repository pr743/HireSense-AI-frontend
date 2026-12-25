"use client";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import api from "@/app/lib/api";
import {
    FileText,
    RefreshCw,
    Search,
    BriefcaseBusiness,
    Clock,
    Users,
    CalendarDays,
    ClipboardCheck,
    X,
    Award,
    Sparkles,
    CheckCircle2,
    AlertCircle,
    Loader2,
    UserRound,
    ChevronDown,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";

const headingFont = Bricolage_Grotesque({
    subsets: ["latin"],
    variable: "--font-bricolage",
});

interface Application {
    id: number;
    candidate: number;
    candidate_name: string;
    job: number;
    job_title: string;
    company_name: string;
    resume: number | null;
    resume_filename: string | null;
    status: string;
    cover_letter: string;
    applied_at: string;
    updated_at: string;
}

interface Job {
    id: number;
    required_skills?: string[] | string;
}

interface AssessmentResponse {
    id: number;
    skill_name: string;
    total_questions: number;
    duration_minutes: number;
    status: string;
}

interface CompletedAssessment {
    id: number;
    application_id: number;
    candidate_id: number;
    skill_name: string;
    total_questions: number;
    correct_answers: number;
    score: string;
    proficiency_level: string;
    duration_minutes: number;
    completed_at: string;
    status: string;
}

interface CsrfResponse {
    csrfToken: string;
}

const ALLOWED_STATUSES = [
    "UNDER_REVIEW",
    "SHORTLISTED",
    "INTERVIEW",
    "SELECTED",
    "REJECTED",
];

const getResults = <T,>(data: T[] | { results?: T[] }): T[] => {
    if (Array.isArray(data)) return data;
    return data?.results || [];
};

export default function RecruiterApplicationsPage() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [jobs, setJobs] = useState<Job[]>([]);

    const [completedAssessments, setCompletedAssessments] = useState<
        Record<number, CompletedAssessment[]>
    >({});

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const [savingId, setSavingId] = useState<number | null>(null);
    const [downloadingResumeId, setDownloadingResumeId] =
        useState<number | null>(null);

    const [updateMessage, setUpdateMessage] = useState("");

    const [selectedApplication, setSelectedApplication] =
        useState<Application | null>(null);

    const [selectedSkill, setSelectedSkill] = useState("");
    const [difficulty, setDifficulty] = useState("BEGINNER");
    const [questionCount, setQuestionCount] = useState(5);

    const [assigning, setAssigning] = useState(false);
    const [assessmentMessage, setAssessmentMessage] = useState("");
    const [assessmentError, setAssessmentError] = useState("");

    const [assignedAssessments, setAssignedAssessments] = useState<
        Record<number, AssessmentResponse>
    >({});

    const assignmentLock = useRef(false);
    const requestSequence = useRef(0);
    const mounted = useRef(false);

    const getCsrfToken = async (): Promise<string> => {
        const response = await api.get<CsrfResponse>("/accounts/login/");

        if (!response.data?.csrfToken) {
            throw new Error("Unable to retrieve the security token. Please refresh the page and try again.");
        }

        return response.data.csrfToken;
    };

    const loadApplications = useCallback(async () => {
        const requestId = ++requestSequence.current;

        try {
            setLoading(true);
            setError("");

            const [applicationResponse, jobResponse] = await Promise.all([
                api.get<Application[] | { results?: Application[] }>(
                    "/applications/recruiter/"
                ),
                api.get<Job[] | { results?: Job[] }>("/jobs/"),
            ]);

            if (!mounted.current || requestId !== requestSequence.current) {
                return;
            }

            const applicationList = getResults(applicationResponse.data);
            const jobList = getResults(jobResponse.data);

            setApplications(applicationList);
            setJobs(jobList);

            const assessmentResponses = await Promise.all(
                applicationList.map(async (application) => {
                    try {
                        const response = await api.get<
                            CompletedAssessment[] | { results?: CompletedAssessment[] }
                        >(
                            `/skill-assessments/recruiter/application/${application.id}/`
                        );

                        return {
                            applicationId: application.id,
                            assessments: getResults(response.data),
                        };
                    } catch {
                        return {
                            applicationId: application.id,
                            assessments: [],
                        };
                    }
                })
            );

            if (!mounted.current || requestId !== requestSequence.current) {
                return;
            }

            const assessmentMap: Record<number, CompletedAssessment[]> = {};

            assessmentResponses.forEach((item) => {
                assessmentMap[item.applicationId] = item.assessments;
            });

            setCompletedAssessments(assessmentMap);
        } catch (err: unknown) {
            if (!mounted.current || requestId !== requestSequence.current) {
                return;
            }

            const apiError = err as {
                response?: { data?: { detail?: string } };
                message?: string;
            };

            setError(
                apiError.response?.data?.detail ||
                apiError.message ||
                "Unable to load applications or jobs."
            );
        } finally {
            if (mounted.current && requestId === requestSequence.current) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        mounted.current = true;

        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadApplications();

        return () => {
            mounted.current = false;
            requestSequence.current += 1;
        };
    }, [loadApplications]);

    const downloadResume = async (application: Application) => {
        if (!application.resume) {
            setError("No resume is attached to this application.");
            return;
        }

        try {
            setDownloadingResumeId(application.resume);
            setError("");

            const response = await api.get<Blob>(
                `/resumes/${application.resume}/download/`,
                {
                    responseType: "blob",
                }
            );

            const blob = new Blob([response.data]);
            const downloadUrl = window.URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download =
                application.resume_filename ||
                `resume-${application.resume}`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.setTimeout(() => {
                window.URL.revokeObjectURL(downloadUrl);
            }, 1000);
        } catch {
            setError(
                `Unable to download the resume for application #${application.id}. The file may be unavailable or you may not have permission to access it.`
            );
        } finally {
            setDownloadingResumeId(null);
        }
    };

    const updateApplicationStatus = async (
        applicationId: number,
        newStatus: string
    ) => {
        if (!ALLOWED_STATUSES.includes(newStatus)) return;

        try {
            setSavingId(applicationId);
            setError("");
            setUpdateMessage("");

            const csrfToken = await getCsrfToken();

            const response = await api.patch(
                `/applications/recruiter/${applicationId}/status/`,
                { status: newStatus },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            const updatedApplication: Application =
                response.data.application;

            setApplications((previous) =>
                previous.map((application) =>
                    application.id === applicationId
                        ? updatedApplication
                        : application
                )
            );

            setUpdateMessage(
                `Application #${applicationId} updated to ${newStatus.replaceAll("_", " ")}.`
            );
        } catch (err: unknown) {
            const apiError = err as {
                response?: {
                    data?: {
                        detail?: string;
                        status?: string[];
                    };
                };
                message?: string;
            };

            setError(
                apiError.response?.data?.detail ||
                apiError.response?.data?.status?.[0] ||
                apiError.message ||
                "Unable to update application status."
            );
        } finally {
            setSavingId(null);
        }
    };

    const getRequiredSkills = (jobId: number): string[] => {
        const job = jobs.find((item) => item.id === jobId);

        if (!job?.required_skills) return [];

        if (Array.isArray(job.required_skills)) {
            return job.required_skills
                .map((skill) => String(skill).trim())
                .filter(Boolean);
        }

        return job.required_skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean);
    };

    const openAssessmentPanel = (application: Application) => {
        const skills = getRequiredSkills(application.job);

        setSelectedApplication(application);
        setSelectedSkill(skills[0] || "");
        setDifficulty("BEGINNER");
        setQuestionCount(5);
        setAssessmentError("");
        setAssessmentMessage("");
    };

    const assignAssessment = async () => {
        if (!selectedApplication || !selectedSkill) {
            setAssessmentError("Please select a skill.");
            return;
        }

        if (assignmentLock.current) return;

        assignmentLock.current = true;

        try {
            setAssigning(true);
            setAssessmentError("");
            setAssessmentMessage("");

            const csrfToken = await getCsrfToken();

            const response = await api.post<AssessmentResponse>(
                "/skill-assessments/create/",
                {
                    application_id: selectedApplication.id,
                    skill_name: selectedSkill,
                    difficulty,
                    question_count: questionCount,
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            const assessment = response.data;

            setAssignedAssessments((previous) => ({
                ...previous,
                [selectedApplication.id]: assessment,
            }));

            setAssessmentMessage(
                `Assessment #${assessment.id} assigned successfully.`
            );
        } catch (err: unknown) {
            const apiError = err as {
                response?: {
                    data?: {
                        detail?: string;
                        error?: string;
                    };
                };
                message?: string;
            };

            const data = apiError.response?.data;

            setAssessmentError(
                data?.error ||
                data?.detail ||
                apiError.message ||
                "Unable to assign assessment."
            );
        } finally {
            assignmentLock.current = false;
            setAssigning(false);
        }
    };

    const filteredApplications = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return applications;

        return applications.filter((application) =>
            [
                application.candidate_name,
                application.job_title,
                application.company_name,
                application.status,
                String(application.id),
            ]
                .join(" ")
                .toLowerCase()
                .includes(query)
        );
    }, [applications, search]);

    const underReviewCount = applications.filter(
        (application) => application.status === "UNDER_REVIEW"
    ).length;

    const withdrawnCount = applications.filter(
        (application) => application.status === "WITHDRAWN"
    ).length;

    const shortlistedCount = applications.filter(
        (application) =>
            application.status === "SHORTLISTED" ||
            application.status === "INTERVIEW"
    ).length;

    const formatDate = (date: string) => {
        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Date unavailable";
        }

        return parsedDate.toLocaleString();
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case "UNDER_REVIEW":
                return "bg-amber-50 text-amber-700 border-amber-200";
            case "APPLIED":
                return "bg-blue-50 text-blue-700 border-blue-200";
            case "SHORTLISTED":
                return "bg-indigo-50 text-indigo-700 border-indigo-200";
            case "INTERVIEW":
                return "bg-purple-50 text-purple-700 border-purple-200";
            case "SELECTED":
            case "ACCEPTED":
                return "bg-green-50 text-green-700 border-green-200";
            case "REJECTED":
                return "bg-red-50 text-red-700 border-red-200";
            case "WITHDRAWN":
                return "bg-gray-100 text-gray-600 border-gray-200";
            default:
                return "bg-gray-100 text-gray-700 border-gray-200";
        }
    };

    const getProficiencyStyle = (level: string) => {
        switch (level) {
            case "ADVANCED":
                return "bg-green-100 text-green-800";
            case "INTERMEDIATE":
                return "bg-blue-100 text-blue-800";
            case "BEGINNER":
                return "bg-amber-100 text-amber-800";
            default:
                return "bg-gray-100 text-gray-700";
        }
    };

    const getScoreBarStyle = (level: string) => {
        switch (level) {
            case "ADVANCED":
                return "bg-green-500";
            case "INTERMEDIATE":
                return "bg-blue-500";
            case "BEGINNER":
                return "bg-amber-500";
            default:
                return "bg-gray-500";
        }
    };

    const getSafeScore = (score: string) => {
        const parsedScore = Number(score);

        if (!Number.isFinite(parsedScore)) return 0;

        return Math.min(100, Math.max(0, parsedScore));
    };

    const getTimeLimit = () =>
        questionCount *
        (difficulty === "BEGINNER"
            ? 1
            : difficulty === "INTERMEDIATE"
                ? 2
                : 3);

    return (
        <div className={`${headingFont.variable} space-y-6 pb-10`}>
            <div className="relative overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white shadow-lg sm:p-9">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
                <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                    <div className="max-w-2xl">
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d4f56a]">
                            <Sparkles size={14} />
                            Recruiter Workspace
                        </div>

                        <h1 className="font-[var(--font-bricolage)] text-3xl font-bold tracking-tight sm:text-4xl">
                            Candidate Applications
                        </h1>

                        <p className="mt-3 text-sm leading-6 text-gray-300 sm:text-base">
                            Review candidate profiles, evaluate resumes, update
                            application progress, and assign skill assessments.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={loadApplications}
                        disabled={loading || savingId !== null}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh Applications
                    </button>
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    <p className="break-words">{error}</p>
                </div>
            )}

            {updateMessage && (
                <div className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    <CheckCircle2 size={19} className="shrink-0" />
                    {updateMessage}
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">
                                Total Applications
                            </p>
                            <p className="mt-3 text-3xl font-bold text-[#17172b]">
                                {applications.length}
                            </p>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                            <Users size={23} />
                        </div>
                    </div>
                    <p className="mt-3 text-xs text-gray-400">
                        Applications received for your jobs
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">
                                Under Review
                            </p>
                            <p className="mt-3 text-3xl font-bold text-amber-700">
                                {underReviewCount}
                            </p>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                            <Clock size={23} />
                        </div>
                    </div>
                    <p className="mt-3 text-xs text-gray-400">
                        Applications being evaluated
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">
                                Shortlisted / Interview
                            </p>
                            <p className="mt-3 text-3xl font-bold text-indigo-700">
                                {shortlistedCount}
                            </p>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                            <ClipboardCheck size={23} />
                        </div>
                    </div>
                    <p className="mt-3 text-xs text-gray-400">
                        Candidates progressing further
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">
                                Withdrawn
                            </p>
                            <p className="mt-3 text-3xl font-bold text-gray-700">
                                {withdrawnCount}
                            </p>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
                            <FileText size={23} />
                        </div>
                    </div>
                    <p className="mt-3 text-xs text-gray-400">
                        Applications withdrawn by candidates
                    </p>
                </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <label className="mb-2 block text-sm font-semibold text-[#17172b]">
                    Search Applications
                </label>

                <div className="relative">
                    <Search
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search candidate, job, company or status..."
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm text-[#17172b] outline-none transition focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-100"
                    />
                </div>

                <p className="mt-2 text-xs text-gray-400">
                    Search by candidate name, job title, company, status, or application ID.
                </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="font-[var(--font-bricolage)] text-xl font-bold text-[#17172b]">
                        Applications Received
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Review and manage candidate applications.
                    </p>
                </div>

                {!loading && (
                    <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                        {filteredApplications.length} shown
                    </span>
                )}
            </div>

            {loading ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                    <Loader2 size={30} className="mx-auto animate-spin text-violet-600" />
                    <p className="mt-4 text-sm font-semibold text-[#17172b]">
                        Loading applications...
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                        Retrieving candidate and assessment information.
                    </p>
                </div>
            ) : filteredApplications.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm sm:p-14">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                        <BriefcaseBusiness size={30} />
                    </div>

                    <h2 className="mt-5 font-[var(--font-bricolage)] text-xl font-bold text-[#17172b]">
                        No applications found
                    </h2>

                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                        {search
                            ? "No applications match your search. Try another candidate name, job title, or status."
                            : "Applications submitted by candidates for your published jobs will appear here."}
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
            ) : (
                <div className="space-y-5">
                    {filteredApplications.map((application) => {
                        const assignedAssessment =
                            assignedAssessments[application.id];

                        const results =
                            completedAssessments[application.id] || [];

                        return (
                            <article
                                key={application.id}
                                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
                            >
                                <div className="border-b border-gray-100 p-5 sm:p-6">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                                                <UserRound size={23} />
                                            </div>

                                            <div className="min-w-0">
                                                <h3 className="break-words font-[var(--font-bricolage)] text-xl font-bold text-[#17172b]">
                                                    {application.candidate_name}
                                                </h3>

                                                <p className="mt-1 text-sm text-gray-500">
                                                    {application.job_title}
                                                </p>

                                                <p className="mt-2 text-xs text-gray-400">
                                                    Application #{application.id}
                                                    {" · "}
                                                    Candidate ID: {application.candidate}
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`inline-flex w-fit shrink-0 items-center rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusStyle(application.status)}`}
                                        >
                                            {application.status.replaceAll("_", " ")}
                                        </span>
                                    </div>

                                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                                        <div className="flex items-center gap-2 rounded-xl bg-gray-50 p-3 text-sm text-gray-600">
                                            <BriefcaseBusiness size={16} className="shrink-0 text-gray-400" />
                                            <span className="truncate">
                                                {application.company_name}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-2 rounded-xl bg-gray-50 p-3 text-sm text-gray-600">
                                            <CalendarDays size={16} className="shrink-0 text-gray-400" />
                                            <span>
                                                Applied: {formatDate(application.applied_at)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6 p-5 sm:p-6">
                                    <div>
                                        <div className="mb-3 flex items-center gap-2">
                                            <FileText size={17} className="text-violet-600" />
                                            <h4 className="text-sm font-bold text-[#17172b]">
                                                Cover Letter
                                            </h4>
                                        </div>

                                        <div className="rounded-xl bg-gray-50 p-4">
                                            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">
                                                {application.cover_letter ||
                                                    "No cover letter provided."}
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-3 flex items-center gap-2">
                                            <FileText size={17} className="text-violet-600" />
                                            <h4 className="text-sm font-bold text-[#17172b]">
                                                Candidate Resume
                                            </h4>
                                        </div>

                                        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                                                    <FileText size={20} />
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-gray-800">
                                                        {application.resume_filename ||
                                                            "No resume attached"}
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-400">
                                                        {application.resume
                                                            ? `Resume ID: ${application.resume}`
                                                            : "Resume not provided"}
                                                    </p>
                                                </div>
                                            </div>

                                            {application.resume ? (
                                                <button
                                                    type="button"
                                                    onClick={() => downloadResume(application)}
                                                    disabled={downloadingResumeId !== null}
                                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {downloadingResumeId === application.resume ? (
                                                        <>
                                                            <Loader2 size={15} className="animate-spin" />
                                                            Downloading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <FileText size={15} />
                                                            Download Resume
                                                        </>
                                                    )}
                                                </button>
                                            ) : (
                                                <span className="text-xs text-gray-400">
                                                    No resume attached
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-gray-200 p-4">
                                        <div className="mb-3 flex items-center gap-2">
                                            <ClipboardCheck size={18} className="text-violet-600" />
                                            <h4 className="text-sm font-bold text-[#17172b]">
                                                Update Application Status
                                            </h4>
                                        </div>

                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                            <div className="relative w-full sm:max-w-xs">
                                                <select
                                                    value={
                                                        ALLOWED_STATUSES.includes(application.status)
                                                            ? application.status
                                                            : ""
                                                    }
                                                    disabled={savingId !== null}
                                                    onChange={(event) =>
                                                        updateApplicationStatus(
                                                            application.id,
                                                            event.target.value
                                                        )
                                                    }
                                                    className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 pr-10 text-sm font-medium text-[#17172b] outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:opacity-50"
                                                >
                                                    {!ALLOWED_STATUSES.includes(application.status) && (
                                                        <option value="" disabled>
                                                            Current: {application.status.replaceAll("_", " ")}
                                                        </option>
                                                    )}

                                                    {ALLOWED_STATUSES.map((status) => (
                                                        <option key={status} value={status}>
                                                            {status.replaceAll("_", " ")}
                                                        </option>
                                                    ))}
                                                </select>

                                                <ChevronDown
                                                    size={16}
                                                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                                />
                                            </div>

                                            {savingId === application.id && (
                                                <span className="inline-flex items-center gap-2 text-xs font-medium text-violet-700">
                                                    <Loader2 size={15} className="animate-spin" />
                                                    Saving status...
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-4 flex items-center gap-2">
                                            <Award size={19} className="text-violet-600" />
                                            <h4 className="text-sm font-bold text-[#17172b]">
                                                Completed Skill Assessments
                                            </h4>
                                            <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                                                {results.length}
                                            </span>
                                        </div>

                                        {results.length === 0 ? (
                                            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-5 text-center">
                                                <Award
                                                    size={25}
                                                    className="mx-auto text-gray-400"
                                                />
                                                <p className="mt-2 text-sm font-medium text-gray-600">
                                                    No completed assessments yet
                                                </p>
                                                <p className="mt-1 text-xs text-gray-400">
                                                    Completed candidate assessments will appear here.
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="grid gap-4 xl:grid-cols-2">
                                                {results.map((result) => {
                                                    const score = getSafeScore(result.score);

                                                    return (
                                                        <div
                                                            key={result.id}
                                                            className="rounded-2xl border border-gray-200 p-4"
                                                        >
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <h5 className="font-bold text-[#17172b]">
                                                                    {result.skill_name}
                                                                </h5>

                                                                <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                                                                    Completed
                                                                </span>
                                                            </div>

                                                            <div className="mt-5">
                                                                <div className="flex items-end justify-between gap-2">
                                                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                                        Assessment Score
                                                                    </p>

                                                                    <p className="text-2xl font-bold text-violet-700">
                                                                        {score.toFixed(2)}%
                                                                    </p>
                                                                </div>

                                                                <div
                                                                    className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-gray-100"
                                                                    role="progressbar"
                                                                    aria-label={`${result.skill_name} assessment score`}
                                                                    aria-valuenow={score}
                                                                    aria-valuemin={0}
                                                                    aria-valuemax={100}
                                                                >
                                                                    <div
                                                                        className={`h-full rounded-full transition-all duration-500 ${getScoreBarStyle(result.proficiency_level)}`}
                                                                        style={{
                                                                            width: `${score}%`,
                                                                        }}
                                                                    />
                                                                </div>
                                                            </div>

                                                            <div className="mt-4 grid grid-cols-2 gap-3">
                                                                <div className="rounded-xl bg-gray-50 p-3">
                                                                    <p className="text-xs text-gray-400">
                                                                        Correct Answers
                                                                    </p>
                                                                    <p className="mt-1 text-lg font-bold text-[#17172b]">
                                                                        {result.correct_answers}/{result.total_questions}
                                                                    </p>
                                                                </div>

                                                                <div className="rounded-xl bg-gray-50 p-3">
                                                                    <p className="text-xs text-gray-400">
                                                                        Proficiency
                                                                    </p>
                                                                    <span
                                                                        className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${getProficiencyStyle(result.proficiency_level)}`}
                                                                    >
                                                                        {result.proficiency_level}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div className="mt-4 space-y-1 border-t border-gray-100 pt-3 text-xs text-gray-400">
                                                                <p>Assessment ID: #{result.id}</p>
                                                                <p>Duration: {result.duration_minutes} minutes</p>
                                                                <p>Completed: {formatDate(result.completed_at)}</p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4 sm:p-5">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="flex items-start gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700">
                                                    <ClipboardCheck size={20} />
                                                </div>

                                                <div>
                                                    <h4 className="text-sm font-bold text-[#17172b]">
                                                        Assign Skill Assessment
                                                    </h4>
                                                    <p className="mt-1 text-xs leading-5 text-gray-500">
                                                        Create an AI-generated skill test based on this job&apos;s requirements.
                                                    </p>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => openAssessmentPanel(application)}
                                                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                                            >
                                                <Sparkles size={16} />
                                                Assign Assessment
                                            </button>
                                        </div>

                                        {assignedAssessment && (
                                            <div className="mt-4 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                                                <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                                                <p>
                                                    Assessment #{assignedAssessment.id} assigned for{" "}
                                                    <strong>{assignedAssessment.skill_name}</strong>.
                                                    {" "}
                                                    {assignedAssessment.total_questions} questions,
                                                    {" "}
                                                    {assignedAssessment.duration_minutes} minutes.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {!loading && filteredApplications.length > 0 && (
                <p className="text-center text-xs text-gray-400">
                    Showing {filteredApplications.length} of {applications.length} applications.
                </p>
            )}

            {selectedApplication && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#17172b]/60 p-3 backdrop-blur-sm sm:p-5"
                    onClick={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !assigning
                        ) {
                            setSelectedApplication(null);
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="assessment-dialog-title"
                        className="my-auto w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
                    >
                        <div className="relative overflow-hidden bg-[#17172b] p-5 text-white sm:p-7">
                            <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-violet-600/30 blur-2xl" />

                            <div className="relative flex items-start justify-between gap-3">
                                <div>
                                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#d4f56a]">
                                        <ClipboardCheck size={21} />
                                    </div>

                                    <h2
                                        id="assessment-dialog-title"
                                        className="font-[var(--font-bricolage)] text-xl font-bold sm:text-2xl"
                                    >
                                        Assign Skill Assessment
                                    </h2>

                                    <p className="mt-2 text-sm text-gray-300">
                                        Candidate: {selectedApplication.candidate_name}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setSelectedApplication(null)}
                                    disabled={assigning}
                                    className="rounded-lg p-2 text-gray-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                                    aria-label="Close assessment panel"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        <div className="space-y-5 p-5 sm:p-7">
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-[#292941]">
                                    Job Skill
                                </label>

                                {getRequiredSkills(selectedApplication.job).length > 0 ? (
                                    <select
                                        value={selectedSkill}
                                        onChange={(event) =>
                                            setSelectedSkill(event.target.value)
                                        }
                                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#17172b] outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                    >
                                        {getRequiredSkills(selectedApplication.job).map((skill) => (
                                            <option key={skill} value={skill}>
                                                {skill}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                        <AlertCircle size={17} className="mt-0.5 shrink-0" />
                                        <p>
                                            No required skills were found for this job.
                                            Add required skills to the job before assigning an assessment.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-[#292941]">
                                    Difficulty Level
                                </label>

                                <select
                                    value={difficulty}
                                    onChange={(event) =>
                                        setDifficulty(event.target.value)
                                    }
                                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#17172b] outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                >
                                    <option value="BEGINNER">Beginner</option>
                                    <option value="INTERMEDIATE">Intermediate</option>
                                    <option value="ADVANCED">Advanced</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-[#292941]">
                                    Number of Questions
                                </label>

                                <select
                                    value={questionCount}
                                    onChange={(event) =>
                                        setQuestionCount(Number(event.target.value))
                                    }
                                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#17172b] outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                >
                                    {[5, 10, 15, 20].map((count) => (
                                        <option key={count} value={count}>
                                            {count} questions
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="rounded-xl border border-violet-100 bg-violet-50 p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">
                                    Estimated Time Limit
                                </p>
                                <p className="mt-1 text-2xl font-bold text-[#17172b]">
                                    {getTimeLimit()} minutes
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                    Based on the selected difficulty and question count.
                                </p>
                            </div>

                            {assessmentError && (
                                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                                    <p>{assessmentError}</p>
                                </div>
                            )}

                            {assessmentMessage && (
                                <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                                    <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                                    <p>{assessmentMessage}</p>
                                </div>
                            )}

                            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setSelectedApplication(null)}
                                    disabled={assigning}
                                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Close
                                </button>

                                <button
                                    type="button"
                                    onClick={assignAssessment}
                                    disabled={
                                        assigning ||
                                        !selectedSkill ||
                                        getRequiredSkills(selectedApplication.job).length === 0
                                    }
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {assigning ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles size={16} />
                                            Generate & Assign
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
