"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
    Search,
    Users,
    UserPlus,
    RefreshCw,
    ShieldCheck,
    BriefcaseBusiness,
    Power,
    X,
    Loader2,
    AlertCircle,
    CheckCircle2,
    UserRound,
    GraduationCap,
} from "lucide-react";
import api from "@/app/lib/api";

type UserRole = "ADMIN" | "RECRUITER" | "CANDIDATE";

type User = {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    role: UserRole;
    is_active: boolean;
    date_joined: string;
};

type UserForm = {
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    role: "ADMIN" | "RECRUITER";
    password: string;
    password_confirm: string;
};

type ApiErrorData = {
    detail?: string;
    error?: string;
    [key: string]: unknown;
};

const initialForm: UserForm = {
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    role: "RECRUITER",
    password: "",
    password_confirm: "",
};

const getRoleStyle = (role: UserRole) => {
    switch (role) {
        case "ADMIN":
            return "bg-violet-100 text-violet-700";
        case "RECRUITER":
            return "bg-blue-100 text-blue-700";
        default:
            return "bg-lime-100 text-lime-800";
    }
};

const getApiError = (
    error: unknown,
    fallback: string
): string => {
    const data = (
        error as {
            response?: {
                data?: ApiErrorData;
            };
        }
    )?.response?.data;

    if (!data || typeof data !== "object") {
        return fallback;
    }

    if (typeof data.detail === "string") {
        return data.detail;
    }

    if (typeof data.error === "string") {
        return data.error;
    }

    const messages = Object.entries(data)
        .map(([key, value]) => {
            if (key === "detail" || key === "error") {
                return "";
            }

            const message = Array.isArray(value)
                ? value.map(String).join(", ")
                : typeof value === "string"
                    ? value
                    : "";

            return message ? `${key}: ${message}` : "";
        })
        .filter(Boolean);

    return messages.length > 0
        ? messages.join(" | ")
        : fallback;
};

