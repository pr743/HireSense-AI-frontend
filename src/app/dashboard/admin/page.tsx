"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    History,
    ShieldCheck,
    Activity,
    Users,
    ArrowRight,
    PlusCircle,
    Pencil,
    RefreshCw,
    AlertCircle,
    CalendarDays,
    Database,
    Sparkles,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import api from "@/app/lib/api";
import { useRouter } from "next/navigation";

const headingFont = Bricolage_Grotesque({
    subsets: ["latin"],
    variable: "--font-bricolage",
});

interface AuditLog {
    id: number;
    username: string;
    action: string;
    description: string;
    model_name: string;
    object_id: string;
    created_at: string;
}

interface PaginatedAuditLogs {
    results: AuditLog[];
}

function isAuditLog(value: unknown): value is AuditLog {
    if (!value || typeof value !== "object") return false;

    const log = value as Record<string, unknown>;

    return (
        typeof log.id === "number" &&
        typeof log.username === "string" &&
        typeof log.action === "string" &&
        typeof log.description === "string" &&
        typeof log.model_name === "string" &&
        typeof log.object_id === "string" &&
        typeof log.created_at === "string"
    );
}

function extractAuditLogs(data: unknown): AuditLog[] {
    let records: unknown;

    if (Array.isArray(data)) {
        records = data;
    } else if (
        data &&
        typeof data === "object" &&
        "results" in data
    ) {
        records = (data as PaginatedAuditLogs).results;
    }

    if (!Array.isArray(records)) return [];

    return records.filter(isAuditLog);
}

