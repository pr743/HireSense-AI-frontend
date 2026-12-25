"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type FormEvent,
} from "react";
import axios from "axios";
import {
    Bell,
    Send,
    Search,
    RefreshCw,
    CheckCircle,
    AlertCircle,
    Filter,
    Mail,
    Megaphone,
    Loader2,
    Users,
    X,
} from "lucide-react";
import api from "@/app/lib/api";

interface AdminNotification {
    id: number;
    recipient_id: number;
    recipient_username: string;
    recipient_email: string;
    recipient_role: string;
    title: string;
    message: string;
    notification_type: string;
    is_read: boolean;
    created_at: string;
}

interface NotificationListResponse {
    results: AdminNotification[];
}

interface SendForm {
    recipient_id: string;
    title: string;
    message: string;
}

interface BroadcastForm {
    title: string;
    message: string;
    recipient_role: string;
}

const initialSendForm: SendForm = {
    recipient_id: "",
    title: "",
    message: "",
};

const initialBroadcastForm: BroadcastForm = {
    title: "",
    message: "",
    recipient_role: "ALL",
};

const getRoleStyle = (role: string) => {
    switch (role) {
        case "ADMIN":
            return "bg-violet-100 text-violet-700";
        case "RECRUITER":
            return "bg-blue-100 text-blue-700";
        case "CANDIDATE":
            return "bg-lime-100 text-lime-800";
        default:
            return "bg-slate-100 text-slate-600";
    }
};

const getTypeStyle = (type: string) => {
    switch (type) {
        case "SYSTEM":
            return "bg-violet-100 text-violet-700";
        case "APPLICATION_UPDATE":
            return "bg-blue-100 text-blue-700";
        case "NEW_APPLICATION":
            return "bg-lime-100 text-lime-800";
        case "JOB_UPDATE":
            return "bg-orange-100 text-orange-700";
        default:
            return "bg-slate-100 text-slate-600";
    }
};

const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });
};

const getApiError = (error: unknown, fallback: string): string => {
    if (!axios.isAxiosError(error)) {
        return error instanceof Error
            ? error.message
            : "An unexpected error occurred.";
    }

    const data = error.response?.data;

    if (!data) {
        return fallback;
    }

    if (typeof data.detail === "string") {
        return data.detail;
    }

    if (typeof data === "string") {
        return data;
    }

    if (typeof data === "object") {
        return Object.entries(data)
            .map(([field, messages]) => {
                const message = Array.isArray(messages)
                    ? messages.join(", ")
                    : String(messages);

                return `${field}: ${message}`;
            })
            .join(" | ") || fallback;
    }

    return fallback;
};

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

