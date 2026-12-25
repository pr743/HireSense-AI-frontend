"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/app/lib/api";
import {
    ArrowLeft,
    BriefcaseBusiness,
    Building2,
    MapPin,
    FileText,
    ListChecks,
    Code2,
    Wallet,
    CalendarDays,
    Sparkles,
    Loader2,
    AlertCircle,
    Save,
    Send,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";

const headingFont = Bricolage_Grotesque({
    subsets: ["latin"],
    variable: "--font-bricolage",
});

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

const initialForm: JobForm = {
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

    return apiError.message || "Unable to create job. Please try again.";
}

export default function CreateJobPage() {
    const router = useRouter();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState<JobForm>(initialForm);

    const updateField = (field: keyof JobForm, value: string) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (loading) return;

        setError("");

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

        if (form.application_deadline < getTodayLocalDate()) {
            setError("Application deadline cannot be in the past.");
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
            setLoading(true);

            // Obtain a fresh CSRF token from Django.
            const csrfResponse = await api.get<{ csrfToken: string }>(
                "/accounts/login/"
            );

            const csrfToken = csrfResponse.data?.csrfToken;

            if (!csrfToken) {
                throw new Error("Unable to obtain CSRF token. Please refresh and try again.");
            }

            const payload = {
                ...form,
                salary_min: minimumSalary,
                salary_max: maximumSalary,
                required_skills: requiredSkills,
                optional_skills: optionalSkills,
            };

            // Submit the job with the CSRF token.
            await api.post("/jobs/", payload, {
                headers: {
                    "X-CSRFToken": csrfToken,
                },
            });

            router.push("/dashboard/recruiter/jobs");
            router.refresh();
        } catch (err: unknown) {
            setError(getApiErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const inputClass =
        "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#17172b] outline-none transition placeholder:text-gray-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100";

    const labelClass =
        "mb-2 block text-sm font-semibold text-[#292941]";

    const sectionClass =
        "rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7";

    const sectionHeadingClass =
        "flex items-center gap-3 text-lg font-bold text-[#17172b]";

    const iconBoxClass =
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700";

    return (
        <div className={`${headingFont.variable} mx-auto max-w-5xl space-y-6 pb-10`}>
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
                            Create a new job
                        </h1>

                        <p className="mt-3 max-w-xl text-sm leading-6 text-gray-300 sm:text-base">
                            Publish an opportunity, define the required skills,
                            and help the right candidates discover your opening.
                        </p>

                        <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-gray-300">
                            <span className="flex items-center gap-2">
                                <BriefcaseBusiness size={15} />
                                Job details
                            </span>
                            <span className="flex items-center gap-2">
                                <Code2 size={15} />
                                Skills and requirements
                            </span>
                            <span className="flex items-center gap-2">
                                <CalendarDays size={15} />
                                Deadline and salary
                            </span>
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
                            <h2 className={sectionHeadingClass}>
                                Basic Information
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Introduce the position and company.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <label className={labelClass}>Job Title *</label>
                            <input
                                required
                                maxLength={255}
                                className={inputClass}
                                value={form.title}
                                onChange={(e) =>
                                    updateField("title", e.target.value)
                                }
                                placeholder="e.g. Python Backend Developer Intern"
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
                                    placeholder="Company name"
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
                                    placeholder="City, State, Country"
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
                                        updateField("experience_level", e.target.value)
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
                                placeholder="Describe the job opportunity, team, and role..."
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
                            <h2 className={sectionHeadingClass}>Job Details</h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Explain what the selected candidate will need to do.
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
                            <h2 className={sectionHeadingClass}>Skills</h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Add skills to help candidates understand the expectations.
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
                                placeholder="REST API, Git, PostgreSQL"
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
                            <h2 className={sectionHeadingClass}>
                                Salary and Deadline
                            </h2>
                            <p className="mt-1 text-xs text-gray-500">
                                Set the compensation range and application deadline.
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
                                    placeholder="10000"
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
                                    placeholder="15000"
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
                                min={getTodayLocalDate()}
                                className={inputClass}
                                value={form.application_deadline}
                                onChange={(e) =>
                                    updateField("application_deadline", e.target.value)
                                }
                            />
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
                                <option value="DRAFT">Save as Draft</option>
                                <option value="PUBLISHED">Publish Job</option>
                            </select>

                            <p className="mt-2 text-xs text-gray-400">
                                Draft jobs are not published to candidates.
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

                <div className="flex flex-col-reverse gap-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-7">
                    <button
                        type="button"
                        disabled={loading}
                        onClick={() => router.push("/dashboard/recruiter/jobs")}
                        className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={17} className="animate-spin" />
                                Creating Job...
                            </>
                        ) : (
                            <>
                                {form.status === "DRAFT" ? (
                                    <Save size={17} />
                                ) : (
                                    <Send size={17} />
                                )}
                                {form.status === "DRAFT"
                                    ? "Save as Draft"
                                    : "Publish Job"}
                            </>
                        )}
                    </button>
                </div>
            </form>

            <div className="flex items-start gap-3 rounded-2xl bg-[#f0f0ff] p-4">
                <ListChecks size={19} className="mt-0.5 shrink-0 text-violet-700" />
                <p className="text-xs leading-5 text-gray-600">
                    <span className="font-bold text-[#17172b]">
                        Before submitting:
                    </span>{" "}
                    Review the job description, required skills, salary range, and
                    deadline. These details help candidates decide whether to apply.
                </p>
            </div>
        </div>
    );
}