export default function AdminDashboardPage() {
    const router = useRouter();

    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshing, setRefreshing] = useState(false);

    const loadDashboard = useCallback(
        async (isRefresh = false) => {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            try {
                const response = await api.get<
                    AuditLog[] | PaginatedAuditLogs
                >("/audit/");

                setLogs(extractAuditLogs(response.data));
            } catch (error: unknown) {
                const axiosError = error as {
                    response?: {
                        status?: number;
                    };
                };

                const status = axiosError.response?.status;

                if (status === 401 || status === 403) {
                    router.replace("/login");
                    return;
                }

                setError(
                    status && status >= 500
                        ? "The server encountered an error. Please try again later."
                        : "Unable to load platform activity. Please check your connection and try again."
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [router]
    );

    useEffect(() => {
        let active = true;

        const load = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get<
                    AuditLog[] | PaginatedAuditLogs
                >("/audit/");

                if (!active) return;

                setLogs(extractAuditLogs(response.data));
            } catch (error: unknown) {
                if (!active) return;

                const axiosError = error as {
                    response?: {
                        status?: number;
                    };
                };

                const status = axiosError.response?.status;

                if (status === 401 || status === 403) {
                    router.replace("/login");
                    return;
                }

                setError(
                    status && status >= 500
                        ? "The server encountered an error. Please try again later."
                        : "Unable to load platform activity. Please check your connection and try again."
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        load();

        return () => {
            active = false;
        };
    }, [router]);

    const createCount = logs.filter(
        (log) => log.action === "CREATE"
    ).length;

    const updateCount = logs.filter(
        (log) => log.action === "UPDATE"
    ).length;

    const userCount = new Set(
        logs.map((log) => log.username)
    ).size;

    const formatDate = (date: string) => {
        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Date unavailable";
        }

        return parsedDate.toLocaleString();
    };

    const getActionStyle = (action: string) => {
        switch (action) {
            case "CREATE":
                return "bg-green-50 text-green-700 border-green-100";

            case "UPDATE":
                return "bg-amber-50 text-amber-700 border-amber-100";

            case "DELETE":
                return "bg-red-50 text-red-700 border-red-100";

            default:
                return "bg-gray-100 text-gray-700 border-gray-200";
        }
    };

    const getActionIcon = (action: string) => {
        switch (action) {
            case "CREATE":
                return <PlusCircle size={15} />;

            case "UPDATE":
                return <Pencil size={15} />;

            default:
                return <Activity size={15} />;
        }
    };

    const statCards = [
        {
            label: "Audit Records",
            value: logs.length,
            icon: History,
            iconColor: "text-violet-700",
            iconBg: "bg-violet-50",
            description: "Total records loaded",
        },
        {
            label: "Create Actions",
            value: createCount,
            icon: PlusCircle,
            iconColor: "text-green-700",
            iconBg: "bg-green-50",
            description: "New records created",
        },
        {
            label: "Update Actions",
            value: updateCount,
            icon: Activity,
            iconColor: "text-amber-700",
            iconBg: "bg-amber-50",
            description: "Records modified",
        },
        {
            label: "Users in Logs",
            value: userCount,
            icon: Users,
            iconColor: "text-blue-700",
            iconBg: "bg-blue-50",
            description: "Unique usernames recorded",
        },
    ];

    return (
        <div className={`${headingFont.variable} space-y-7 pb-10`}>
            <section className="relative overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white shadow-lg sm:p-9">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
                <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-2xl">
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d4f56a]">
                            <ShieldCheck size={14} />
                            Platform Administration
                        </div>

                        <h1 className="font-[var(--font-bricolage)] text-3xl font-bold tracking-tight sm:text-4xl">
                            Admin Dashboard
                        </h1>

                        <p className="mt-3 text-sm leading-6 text-gray-300 sm:text-base">
                            Monitor HireSense AI platform activity, review audit
                            records, and oversee administrative operations.
                        </p>

                        <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-gray-300">
                            <span className="flex items-center gap-2">
                                <Activity size={15} />
                                Platform monitoring
                            </span>

                            <span className="flex items-center gap-2">
                                <Database size={15} />
                                Audit history
                            </span>
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={() => loadDashboard(true)}
                            disabled={loading || refreshing}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <RefreshCw
                                size={16}
                                className={
                                    refreshing ? "animate-spin" : ""
                                }
                            />
                            Refresh
                        </button>

                        <Link
                            href="/dashboard/admin/audit-logs"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#d4f56a] px-4 py-3 text-sm font-bold text-[#17172b] transition hover:bg-[#c7e957]"
                        >
                            View Audit Logs
                            <ArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            </section>

            {error && (
                <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                    <div className="flex items-start gap-3 text-sm text-red-700">
                        <AlertCircle
                            size={19}
                            className="mt-0.5 shrink-0"
                        />
                        <p>{error}</p>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadDashboard(true)}
                        disabled={refreshing}
                        className="text-left text-sm font-semibold text-red-700 hover:underline disabled:opacity-50"
                    >
                        Try again
                    </button>
                </div>
            )}

            <section>
                <div className="mb-4">
                    <h2 className="text-lg font-bold text-[#17172b]">
                        Platform Overview
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Activity statistics based on available audit records.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {statCards.map((card) => {
                        const Icon = card.icon;

                        return (
                            <div
                                key={card.label}
                                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                            >
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-gray-500">
                                        {card.label}
                                    </p>

                                    <div
                                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.iconBg}`}
                                    >
                                        <Icon
                                            size={21}
                                            className={card.iconColor}
                                        />
                                    </div>
                                </div>

                                <p className="mt-4 text-3xl font-bold tracking-tight text-[#17172b]">
                                    {loading ? "..." : card.value}
                                </p>

                                <p className="mt-1 text-xs text-gray-400">
                                    {card.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div>
                        <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                                <History size={19} />
                            </div>

                            <h2 className="text-lg font-bold text-[#17172b]">
                                Recent Platform Activity
                            </h2>
                        </div>

                        <p className="mt-2 text-sm text-gray-500">
                            Latest audit records from the platform.
                        </p>
                    </div>

                    <Link
                        href="/dashboard/admin/audit-logs"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 transition hover:text-violet-900"
                    >
                        View all logs
                        <ArrowRight size={17} />
                    </Link>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
                        <RefreshCw
                            size={18}
                            className="animate-spin text-violet-600"
                        />
                        Loading platform activity...
                    </div>
                ) : logs.length === 0 ? (
                    <div className="p-10 text-center sm:p-14">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                            <History size={26} />
                        </div>

                        <h3 className="mt-4 font-semibold text-[#17172b]">
                            No audit records found
                        </h3>

                        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                            Platform activity will appear here when audit records
                            become available.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {logs.slice(0, 5).map((log) => (
                            <div
                                key={log.id}
                                className="flex flex-col gap-4 p-5 transition hover:bg-gray-50/70 sm:flex-row sm:items-center sm:justify-between sm:p-6"
                            >
                                <div className="flex min-w-0 items-start gap-3">
                                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
                                        <Activity size={19} />
                                    </div>

                                    <div className="min-w-0">
                                        <p className="break-words text-sm font-semibold text-[#17172b]">
                                            {log.description}
                                        </p>

                                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                                            <span className="font-semibold text-gray-700">
                                                {log.username}
                                            </span>

                                            <span>·</span>

                                            <span>{log.model_name}</span>

                                            <span>·</span>

                                            <span>
                                                Object #{log.object_id}
                                            </span>
                                        </div>

                                        <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-400">
                                            <CalendarDays size={13} />
                                            {formatDate(log.created_at)}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center">
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${getActionStyle(log.action)}`}
                                    >
                                        {getActionIcon(log.action)}
                                        {log.action}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!loading && logs.length > 0 && (
                    <div className="flex flex-col gap-2 border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <p className="text-xs text-gray-500">
                            Showing {Math.min(logs.length, 5)} of {logs.length} loaded audit records.
                        </p>

                        <Link
                            href="/dashboard/admin/audit-logs"
                            className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:text-violet-900"
                        >
                            Explore audit history
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                )}
            </section>

            <div className="flex items-start gap-3 rounded-2xl bg-[#f0f0ff] p-4">
                <Sparkles
                    size={19}
                    className="mt-0.5 shrink-0 text-violet-700"
                />

                <p className="text-xs leading-5 text-gray-600">
                    <span className="font-bold text-[#17172b]">
                        Administration overview:
                    </span>{" "}
                    These statistics are calculated from the audit records returned
                    by the backend. They represent recorded activity, not necessarily
                    the total number of users or operations on the platform.
                </p>
            </div>
        </div>
    );
}