export default function AdminUsersPage() {
    const [users, setUsers] = useState<User[]>([]);
    const [currentUserId, setCurrentUserId] = useState<number | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [role, setRole] = useState("");
    const [activeFilter, setActiveFilter] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [creating, setCreating] = useState(false);
    const [updatingId, setUpdatingId] = useState<number | null>(null);

    const [form, setForm] = useState<UserForm>(initialForm);

    const requestSequence = useRef(0);

    const loadUsers = useCallback(async () => {
        const requestId = ++requestSequence.current;

        try {
            setLoading(true);
            setError("");

            const params: Record<string, string> = {};

            if (search.trim()) {
                params.search = search.trim();
            }

            if (role) {
                params.role = role;
            }

            if (activeFilter) {
                params.is_active = activeFilter;
            }

            const response = await api.get("/accounts/admin/users/", {
                params,
            });

            if (requestId !== requestSequence.current) {
                return;
            }

            const responseData = response.data;

            const results = Array.isArray(responseData)
                ? responseData
                : Array.isArray(responseData?.results)
                    ? responseData.results
                    : null;

            if (!results) {
                throw new Error("Invalid user list response.");
            }

            setUsers(results);
        } catch (err: unknown) {
            if (requestId !== requestSequence.current) {
                return;
            }

            setError(
                err instanceof Error && err.message === "Invalid user list response."
                    ? err.message
                    : getApiError(
                        err,
                        "Unable to load users. Please check your Admin access."
                    )
            );
        } finally {
            if (requestId === requestSequence.current) {
                setLoading(false);
            }
        }
    }, [search, role, activeFilter]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            loadUsers();
        }, 400);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [loadUsers]);

    useEffect(() => {
        let cancelled = false;

        const loadCurrentUser = async () => {
            try {
                const response = await api.get("/accounts/profile/");

                if (!cancelled && response.data?.id) {
                    setCurrentUserId(Number(response.data.id));
                }
            } catch {
                // The protected dashboard layout handles authentication.
            }
        };

        loadCurrentUser();

        return () => {
            cancelled = true;
        };
    }, []);


    const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (creating) {
            return;
        }

        if (form.password !== form.password_confirm) {
            setError("Password and confirm password do not match.");
            return;
        }

        try {
            setCreating(true);
            setError("");
            setSuccess("");


            const csrfResponse = await api.get<{ csrfToken: string }>(
                "/accounts/login/"
            );

            const csrfToken = csrfResponse.data?.csrfToken;

            if (!csrfToken) {
                throw new Error("Unable to obtain CSRF token.");
            }


            await api.post(
                "/accounts/admin/users/",
                form,
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            setSuccess("User created successfully.");
            setForm(initialForm);
            setShowForm(false);

            await loadUsers();
        } catch (err: unknown) {
            setError(getApiError(err, "Unable to create user."));
        } finally {
            setCreating(false);
        }
    };


    const handleStatusChange = async (user: User) => {
        if (updatingId !== null) {
            return;
        }

        if (currentUserId !== null && user.id === currentUserId && user.is_active) {
            setError("You cannot deactivate your own administrator account.");
            return;
        }

        const action = user.is_active ? "deactivate" : "activate";

        if (
            !window.confirm(
                `Are you sure you want to ${action} ${user.username}?`
            )
        ) {
            return;
        }

        try {
            setUpdatingId(user.id);
            setError("");
            setSuccess("");

            await api.patch(
                `/accounts/admin/users/${user.id}/status/`,
                {
                    is_active: !user.is_active,
                }
            );

            setSuccess(`User ${action}d successfully.`);
            await loadUsers();
        } catch (err: unknown) {
            setError(getApiError(err, "Unable to update user status."));
        } finally {
            setUpdatingId(null);
        }
    };

    const adminCount = users.filter(
        (user) => user.role === "ADMIN"
    ).length;

    const recruiterCount = users.filter(
        (user) => user.role === "RECRUITER"
    ).length;

    const candidateCount = users.filter(
        (user) => user.role === "CANDIDATE"
    ).length;

    const activeCount = users.filter(
        (user) => user.is_active
    ).length;

    const stats = [
        {
            label: "Total Users",
            value: users.length,
            icon: Users,
            description: "Accounts in current results",
            style: "bg-violet-50 text-violet-700",
        },
        {
            label: "Administrators",
            value: adminCount,
            icon: ShieldCheck,
            description: "Admin accounts",
            style: "bg-violet-100 text-violet-800",
        },
        {
            label: "Recruiters",
            value: recruiterCount,
            icon: BriefcaseBusiness,
            description: "Recruiter accounts",
            style: "bg-blue-50 text-blue-700",
        },
        {
            label: "Candidates",
            value: candidateCount,
            icon: GraduationCap,
            description: "Candidate accounts",
            style: "bg-lime-100 text-lime-800",
        },
    ];

    const renderStatusButton = (user: User) => {
        const isCurrentUser =
            currentUserId !== null && user.id === currentUserId;

        const isUpdating = updatingId === user.id;
        const cannotDeactivateSelf = isCurrentUser && user.is_active;

        return (
            <button
                type="button"
                onClick={() => handleStatusChange(user)}
                disabled={
                    updatingId !== null ||
                    cannotDeactivateSelf
                }
                title={
                    cannotDeactivateSelf
                        ? "You cannot deactivate your own account."
                        : undefined
                }
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${user.is_active
                    ? "bg-red-50 text-red-700 hover:bg-red-100"
                    : "bg-lime-100 text-lime-800 hover:bg-lime-200"
                    }`}
            >
                {isUpdating ? (
                    <Loader2 size={14} className="animate-spin" />
                ) : (
                    <Power size={14} />
                )}
                {user.is_active ? "Deactivate" : "Activate"}
            </button>
        );
    };

    return (
        <div className="space-y-7 pb-8">
            <section className="relative overflow-hidden rounded-[28px] bg-[#17172b] p-6 text-white sm:p-8">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
                <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#d4f56a]">
                            <Users size={25} />
                        </div>

                        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#d4f56a]">
                            Administration
                        </p>

                        <h1 className="font-[family-name:var(--font-bricolage)] text-3xl font-bold sm:text-4xl">
                            User Management
                        </h1>

                        <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                            Manage administrator, recruiter and candidate
                            accounts from one place.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setShowForm((previous) => !previous);
                            setError("");
                            setSuccess("");
                        }}
                        className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#d4f56a] px-5 py-3 text-sm font-bold text-[#17172b] transition hover:bg-[#c5e65e] sm:self-center"
                    >
                        {showForm ? <X size={18} /> : <UserPlus size={18} />}
                        {showForm ? "Close Form" : "Create User"}
                    </button>
                </div>
            </section>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4"
                >
                    <AlertCircle
                        size={19}
                        className="mt-0.5 shrink-0 text-red-600"
                    />
                    <p className="text-sm leading-6 text-red-700">
                        {error}
                    </p>
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="flex items-start gap-3 rounded-2xl border border-lime-200 bg-lime-50 p-4"
                >
                    <CheckCircle2
                        size={19}
                        className="mt-0.5 shrink-0 text-lime-700"
                    />
                    <p className="text-sm leading-6 text-lime-800">
                        {success}
                    </p>
                </div>
            )}

            {showForm && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-6">
                        <p className="text-xs font-bold uppercase tracking-wider text-violet-600">
                            New Account
                        </p>

                        <h2 className="mt-1 text-xl font-bold text-[#17172b]">
                            Create Admin or Recruiter
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Enter account details and assign an appropriate role.
                        </p>
                    </div>

                    <form onSubmit={handleCreate} className="space-y-5">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="username"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Username *
                                </label>

                                <input
                                    id="username"
                                    required
                                    maxLength={150}
                                    autoComplete="username"
                                    value={form.username}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            username: event.target.value,
                                        })
                                    }
                                    placeholder="Enter username"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Email Address *
                                </label>

                                <input
                                    id="email"
                                    required
                                    type="email"
                                    autoComplete="email"
                                    value={form.email}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            email: event.target.value,
                                        })
                                    }
                                    placeholder="Enter email address"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="first_name"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    First Name
                                </label>

                                <input
                                    id="first_name"
                                    autoComplete="given-name"
                                    value={form.first_name}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            first_name: event.target.value,
                                        })
                                    }
                                    placeholder="Enter first name"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="last_name"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Last Name
                                </label>

                                <input
                                    id="last_name"
                                    autoComplete="family-name"
                                    value={form.last_name}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            last_name: event.target.value,
                                        })
                                    }
                                    placeholder="Enter last name"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="account_role"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Account Role *
                                </label>

                                <select
                                    id="account_role"
                                    value={form.role}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            role: event.target.value as UserForm["role"],
                                        })
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                >
                                    <option value="RECRUITER">
                                        Recruiter
                                    </option>
                                    <option value="ADMIN">
                                        Admin
                                    </option>
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Password *
                                </label>

                                <input
                                    id="password"
                                    required
                                    type="password"
                                    minLength={8}
                                    autoComplete="new-password"
                                    value={form.password}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            password: event.target.value,
                                        })
                                    }
                                    placeholder="Minimum 8 characters"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label
                                    htmlFor="password_confirm"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Confirm Password *
                                </label>

                                <input
                                    id="password_confirm"
                                    required
                                    type="password"
                                    minLength={8}
                                    autoComplete="new-password"
                                    value={form.password_confirm}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            password_confirm: event.target.value,
                                        })
                                    }
                                    placeholder="Re-enter password"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100 sm:max-w-[calc(50%-0.5rem)]"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(false);
                                    setForm(initialForm);
                                }}
                                disabled={creating}
                                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={creating}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {creating && (
                                    <Loader2
                                        size={17}
                                        className="animate-spin"
                                    />
                                )}
                                {creating
                                    ? "Creating Account..."
                                    : "Create Account"}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">
                                        {stat.label}
                                    </p>

                                    <p className="mt-3 text-3xl font-bold tracking-tight text-[#17172b]">
                                        {stat.value}
                                    </p>
                                </div>

                                <div className={`rounded-xl p-3 ${stat.style}`}>
                                    <Icon size={21} />
                                </div>
                            </div>

                            <p className="mt-3 text-xs text-slate-400">
                                {stat.description}
                            </p>
                        </div>
                    );
                })}
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5 sm:p-6">
                    <div className="mb-5">
                        <h2 className="text-lg font-bold text-[#17172b]">
                            User Directory
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Search accounts and manage account access.
                        </p>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_180px_180px_auto]">
                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                type="search"
                                placeholder="Search username or email..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                            />
                        </div>

                        <select
                            aria-label="Filter by role"
                            value={role}
                            onChange={(event) => setRole(event.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                        >
                            <option value="">All Roles</option>
                            <option value="ADMIN">Admin</option>
                            <option value="RECRUITER">Recruiter</option>
                            <option value="CANDIDATE">Candidate</option>
                        </select>

                        <select
                            aria-label="Filter by account status"
                            value={activeFilter}
                            onChange={(event) =>
                                setActiveFilter(event.target.value)
                            }
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                        >
                            <option value="">All Statuses</option>
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>

                        <button
                            type="button"
                            onClick={loadUsers}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            <RefreshCw
                                size={16}
                                className={loading ? "animate-spin" : ""}
                            />
                            Refresh
                        </button>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                            {users.length} users in current results
                            {" · "}
                            {activeCount} active
                        </span>

                        {(search || role || activeFilter) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setRole("");
                                    setActiveFilter("");
                                }}
                                className="font-semibold text-violet-600 hover:text-violet-800"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center px-5 py-16">
                        <Loader2
                            size={30}
                            className="animate-spin text-violet-600"
                        />

                        <p className="mt-4 text-sm text-slate-500">
                            Loading user accounts...
                        </p>
                    </div>
                ) : users.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                            <Users size={25} />
                        </div>

                        <h3 className="mt-4 font-semibold text-[#17172b]">
                            No users found
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Try changing your filters or search term.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="hidden overflow-x-auto lg:block">
                            <table className="w-full min-w-[850px] text-left text-sm">
                                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-6 py-4">User</th>
                                        <th className="px-4 py-4">Role</th>
                                        <th className="px-4 py-4">Joined</th>
                                        <th className="px-4 py-4">Status</th>
                                        <th className="px-6 py-4 text-right">
                                            Action
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {users.map((user) => (
                                        <tr
                                            key={user.id}
                                            className="transition hover:bg-violet-50/30"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                                        <UserRound size={19} />
                                                    </div>

                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-[#17172b]">
                                                            {user.first_name || user.last_name
                                                                ? `${user.first_name} ${user.last_name}`.trim()
                                                                : user.username}
                                                        </p>

                                                        <p className="max-w-[240px] truncate text-xs text-slate-500">
                                                            {user.email}
                                                        </p>

                                                        <p className="text-[11px] text-slate-400">
                                                            @{user.username} · ID {user.id}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-4 py-4">
                                                <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${getRoleStyle(user.role)}`}>
                                                    {user.role}
                                                </span>
                                            </td>

                                            <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                                                {new Date(user.date_joined).toLocaleDateString()}
                                            </td>

                                            <td className="px-4 py-4">
                                                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${user.is_active
                                                    ? "bg-lime-100 text-lime-800"
                                                    : "bg-red-50 text-red-700"
                                                    }`}>
                                                    <span className={`h-1.5 w-1.5 rounded-full ${user.is_active
                                                        ? "bg-lime-600"
                                                        : "bg-red-500"
                                                        }`} />

                                                    {user.is_active ? "Active" : "Inactive"}
                                                </span>
                                            </td>

                                            <td className="px-6 py-4 text-right">
                                                {renderStatusButton(user)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="grid gap-3 p-4 lg:hidden">
                            {users.map((user) => (
                                <article
                                    key={user.id}
                                    className="rounded-xl border border-slate-200 p-4"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                                <UserRound size={19} />
                                            </div>

                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-[#17172b]">
                                                    {user.first_name || user.last_name
                                                        ? `${user.first_name} ${user.last_name}`.trim()
                                                        : user.username}
                                                </p>

                                                <p className="truncate text-xs text-slate-500">
                                                    {user.email}
                                                </p>

                                                <p className="text-[11px] text-slate-400">
                                                    @{user.username} · ID {user.id}
                                                </p>
                                            </div>
                                        </div>

                                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${getRoleStyle(user.role)}`}>
                                            {user.role}
                                        </span>
                                    </div>

                                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                                        <div>
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${user.is_active
                                                ? "bg-lime-100 text-lime-800"
                                                : "bg-red-50 text-red-700"
                                                }`}>
                                                <span className={`h-1.5 w-1.5 rounded-full ${user.is_active
                                                    ? "bg-lime-600"
                                                    : "bg-red-500"
                                                    }`} />

                                                {user.is_active ? "Active" : "Inactive"}
                                            </span>

                                            <p className="mt-1.5 text-xs text-slate-400">
                                                Joined {new Date(user.date_joined).toLocaleDateString()}
                                            </p>
                                        </div>

                                        {renderStatusButton(user)}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}
