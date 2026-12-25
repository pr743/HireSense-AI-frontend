/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/app/lib/api";
import {
    ArrowLeft,
    BriefcaseBusiness,
    Building2,
    MapPin,
    FileText,
    Code2,
    Wallet,
    CalendarDays,
    Sparkles,
    Loader2,
    AlertCircle,
    Save,
    CheckCircle2,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";

const headingFont = Bricolage_Grotesque({
    subsets: ["latin"],
    variable: "--font-bricolage",
});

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
    salary_min: string | number | null;
    salary_max: string | number | null;
    application_deadline: string;
    status: string;
}

interface JobForm {
    title: string;
    company_name: string;
    location: string;
    description: string;
    responsibilities: string;
    requirements: string;
    qualifications: string;
    job_type: string;
    experience_level: string;
    required_skills: string;
    optional_skills: string;
    salary_min: string;
    salary_max: string;
    application_deadline: string;
    status: string;
}

const emptyForm: JobForm = {
    title: "",
    company_name: "",
    location: "",
    description: "",
    responsibilities: "",
    requirements: "",
    qualifications: "",
    job_type: "INTERNSHIP",
    experience_level: "ENTRY",
    required_skills: "",
    optional_skills: "",
    salary_min: "",
    salary_max: "",
    application_deadline: "",
    status: "DRAFT",
};

