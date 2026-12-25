"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Bell,
    CheckCheck,
    Check,
    Loader2,
    AlertCircle,
    Inbox,
    ArrowRight,
    Sparkles,
    Clock,
    CalendarDays,
    RefreshCw,
    CheckCircle2,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import api from "@/app/lib/api";
import { useRouter } from "next/navigation";

const displayFont = Bricolage_Grotesque({
    subsets: ["latin"],
    variable: "--font-display",
});

interface Notification {
    id: number;
    title: string;
    message: string;
    notification_type: string;
    is_read: boolean;
    created_at: string;
}

interface NotificationResponse {
    results?: Notification[];
    count?: number;
}

type NotificationListResponse = Notification[] | NotificationResponse;

const getNotifications = (
    data: NotificationListResponse
): Notification[] => {
    if (Array.isArray(data)) {
        return data;
    }

    return Array.isArray(data.results) ? data.results : [];
};

const getApiError = (err: unknown): string => {
    const error = err as {
        response?: {
            status?: number;
            data?: Record<string, unknown>;
        };
        message?: string;
    };

    const data = error.response?.data;

    if (error.response?.status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (error.response?.status === 403) {
        return "You do not have permission to perform this action.";
    }

    if (data) {
        if (typeof data.detail === "string") {
            return data.detail;
        }

        if (typeof data.error === "string") {
            return data.error;
        }

        for (const value of Object.values(data)) {
            if (typeof value === "string") {
                return value;
            }

            if (Array.isArray(value) && typeof value[0] === "string") {
                return value[0];
            }
        }
    }

    if (err instanceof Error && err.message) {
        return err.message;
    }

    return "An unexpected error occurred. Please try again.";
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

export default function NotificationsPage() {
    const router = useRouter();

    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState<number | null>(null);
    const [markingAll, setMarkingAll] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    const unreadCount = notifications.filter(
        (notification) => !notification.is_read
    ).length;

    const fetchNotifications = useCallback(async (showLoading = true) => {
        try {
            setError("");

            if (showLoading) {
                setLoading(true);
            }

            const response = await api.get<NotificationListResponse>(
                "/notifications/"
            );

            setNotifications(getNotifications(response.data));
        } catch (err: unknown) {
            console.error("Failed to load notifications:", err);

            if (
                (err as { response?: { status?: number } }).response?.status ===
                401
            ) {
                router.replace("/login");
                return;
            }

            setError(getApiError(err));
        } finally {
            if (showLoading) {
                setLoading(false);
            }
        }
    }, [router]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchNotifications();
    }, [fetchNotifications]);

    const markAsRead = async (id: number) => {
        if (updatingId !== null || markingAll) {
            return;
        }

        setUpdatingId(id);
        setError("");
        setSuccessMessage("");

        try {
            const csrfToken = await getCsrfToken();

            await api.patch(
                `/notifications/${id}/mark-read/`,
                {},
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification.id === id
                        ? { ...notification, is_read: true }
                        : notification
                )
            );

            setSuccessMessage("Notification marked as read.");
        } catch (err: unknown) {
            console.error("Failed to mark notification as read:", err);
            setError(getApiError(err));
        } finally {
            setUpdatingId(null);
        }
    };

    const markAllAsRead = async () => {
        if (unreadCount === 0 || markingAll || updatingId !== null) {
            return;
        }

        setMarkingAll(true);
        setError("");
        setSuccessMessage("");

        try {
            const csrfToken = await getCsrfToken();

            await api.patch(
                "/notifications/mark-all-read/",
                {},
                {
                    headers: {
                        "X-CSRFToken": csrfToken,
                    },
                }
            );

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    is_read: true,
                }))
            );

            setSuccessMessage("All notifications marked as read.");
        } catch (err: unknown) {
            console.error("Failed to mark all notifications as read:", err);
            setError(getApiError(err));
        } finally {
            setMarkingAll(false);
        }
    };

    const formatDate = (date: string) => {
        if (!date) {
            return "Date unavailable";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Date unavailable";
        }

        return parsedDate.toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    const formatType = (type: string) => {
        return (type || "GENERAL").replaceAll("_", " ");
    };

    return (
        <div className={`${displayFont.variable} space-y-6 pb-6`}>
            <section className="relative overflow-hidden rounded-[26px] bg-[#17172b] p-6 text-white shadow-sm sm:p-8">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
                <div className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#d4f56a]/10 blur-3xl" />

                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="max-w-xl">
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d4f56a]">
                            <Sparkles size={14} />
                            PERSONAL UPDATES
                        </div>

                        <h1 className={`${displayFont.className} text-3xl font-bold sm:text-4xl`}>
                            Notifications
                        </h1>

                        <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
                            Stay informed about your applications, account activity,
                            and important updates from HireSense AI.
                        </p>
                    </div>

                    <div className="flex h-20 w-20 shrink-0 items-center justify-center self-start rounded-3xl bg-[#d4f56a] text-[#17172b] sm:h-24 sm:w-24 sm:self-center">
                        <Bell size={40} />
                    </div>
                </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                            <Bell size={22} />
                        </div>
                        <span className="text-xs font-bold text-slate-400">
                            TOTAL UPDATES
                        </span>
                    </div>

                    <p className={`${displayFont.className} mt-4 text-3xl font-bold text-[#17172b]`}>
                        {notifications.length}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                        Notifications received
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                            <Inbox size={22} />
                        </div>
                        <span className="text-xs font-bold text-slate-400">
                            UNREAD UPDATES
                        </span>
                    </div>

                    <p className={`${displayFont.className} mt-4 text-3xl font-bold text-[#17172b]`}>
                        {unreadCount}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                        Notifications waiting for you
                    </p>
                </div>
            </section>

            <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className={`${displayFont.className} text-xl font-bold text-[#17172b]`}>
                        Your Updates
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Review your latest notifications.
                    </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                        type="button"
                        onClick={() => fetchNotifications()}
                        disabled={loading || markingAll || updatingId !== null}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-violet-300 hover:bg-violet-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={markAllAsRead}
                        disabled={
                            markingAll ||
                            unreadCount === 0 ||
                            updatingId !== null
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {markingAll ? (
                            <Loader2 size={17} className="animate-spin" />
                        ) : (
                            <CheckCheck size={17} />
                        )}
                        Mark all as read
                    </button>
                </div>
            </section>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                    <AlertCircle className="mt-0.5 shrink-0" size={19} />
                    <span>{error}</span>
                </div>
            )}

            {successMessage && (
                <div
                    role="status"
                    className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                >
                    <CheckCircle2 className="mt-0.5 shrink-0" size={19} />
                    <span>{successMessage}</span>
                </div>
            )}

            {loading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                    <Loader2
                        size={32}
                        className="mx-auto animate-spin text-violet-600"
                    />
                    <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading your notifications...
                    </p>
                </div>
            ) : notifications.length === 0 ? (
                <div className="rounded-[24px] border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                        <Inbox size={34} />
                    </div>

                    <h2 className={`${displayFont.className} mt-5 text-xl font-bold text-[#17172b]`}>
                        No notifications yet
                    </h2>

                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                        You are all caught up. New updates about your applications
                        and account activity will appear here.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {notifications.map((notification) => (
                        <article
                            key={notification.id}
                            className={`rounded-[20px] border p-5 shadow-sm transition sm:p-6 ${notification.is_read
                                    ? "border-slate-200 bg-white"
                                    : "border-violet-200 bg-violet-50/30"
                                }`}
                        >
                            <div className="flex items-start gap-3 sm:gap-4">
                                <div
                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${notification.is_read
                                            ? "bg-slate-100 text-slate-500"
                                            : "bg-violet-100 text-violet-700"
                                        }`}
                                >
                                    <Bell size={20} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className={`${displayFont.className} break-words text-base font-bold text-[#17172b]`}>
                                            {notification.title}
                                        </h3>

                                        {!notification.is_read && (
                                            <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-violet-700">
                                                New
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-2 break-words text-sm leading-6 text-slate-600">
                                        {notification.message}
                                    </p>

                                    <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="space-y-2">
                                            <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                                                {formatType(notification.notification_type)}
                                            </span>

                                            <p className="flex items-center gap-2 text-xs text-slate-400">
                                                <CalendarDays size={14} />
                                                {formatDate(notification.created_at)}
                                            </p>
                                        </div>

                                        {!notification.is_read && (
                                            <button
                                                type="button"
                                                onClick={() => markAsRead(notification.id)}
                                                disabled={
                                                    updatingId !== null ||
                                                    markingAll
                                                }
                                                className="inline-flex items-center justify-center gap-2 self-start rounded-xl px-3 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100 disabled:opacity-50 sm:self-center"
                                            >
                                                {updatingId === notification.id ? (
                                                    <Loader2
                                                        size={16}
                                                        className="animate-spin"
                                                    />
                                                ) : (
                                                    <Check size={16} />
                                                )}
                                                Mark as read
                                                <ArrowRight size={14} />
                                            </button>
                                        )}

                                        {notification.is_read && (
                                            <span className="inline-flex items-center gap-2 self-start text-xs font-semibold text-emerald-700 sm:self-center">
                                                <CheckCircle2 size={16} />
                                                Read
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {!loading && notifications.length > 0 && (
                <div className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-violet-50 p-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700">
                        <Clock size={20} />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-[#17172b]">
                            Stay up to date
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-600">
                            Check your notifications regularly for important recruitment
                            and account updates.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