export default function AdminNotificationsPage() {
    const [notifications, setNotifications] = useState<AdminNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [notificationType, setNotificationType] = useState("");
    const [recipientRole, setRecipientRole] = useState("");
    const [readStatus, setReadStatus] = useState("");

    const [activeTab, setActiveTab] = useState<"send" | "broadcast">("send");

    const [sendForm, setSendForm] = useState<SendForm>(initialSendForm);
    const [broadcastForm, setBroadcastForm] =
        useState<BroadcastForm>(initialBroadcastForm);

    const requestIdRef = useRef(0);

    const fetchNotifications = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        try {
            setLoading(true);
            setError("");

            const params: Record<string, string> = {};

            if (search.trim()) {
                params.search = search.trim();
            }

            if (notificationType) {
                params.notification_type = notificationType;
            }

            if (recipientRole) {
                params.recipient_role = recipientRole;
            }

            if (readStatus) {
                params.is_read = readStatus;
            }

            const response = await api.get<
                AdminNotification[] | NotificationListResponse
            >("/notifications/admin/", { params });

            if (requestId !== requestIdRef.current) return;

            const data = response.data;

            const results = Array.isArray(data)
                ? data
                : Array.isArray(data.results)
                    ? data.results
                    : [];

            setNotifications(results);
        } catch (err: unknown) {
            if (requestId !== requestIdRef.current) return;

            setError(
                getApiError(
                    err,
                    "Unable to load notifications. Please try again."
                )
            );
        } finally {
            if (requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [search, notificationType, recipientRole, readStatus]);

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            fetchNotifications();
        }, search.trim() ? 400 : 0);

        return () => window.clearTimeout(timeout);
    }, [fetchNotifications, search]);

    const handleSendNotification = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            const csrfToken = await getCsrfToken();

            const response = await api.post(
                "/notifications/admin/send/",
                {
                    recipient_id: Number(sendForm.recipient_id),
                    title: sendForm.title.trim(),
                    message: sendForm.message.trim(),
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            setSuccess(
                response.data.message || "Notification sent successfully."
            );

            setSendForm(initialSendForm);

            await fetchNotifications();
        } catch (err: unknown) {
            setError(
                getApiError(err, "Unable to send notification.")
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleBroadcast = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            const csrfToken = await getCsrfToken();

            const response = await api.post(
                "/notifications/admin/broadcast/",
                {
                    title: broadcastForm.title.trim(),
                    message: broadcastForm.message.trim(),
                    recipient_role: broadcastForm.recipient_role,
                },
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            setSuccess(
                `${response.data.message} Notifications sent: ${response.data.sent_count}.`
            );

            setBroadcastForm(initialBroadcastForm);

            await fetchNotifications();
        } catch (err: unknown) {
            setError(
                getApiError(err, "Unable to broadcast notification.")
            );
        } finally {
            setSubmitting(false);
        }
    };

    const totalNotifications = notifications.length;

    const unreadNotifications = notifications.filter(
        (notification) => !notification.is_read
    ).length;

    const readNotifications = totalNotifications - unreadNotifications;

    const stats = [
        {
            label: "Total Notifications",
            value: totalNotifications,
            description: "Notifications in current results",
            icon: Bell,
            style: "bg-violet-50 text-violet-700",
        },
        {
            label: "Unread",
            value: unreadNotifications,
            description: "Awaiting user attention",
            icon: Mail,
            style: "bg-orange-50 text-orange-700",
        },
        {
            label: "Read",
            value: readNotifications,
            description: "Already viewed by recipients",
            icon: CheckCircle,
            style: "bg-lime-100 text-lime-800",
        },
    ];

    return (
        <div className="space-y-7 pb-8">
            <section className="relative overflow-hidden rounded-[28px] bg-[#17172b] p-6 text-white sm:p-8">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
                <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#d4f56a]">
                        <Bell size={25} />
                    </div>

                    <div>
                        <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-[#d4f56a]">
                            Administration
                        </p>

                        <h1 className="font-[family-name:var(--font-bricolage)] text-2xl font-bold sm:text-4xl">
                            Admin Notifications
                        </h1>

                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                            Send announcements and manage notifications across
                            the HireSense AI platform.
                        </p>
                    </div>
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
                    <p className="break-all text-sm leading-6 text-red-700">
                        {error}
                    </p>
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="flex items-start gap-3 rounded-2xl border border-lime-200 bg-lime-50 p-4"
                >
                    <CheckCircle
                        size={19}
                        className="mt-0.5 shrink-0 text-lime-700"
                    />
                    <p className="text-sm leading-6 text-lime-800">
                        {success}
                    </p>
                </div>
            )}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                            <Send size={19} />
                        </div>

                        <div>
                            <h2 className="text-lg font-bold text-[#17172b]">
                                Send Notifications
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Send a message to an individual or broadcast
                                to a group.
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("send");
                                setError("");
                                setSuccess("");
                            }}
                            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${activeTab === "send"
                                ? "bg-violet-600 text-white shadow-sm"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                        >
                            <Send size={16} />
                            Individual Notification
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("broadcast");
                                setError("");
                                setSuccess("");
                            }}
                            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${activeTab === "broadcast"
                                ? "bg-violet-600 text-white shadow-sm"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                        >
                            <Megaphone size={16} />
                            Broadcast
                        </button>
                    </div>
                </div>

                <div className="p-5 sm:p-6">
                    {activeTab === "send" ? (
                        <form
                            onSubmit={handleSendNotification}
                            className="max-w-2xl space-y-5"
                        >
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Recipient User ID
                                </label>

                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    required
                                    value={sendForm.recipient_id}
                                    onChange={(event) =>
                                        setSendForm({
                                            ...sendForm,
                                            recipient_id: event.target.value,
                                        })
                                    }
                                    placeholder="Enter user ID, e.g. 2"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />

                                <p className="mt-2 text-xs text-slate-400">
                                    Enter the ID of an existing active user.
                                </p>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Notification Title
                                </label>

                                <input
                                    type="text"
                                    maxLength={200}
                                    required
                                    value={sendForm.title}
                                    onChange={(event) =>
                                        setSendForm({
                                            ...sendForm,
                                            title: event.target.value,
                                        })
                                    }
                                    placeholder="Enter notification title"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Message
                                </label>

                                <textarea
                                    required
                                    rows={4}
                                    value={sendForm.message}
                                    onChange={(event) =>
                                        setSendForm({
                                            ...sendForm,
                                            message: event.target.value,
                                        })
                                    }
                                    placeholder="Write your notification message..."
                                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                            >
                                {submitting ? (
                                    <Loader2 size={17} className="animate-spin" />
                                ) : (
                                    <Send size={17} />
                                )}
                                {submitting ? "Sending..." : "Send Notification"}
                            </button>
                        </form>
                    ) : (
                        <form
                            onSubmit={handleBroadcast}
                            className="max-w-2xl space-y-5"
                        >
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Recipient Group
                                </label>

                                <select
                                    value={broadcastForm.recipient_role}
                                    onChange={(event) =>
                                        setBroadcastForm({
                                            ...broadcastForm,
                                            recipient_role: event.target.value,
                                        })
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                >
                                    <option value="ALL">All Active Users</option>
                                    <option value="CANDIDATE">Candidates</option>
                                    <option value="RECRUITER">Recruiters</option>
                                    <option value="ADMIN">Administrators</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Notification Title
                                </label>

                                <input
                                    type="text"
                                    maxLength={200}
                                    required
                                    value={broadcastForm.title}
                                    onChange={(event) =>
                                        setBroadcastForm({
                                            ...broadcastForm,
                                            title: event.target.value,
                                        })
                                    }
                                    placeholder="Enter announcement title"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Message
                                </label>

                                <textarea
                                    required
                                    rows={4}
                                    value={broadcastForm.message}
                                    onChange={(event) =>
                                        setBroadcastForm({
                                            ...broadcastForm,
                                            message: event.target.value,
                                        })
                                    }
                                    placeholder="Write your announcement..."
                                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
                                <Users
                                    size={19}
                                    className="mt-0.5 shrink-0 text-orange-700"
                                />
                                <p className="text-sm leading-6 text-orange-800">
                                    This message will be sent to every active
                                    user in the selected group.
                                </p>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                            >
                                {submitting ? (
                                    <Loader2 size={17} className="animate-spin" />
                                ) : (
                                    <Megaphone size={17} />
                                )}
                                {submitting ? "Broadcasting..." : "Send Broadcast"}
                            </button>
                        </form>
                    )}
                </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div>
                        <h2 className="text-lg font-bold text-[#17172b]">
                            All Platform Notifications
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Review notifications sent across HireSense AI.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={fetchNotifications}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/70 p-5 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="relative">
                        <Search
                            size={17}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search notifications..."
                            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                        />
                    </div>

                    <select
                        value={notificationType}
                        onChange={(event) => setNotificationType(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                    >
                        <option value="">All Notification Types</option>
                        <option value="SYSTEM">System</option>
                        <option value="APPLICATION_UPDATE">Application Update</option>
                        <option value="NEW_APPLICATION">New Application</option>
                        <option value="JOB_UPDATE">Job Update</option>
                    </select>

                    <select
                        value={recipientRole}
                        onChange={(event) => setRecipientRole(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                    >
                        <option value="">All User Roles</option>
                        <option value="ADMIN">Admin</option>
                        <option value="CANDIDATE">Candidate</option>
                        <option value="RECRUITER">Recruiter</option>
                    </select>

                    <select
                        value={readStatus}
                        onChange={(event) => setReadStatus(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                    >
                        <option value="">All Read Statuses</option>
                        <option value="true">Read</option>
                        <option value="false">Unread</option>
                    </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Filter size={14} />
                        Filters are applied automatically.
                    </div>

                    {(search || notificationType || recipientRole || readStatus) && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch("");
                                setNotificationType("");
                                setRecipientRole("");
                                setReadStatus("");
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-800"
                        >
                            <X size={14} />
                            Clear filters
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center px-5 py-16">
                        <Loader2
                            size={30}
                            className="animate-spin text-violet-600"
                        />
                        <p className="mt-4 text-sm text-slate-500">
                            Loading notifications...
                        </p>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                            <Bell size={25} />
                        </div>
                        <h3 className="mt-4 font-semibold text-[#17172b]">
                            No notifications found
                        </h3>
                        <p className="mt-2 max-w-sm text-sm text-slate-500">
                            Try changing your search term or filters.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {notifications.map((notification) => (
                            <article
                                key={notification.id}
                                className="p-5 transition hover:bg-violet-50/20 sm:p-6"
                            >
                                <div className="flex items-start gap-3">
                                    <div
                                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${notification.is_read
                                            ? "bg-slate-100 text-slate-500"
                                            : "bg-violet-100 text-violet-700"
                                            }`}
                                    >
                                        <Bell size={18} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                            <div className="min-w-0">
                                                <h3 className="break-words font-semibold text-[#17172b]">
                                                    {notification.title}
                                                </h3>

                                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                                    <span
                                                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${getTypeStyle(notification.notification_type)}`}
                                                    >
                                                        {notification.notification_type.replaceAll("_", " ")}
                                                    </span>

                                                    <span
                                                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${notification.is_read
                                                            ? "bg-slate-100 text-slate-600"
                                                            : "bg-orange-100 text-orange-700"
                                                            }`}
                                                    >
                                                        {notification.is_read ? "Read" : "Unread"}
                                                    </span>
                                                </div>
                                            </div>

                                            <span className="shrink-0 text-xs text-slate-400">
                                                {formatDate(notification.created_at)}
                                            </span>
                                        </div>

                                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                                            {notification.message}
                                        </p>

                                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                                            <span>
                                                Recipient:{" "}
                                                <strong className="text-slate-700">
                                                    {notification.recipient_username}
                                                </strong>
                                            </span>

                                            <span>
                                                User ID: {notification.recipient_id}
                                            </span>

                                            <span className="break-all">
                                                {notification.recipient_email}
                                            </span>
                                        </div>

                                        <div className="mt-3 flex flex-wrap items-center gap-2">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${getRoleStyle(notification.recipient_role)}`}
                                            >
                                                {notification.recipient_role}
                                            </span>

                                            <span className="text-xs text-slate-400">
                                                Notification #{notification.id}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {!loading && notifications.length > 0 && (
                    <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-500">
                        Showing {notifications.length} notifications in current results.
                    </div>
                )}
            </section>
        </div>
    );
}