function getTodayLocalDate(): string {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getApiErrorMessage(error: unknown): string {
    const apiError = error as {
        response?: {
            data?: unknown;
        };
        message?: string;
    };

    const data = apiError.response?.data;

    if (typeof data === "string") {
        return data;
    }

    if (data && typeof data === "object") {
        const details = data as Record<string, unknown>;

        if (typeof details.detail === "string") {
            return details.detail;
        }

        if (typeof details.message === "string") {
            return details.message;
        }

        const messages = Object.entries(details)
            .map(([field, value]) => {
                if (typeof value === "string") {
                    return `${field}: ${value}`;
                }

                if (Array.isArray(value)) {
                    return `${field}: ${value
                        .map((item) =>
                            typeof item === "string"
                                ? item
                                : JSON.stringify(item)
                        )
                        .join(", ")}`;
                }

                if (value && typeof value === "object") {
                    return `${field}: ${JSON.stringify(value)}`;
                }

                return `${field}: ${String(value)}`;
            })
            .join(" | ");

        if (messages) {
            return messages;
        }
    }

    return apiError.message || "Something went wrong. Please try again.";
}

function formatDateForInput(date: string): string {
    if (!date) return "";


    return date.slice(0, 10);
}

export default function EditJobPage() {
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const jobId = String(params.id);

    const [form, setForm] = useState<JobForm>(emptyForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const updateField = (field: keyof JobForm, value: string) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const loadJob = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get<Job>(`/jobs/${jobId}/`);
            const job = response.data;

            setForm({
                title: job.title ?? "",
                company_name: job.company_name ?? "",
                location: job.location ?? "",
                description: job.description ?? "",
                responsibilities: job.responsibilities ?? "",
                requirements: job.requirements ?? "",
                qualifications: job.qualifications ?? "",
                job_type: job.job_type ?? "INTERNSHIP",
                experience_level: job.experience_level ?? "ENTRY",
                required_skills: Array.isArray(job.required_skills)
                    ? job.required_skills.join(", ")
                    : "",
                optional_skills: Array.isArray(job.optional_skills)
                    ? job.optional_skills.join(", ")
                    : "",
                salary_min:
                    job.salary_min !== null && job.salary_min !== undefined
                        ? String(job.salary_min)
                        : "",
                salary_max:
                    job.salary_max !== null && job.salary_max !== undefined
                        ? String(job.salary_max)
                        : "",
                application_deadline: formatDateForInput(
                    job.application_deadline ?? ""
                ),
                status: job.status ?? "DRAFT",
            });
        } catch (err: unknown) {
            setError(getApiErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [jobId]);

    useEffect(() => {
        let cancelled = false;

        const fetchJob = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get<Job>(`/jobs/${jobId}/`);

                if (cancelled) return;

                const job = response.data;

                setForm({
                    title: job.title ?? "",
                    company_name: job.company_name ?? "",
                    location: job.location ?? "",
                    description: job.description ?? "",
                    responsibilities: job.responsibilities ?? "",
                    requirements: job.requirements ?? "",
                    qualifications: job.qualifications ?? "",
                    job_type: job.job_type ?? "INTERNSHIP",
                    experience_level: job.experience_level ?? "ENTRY",
                    required_skills: Array.isArray(job.required_skills)
                        ? job.required_skills.join(", ")
                        : "",
                    optional_skills: Array.isArray(job.optional_skills)
                        ? job.optional_skills.join(", ")
                        : "",
                    salary_min:
                        job.salary_min !== null &&
                            job.salary_min !== undefined
                            ? String(job.salary_min)
                            : "",
                    salary_max:
                        job.salary_max !== null &&
                            job.salary_max !== undefined
                            ? String(job.salary_max)
                            : "",
                    application_deadline: formatDateForInput(
                        job.application_deadline ?? ""
                    ),
                    status: job.status ?? "DRAFT",
                });
            } catch (err: unknown) {
                if (!cancelled) {
                    setError(getApiErrorMessage(err));
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchJob();

        return () => {
            cancelled = true;
        };
    }, [jobId]);

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (saving) return;

        setError("");
        setSuccess("");

        const minimumSalary = form.salary_min.trim();
        const maximumSalary = form.salary_max.trim();

        if (!minimumSalary || !maximumSalary) {
            setError("Both minimum and maximum salary are required.");
            return;
        }

        const minSalaryNumber = Number(minimumSalary);
        const maxSalaryNumber = Number(maximumSalary);

        if (
            !Number.isFinite(minSalaryNumber) ||
            !Number.isFinite(maxSalaryNumber)
        ) {
            setError("Enter valid numeric salary values.");
            return;
        }

        if (minSalaryNumber < 0 || maxSalaryNumber < 0) {
            setError("Salary cannot be negative.");
            return;
        }

        if (maxSalaryNumber < minSalaryNumber) {
            setError(
                "Maximum salary must be greater than or equal to minimum salary."
            );
            return;
        }

        if (!form.application_deadline) {
            setError("Please select an application deadline.");
            return;
        }


        const originalDeadline = await api
            .get<Job>(`/jobs/${jobId}/`)
            .then((response) =>
                formatDateForInput(response.data.application_deadline ?? "")
            )
            .catch(() => "");

        if (
            form.application_deadline < getTodayLocalDate() &&
            form.application_deadline !== originalDeadline
        ) {
            setError("A new application deadline cannot be in the past.");
            return;
        }

        const requiredSkills = form.required_skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean);

        const optionalSkills = form.optional_skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean);

        if (requiredSkills.length === 0) {
            setError("Please provide at least one required skill.");
            return;
        }

        try {
            setSaving(true);

            const payload = {
                ...form,
                salary_min: minimumSalary,
                salary_max: maximumSalary,
                required_skills: requiredSkills,
                optional_skills: optionalSkills,
            };

            await api.patch(`/jobs/${jobId}/`, payload);

            setSuccess("Job updated successfully.");

            router.push("/dashboard/recruiter/jobs");
            router.refresh();
        } catch (err: unknown) {
            setError(getApiErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#17172b] outline-none transition placeholder:text-gray-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100";

    const labelClass =
        "mb-2 block text-sm font-semibold text-[#292941]";

    const sectionClass =
        "rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7";

    const iconBoxClass =
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700";

    if (loading) {
        return (
            <div
                className={`${headingFont.variable} flex min-h-[400px] items-center justify-center`}
            >
                <div className="rounded-2xl border border-gray-200 bg-white px-8 py-10 text-center shadow-sm">
                    <Loader2
                        size={30}
                        className="mx-auto animate-spin text-violet-600"
                    />
                    <p className="mt-4 text-sm font-semibold text-[#17172b]">
                        Loading job details...
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                        Please wait while we retrieve the job information.
                    </p>
                </div>
            </div>
        );
    }

    if (error && !form.title) {
        return (
            <div
                className={`${headingFont.variable} mx-auto max-w-3xl space-y-5`}
            >
                <div className="rounded-3xl bg-[#17172b] p-7 text-white">
                    <h1 className="font-[var(--font-bricolage)] text-2xl font-bold">
                        Unable to open job
                    </h1>
                    <p className="mt-2 text-sm text-gray-300">
                        We could not retrieve the job details.
                    </p>
                </div>

                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    <p className="break-words">{error}</p>
                </div>

                <button
                    type="button"
                    onClick={() => router.push("/dashboard/recruiter/jobs")}
                    className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                >
                    <ArrowLeft size={16} />
                    Back to Manage Jobs
                </button>
            </div>
        );
    }

    return (
        <div
            className={`${headingFont.variable} mx-auto max-w-5xl space-y-6 pb-10`}
        >
            <div className="space-y-5">
                <button
                    type="button"
                    onClick={() => router.push("/dashboard/recruiter/jobs")}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-violet-700"
                >
                    <ArrowLeft size={17} />
                    Back to Manage Jobs
                </button>

                <div className="relative overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white shadow-lg sm:p-9">
                    <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
                    <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                    <div className="relative z-10 max-w-2xl">
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d4f56a]">
                            <Sparkles size={14} />
                            Recruiter Workspace
                        </div>

                        <h1 className="font-[var(--font-bricolage)] text-3xl font-bold tracking-tight sm:text-4xl">
                            Edit job posting
                        </h1>

                        <p className="mt-3 max-w-xl text-sm leading-6 text-gray-300 sm:text-base">
                            Update your opportunity details, requirements, and
                            publication status.
                        </p>

                        <div className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-gray-200">
                            <BriefcaseBusiness size={15} />
                            Job ID: {jobId}
                        </div>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                <section className={sectionClass}>
                    <div className="mb-6 flex items-center gap-3">
                        <div className={iconBoxClass}>
                            <BriefcaseBusiness size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#17172b]">
                                Basic Information
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Update the position and company information.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <label className={labelClass}>Job Title *</label>
                            <input
                                required
                                className={inputClass}
                                value={form.title}
                                onChange={(e) =>
                                    updateField("title", e.target.value)
                                }
                                placeholder="Job title"
                            />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className={labelClass}>
                                    <span className="inline-flex items-center gap-2">
                                        <Building2 size={15} />
                                        Company Name *
                                    </span>
                                </label>
                                <input
                                    required
                                    className={inputClass}
                                    value={form.company_name}
                                    onChange={(e) =>
                                        updateField("company_name", e.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    <span className="inline-flex items-center gap-2">
                                        <MapPin size={15} />
                                        Location *
                                    </span>
                                </label>
                                <input
                                    required
                                    className={inputClass}
                                    value={form.location}
                                    onChange={(e) =>
                                        updateField("location", e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className={labelClass}>Job Type *</label>
                                <select
                                    required
                                    className={inputClass}
                                    value={form.job_type}
                                    onChange={(e) =>
                                        updateField("job_type", e.target.value)
                                    }
                                >
                                    <option value="INTERNSHIP">Internship</option>
                                    <option value="FULL_TIME">Full Time</option>
                                    <option value="PART_TIME">Part Time</option>
                                    <option value="CONTRACT">Contract</option>
                                </select>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Experience Level *
                                </label>
                                <select
                                    required
                                    className={inputClass}
                                    value={form.experience_level}
                                    onChange={(e) =>
                                        updateField(
                                            "experience_level",
                                            e.target.value
                                        )
                                    }
                                >
                                    <option value="ENTRY">Entry Level</option>
                                    <option value="JUNIOR">Junior Level</option>
                                    <option value="MID">Mid Level</option>
                                    <option value="SENIOR">Senior Level</option>
                                    <option value="LEAD">Lead Level</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className={labelClass}>
                                Job Description *
                            </label>
                            <textarea
                                required
                                rows={5}
                                className={inputClass}
                                value={form.description}
                                onChange={(e) =>
                                    updateField("description", e.target.value)
                                }
                                placeholder="Describe the job opportunity..."
                            />
                        </div>
                    </div>
                </section>

                <section className={sectionClass}>
                    <div className="mb-6 flex items-center gap-3">
                        <div className={iconBoxClass}>
                            <FileText size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#17172b]">
                                Job Details
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Update responsibilities and qualifications.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <label className={labelClass}>
                                Responsibilities *
                            </label>
                            <textarea
                                required
                                rows={4}
                                className={inputClass}
                                value={form.responsibilities}
                                onChange={(e) =>
                                    updateField("responsibilities", e.target.value)
                                }
                                placeholder="Describe the responsibilities..."
                            />
                        </div>

                        <div>
                            <label className={labelClass}>Requirements *</label>
                            <textarea
                                required
                                rows={4}
                                className={inputClass}
                                value={form.requirements}
                                onChange={(e) =>
                                    updateField("requirements", e.target.value)
                                }
                                placeholder="Describe the required knowledge and skills..."
                            />
                        </div>

                        <div>
                            <label className={labelClass}>Qualifications *</label>
                            <textarea
                                required
                                rows={3}
                                className={inputClass}
                                value={form.qualifications}
                                onChange={(e) =>
                                    updateField("qualifications", e.target.value)
                                }
                                placeholder="Educational qualifications..."
                            />
                        </div>
                    </div>
                </section>

                <section className={sectionClass}>
                    <div className="mb-6 flex items-center gap-3">
                        <div className={iconBoxClass}>
                            <Code2 size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#17172b]">
                                Skills
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Update the skills expected from candidates.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <label className={labelClass}>
                                Required Skills *
                            </label>
                            <input
                                required
                                className={inputClass}
                                value={form.required_skills}
                                onChange={(e) =>
                                    updateField("required_skills", e.target.value)
                                }
                                placeholder="Python, Django, SQL"
                            />
                            <p className="mt-2 text-xs text-gray-400">
                                Separate each skill with a comma.
                            </p>
                        </div>

                        <div>
                            <label className={labelClass}>
                                Optional Skills
                            </label>
                            <input
                                className={inputClass}
                                value={form.optional_skills}
                                onChange={(e) =>
                                    updateField("optional_skills", e.target.value)
                                }
                                placeholder="Git, REST API, PostgreSQL"
                            />
                            <p className="mt-2 text-xs text-gray-400">
                                These skills are beneficial but not mandatory.
                            </p>
                        </div>
                    </div>
                </section>

                <section className={sectionClass}>
                    <div className="mb-6 flex items-center gap-3">
                        <div className={iconBoxClass}>
                            <Wallet size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#17172b]">
                                Salary and Deadline
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Update compensation and application dates.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className={labelClass}>
                                    Minimum Salary *
                                </label>
                                <input
                                    required
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className={inputClass}
                                    value={form.salary_min}
                                    onChange={(e) =>
                                        updateField("salary_min", e.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Maximum Salary *
                                </label>
                                <input
                                    required
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className={inputClass}
                                    value={form.salary_max}
                                    onChange={(e) =>
                                        updateField("salary_max", e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div>
                            <label className={labelClass}>
                                <span className="inline-flex items-center gap-2">
                                    <CalendarDays size={15} />
                                    Application Deadline *
                                </span>
                            </label>
                            <input
                                required
                                type="date"
                                className={inputClass}
                                value={form.application_deadline}
                                onChange={(e) =>
                                    updateField(
                                        "application_deadline",
                                        e.target.value
                                    )
                                }
                            />
                            <p className="mt-2 text-xs text-gray-400">
                                Existing deadlines can be retained. New deadlines
                                cannot be set in the past.
                            </p>
                        </div>

                        <div>
                            <label className={labelClass}>
                                Publication Status *
                            </label>
                            <select
                                required
                                className={inputClass}
                                value={form.status}
                                onChange={(e) =>
                                    updateField("status", e.target.value)
                                }
                            >
                                <option value="DRAFT">Draft</option>
                                <option value="PUBLISHED">Published</option>
                                <option value="CLOSED">Closed</option>
                            </select>
                            <p className="mt-2 text-xs text-gray-400">
                                Draft jobs are not published to candidates.
                                Closed jobs no longer accept applications.
                            </p>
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
                        className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700"
                    >
                        <CheckCircle2 size={19} />
                        {success}
                    </div>
                )}

                <div className="flex flex-col-reverse gap-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-7">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                            router.push("/dashboard/recruiter/jobs")
                        }
                        className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving ? (
                            <>
                                <Loader2 size={17} className="animate-spin" />
                                Saving Changes...
                            </>
                        ) : (
                            <>
                                <Save size={17} />
                                Save Changes
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}
