"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    History,
    Search,
    RefreshCw,
    ShieldCheck,
    Activity,
    Filter,
    CalendarDays,
    UserRound,
    Loader2,
    AlertCircle,
} from "lucide-react";
import api from "@/app/lib/api";

interface AuditLog {
    id: number;
    user: number | null;
    username: string | null;
    action: string;
    description: string;
    model_name: string;
    object_id: string | number | null;
    ip_address: string | null;
    created_at: string;
}

interface PaginatedAuditLogs {
    count: number;
    next: string | null;
    previous: string | null;
    results: AuditLog[];
}

type AuditLogResponse = AuditLog[] | PaginatedAuditLogs;

const getActionStyle = (action: string) => {
    switch (action) {
        case "CREATE":
            return "bg-lime-100 text-lime-800 border-lime-200";
        case "UPDATE":
            return "bg-violet-100 text-violet-700 border-violet-200";
        case "DELETE":
            return "bg-red-100 text-red-700 border-red-200";
        default:
            return "bg-slate-100 text-slate-600 border-slate-200";
    }
};

const formatDate = (value: string) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });
};

const getErrorMessage = (error: unknown) => {
    if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
    ) {
        const response = (
            error as {
                response?: {
                    status?: number;
                };
            }
        ).response;

        if (response?.status === 401) {
            return "Your session has expired. Please log in again.";
        }

        if (response?.status === 403) {
            return "Access denied. Only administrators can view audit logs.";
        }

        if (response?.status && response.status >= 500) {
            return "The server encountered an error. Please try again later.";
        }
    }

    return "Unable to load audit logs. Check your connection and try again.";
};

export default function AdminAuditLogsPage() {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [search, setSearch] = useState("");
    const [actionFilter, setActionFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadLogs = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get<AuditLogResponse>("/audit/");

            const data = response.data;

            if (Array.isArray(data)) {
                setLogs(data);
            } else if (
                data &&
                typeof data === "object" &&
                Array.isArray(data.results)
            ) {
                setLogs(data.results);
            } else {
                setLogs([]);
            }
        } catch (err: unknown) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadLogs();
    }, [loadLogs]);

    const filteredLogs = useMemo(() => {
        const searchText = search.trim().toLowerCase();

        return logs.filter((log) => {
            const matchesAction =
                actionFilter === "ALL" || log.action === actionFilter;

            const matchesSearch =
                !searchText ||
                (log.username ?? "Deleted user")
                    .toLowerCase()
                    .includes(searchText) ||
                (log.description ?? "").toLowerCase().includes(searchText) ||
                (log.model_name ?? "").toLowerCase().includes(searchText) ||
                String(log.object_id ?? "").toLowerCase().includes(searchText) ||
                String(log.id).includes(searchText) ||
                String(log.user ?? "").includes(searchText);

            return matchesAction && matchesSearch;
        });
    }, [logs, search, actionFilter]);

    const createCount = logs.filter(
        (log) => log.action === "CREATE"
    ).length;

    const updateCount = logs.filter(
        (log) => log.action === "UPDATE"
    ).length;

    const deleteCount = logs.filter(
        (log) => log.action === "DELETE"
    ).length;

    const stats = [
        {
            label: "Total Records",
            value: logs.length,
            icon: History,
            description: "Loaded audit activities",
            style: "bg-violet-50 text-violet-700",
        },
        {
            label: "Create Actions",
            value: createCount,
            icon: Activity,
            description: "New records created",
            style: "bg-lime-100 text-lime-800",
        },
        {
            label: "Update Actions",
            value: updateCount,
            icon: RefreshCw,
            description: "Records modified",
            style: "bg-blue-50 text-blue-700",
        },
        {
            label: "Delete Actions",
            value: deleteCount,
            icon: ShieldCheck,
            description: "Records deleted",
            style: "bg-red-50 text-red-700",
        },
    ];

    return (
        <div className="space-y-7 pb-8">
            <section className="relative overflow-hidden rounded-[28px] bg-[#17172b] p-6 text-white sm:p-8">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
                <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#d4f56a]">
                            <History size={25} />
                        </div>

                        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#d4f56a]">
                            Administration
                        </p>

                        <h1 className="font-[family-name:var(--font-bricolage)] text-3xl font-bold sm:text-4xl">
                            Audit Logs
                        </h1>

                        <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                            Monitor platform activity and review recorded
                            administrative operations.
                        </p>
                    </div>

                    <button
                        onClick={loadLogs}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#d4f56a] px-5 py-3 text-sm font-bold text-[#17172b] transition hover:bg-[#c5e65e] disabled:cursor-not-allowed disabled:opacity-60 sm:self-center"
                    >
                        <RefreshCw
                            size={17}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh Logs
                    </button>
                </div>
            </section>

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

            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                    <Filter size={18} className="text-violet-600" />
                    <h2 className="font-semibold text-[#17172b]">
                        Search and Filter
                    </h2>
                </div>

                <div className="grid gap-3 md:grid-cols-[1fr_220px]">
                    <div className="relative">
                        <Search
                            size={18}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search username, description, model or ID..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                        />
                    </div>

                    <select
                        value={actionFilter}
                        onChange={(event) => setActionFilter(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                    >
                        <option value="ALL">All Actions</option>
                        <option value="CREATE">Create</option>
                        <option value="UPDATE">Update</option>
                        <option value="DELETE">Delete</option>
                    </select>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                        Showing{" "}
                        <strong className="text-[#17172b]">
                            {filteredLogs.length}
                        </strong>{" "}
                        of {logs.length} loaded records
                    </span>

                    {(search || actionFilter !== "ALL") && (
                        <button
                            onClick={() => {
                                setSearch("");
                                setActionFilter("ALL");
                            }}
                            className="font-semibold text-violet-600 hover:text-violet-800"
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            </section>

            {error && (
                <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <AlertCircle
                            size={20}
                            className="mt-0.5 shrink-0 text-red-600"
                        />
                        <p className="text-sm text-red-700">{error}</p>
                    </div>

                    <button
                        onClick={loadLogs}
                        disabled={loading}
                        className="self-start rounded-lg bg-red-100 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-200 disabled:opacity-60 sm:self-center"
                    >
                        Try Again
                    </button>
                </div>
            )}

            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-[#17172b]">
                            Activity History
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                            Detailed records of platform operations
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                        <CalendarDays size={15} />
                        Latest available records
                    </div>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center px-5 py-16">
                        <Loader2
                            size={30}
                            className="animate-spin text-violet-600"
                        />
                        <p className="mt-4 text-sm text-slate-500">
                            Loading audit records...
                        </p>
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                            <History size={25} />
                        </div>
                        <h3 className="mt-4 font-semibold text-[#17172b]">
                            No audit records found
                        </h3>
                        <p className="mt-2 max-w-sm text-sm text-slate-500">
                            {logs.length === 0
                                ? "There are currently no recorded platform activities."
                                : "Try changing your search term or selected action filter."}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="hidden overflow-x-auto lg:block">
                            <table className="w-full min-w-[1050px] text-left text-sm">
                                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-4">Record</th>
                                        <th className="px-5 py-4">User</th>
                                        <th className="px-5 py-4">Action</th>
                                        <th className="px-5 py-4">Description</th>
                                        <th className="px-5 py-4">Model</th>
                                        <th className="px-5 py-4">IP Address</th>
                                        <th className="px-5 py-4">Date & Time</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {filteredLogs.map((log) => (
                                        <tr
                                            key={log.id}
                                            className="transition hover:bg-violet-50/30"
                                        >
                                            <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-600">
                                                #{log.id}
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                                                        <UserRound size={15} />
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-[#17172b]">
                                                            {log.username ?? "Deleted user"}
                                                        </p>
                                                        <p className="text-xs text-slate-400">
                                                            User ID: {log.user ?? "Unavailable"}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-bold ${getActionStyle(log.action)}`}
                                                >
                                                    {log.action}
                                                </span>
                                            </td>

                                            <td className="max-w-xs px-5 py-4">
                                                <p className="line-clamp-2 text-sm leading-5 text-slate-700">
                                                    {log.description || "—"}
                                                </p>
                                                <p className="mt-1 text-xs text-slate-400">
                                                    Object ID: {log.object_id ?? "—"}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 text-slate-600">
                                                {log.model_name || "—"}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                                                {log.ip_address || "N/A"}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                                                {formatDate(log.created_at)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="grid gap-3 p-4 lg:hidden">
                            {filteredLogs.map((log) => (
                                <article
                                    key={log.id}
                                    className="rounded-xl border border-slate-200 p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-slate-500">
                                            Record #{log.id}
                                        </span>

                                        <span
                                            className={`rounded-full border px-3 py-1 text-[11px] font-bold ${getActionStyle(log.action)}`}
                                        >
                                            {log.action}
                                        </span>
                                    </div>

                                    <div className="mt-4 flex items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                            <UserRound size={18} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-[#17172b]">
                                                {log.username ?? "Deleted user"}
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                User ID: {log.user ?? "Unavailable"}
                                            </p>
                                        </div>
                                    </div>

                                    <p className="mt-4 text-sm leading-6 text-slate-700">
                                        {log.description || "—"}
                                    </p>

                                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                                        <div>
                                            <p className="text-slate-400">
                                                Model
                                            </p>
                                            <p className="mt-1 break-words font-medium text-slate-700">
                                                {log.model_name || "—"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-slate-400">
                                                Object ID
                                            </p>
                                            <p className="mt-1 font-medium text-slate-700">
                                                {log.object_id ?? "—"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-slate-400">
                                                IP Address
                                            </p>
                                            <p className="mt-1 break-words font-medium text-slate-700">
                                                {log.ip_address || "N/A"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-slate-400">
                                                Date & Time
                                            </p>
                                            <p className="mt-1 font-medium text-slate-700">
                                                {formatDate(log.created_at)}
                                            </p>
                                        </div>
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
