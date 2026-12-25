
"use client";

import {
    Suspense,
    useEffect,
    useState,
    type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import {
    BrainCircuit,
    LayoutDashboard,
    BriefcaseBusiness,
    FileText,
    Bell,
    UserRound,
    LogOut,
    X,
    Users,
    ClipboardCheck,
    History,
    PanelLeftClose,
    PanelLeftOpen,
    Grid2x2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import api from "@/app/lib/api";

const display = Bricolage_Grotesque({
    subsets: ["latin"],
    weight: ["600", "700", "800"],
});

const body = Instrument_Sans({
    subsets: ["latin"],
    weight: ["400", "500", "600"],
});

type UserRole = "ADMIN" | "CANDIDATE" | "RECRUITER";

interface UserProfile {
    id?: number;
    username: string;
    email?: string;
    first_name: string;
    last_name: string;
    role: UserRole;
}

interface Notification {
    id: number;
    is_read: boolean;
}

interface NavigationItem {
    name: string;
    href: string;
    icon: LucideIcon;
}

interface CsrfResponse {
    csrfToken: string;
}

const candidateNavigation: NavigationItem[] = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "My Resume", href: "/dashboard/resume", icon: FileText },
    { name: "My Jobs", href: "/dashboard/jobs", icon: BriefcaseBusiness },
    { name: "My Applications", href: "/dashboard/applications", icon: Users },
    { name: "Skill Assessments", href: "/dashboard/skill-assessments", icon: ClipboardCheck },
    { name: "Notifications", href: "/dashboard/notifications", icon: Bell },
    { name: "My Profile", href: "/dashboard/profile", icon: UserRound },
];

const recruiterNavigation: NavigationItem[] = [
    { name: "Dashboard", href: "/dashboard/recruiter", icon: LayoutDashboard },
    { name: "My Jobs", href: "/dashboard/recruiter/jobs", icon: BriefcaseBusiness },
    { name: "Applications", href: "/dashboard/recruiter/applications", icon: Users },
    { name: "Notifications", href: "/dashboard/notifications", icon: Bell },
    { name: "My Profile", href: "/dashboard/profile", icon: UserRound },
];

const adminNavigation: NavigationItem[] = [
    { name: "Admin Dashboard", href: "/dashboard/admin", icon: LayoutDashboard },
    { name: "Audit Logs", href: "/dashboard/admin/audit-logs", icon: History },
    { name: "User Management", href: "/dashboard/admin/users", icon: Users },
    { name: "Notifications", href: "/dashboard/admin/notifications", icon: Bell },
    { name: "My Profile", href: "/dashboard/profile", icon: UserRound },
];

const ROOT_PATHS = [
    "/dashboard",
    "/dashboard/recruiter",
    "/dashboard/admin",
];

const COLLAPSE_KEY = "sidebarCollapsed";

const focusRing =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5b3df5]";

function formatRole(role?: string) {
    if (!role) return "";
    return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
}

function greetingForHour(hour: number) {
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
}

function isValidRole(role: string): role is UserRole {
    return (
        role === "ADMIN" ||
        role === "CANDIDATE" ||
        role === "RECRUITER"
    );
}

function getDashboardPath(role: UserRole) {
    switch (role) {
        case "ADMIN":
            return "/dashboard/admin";
        case "RECRUITER":
            return "/dashboard/recruiter";
        default:
            return "/dashboard";
    }
}

function DashboardContent({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();

    const [user, setUser] = useState<UserProfile | null>(null);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState("");
    const [signingOut, setSigningOut] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [greeting, setGreeting] = useState("Welcome");

    const role = user?.role;
    const isRecruiter = role === "RECRUITER";
    const isAdmin = role === "ADMIN";

    useEffect(() => {
        let active = true;

        const loadDashboardData = async () => {
            setLoading(true);
            setAuthError("");

            try {
                const response = await api.get<UserProfile>(
                    "/accounts/profile/"
                );

                if (!active) return;

                const profile = response.data;

                if (!profile || !isValidRole(profile.role)) {
                    setAuthError(
                        "Your account role could not be verified. Please sign in again."
                    );
                    setLoading(false);
                    return;
                }

                setUser(profile);

                const currentRole = profile.role;

                const isAdminRoute =
                    pathname.startsWith("/dashboard/admin");

                const isRecruiterRoute =
                    pathname.startsWith("/dashboard/recruiter");

                const isCandidateOnlyRoute =
                    pathname === "/dashboard/resume" ||
                    pathname.startsWith("/dashboard/resume/") ||
                    pathname === "/dashboard/jobs" ||
                    pathname.startsWith("/dashboard/jobs/") ||
                    pathname === "/dashboard/applications" ||
                    pathname.startsWith("/dashboard/applications/") ||
                    pathname === "/dashboard/skill-assessments" ||
                    pathname.startsWith("/dashboard/skill-assessments/");

                if (
                    currentRole === "ADMIN" &&
                    !isAdminRoute &&
                    pathname !== "/dashboard/profile" &&
                    pathname !== "/dashboard/notifications"
                ) {
                    router.replace("/dashboard/admin");
                    return;
                }

                if (currentRole !== "ADMIN" && isAdminRoute) {
                    router.replace(getDashboardPath(currentRole));
                    return;
                }

                if (
                    currentRole === "RECRUITER" &&
                    !isRecruiterRoute &&
                    pathname !== "/dashboard/profile" &&
                    pathname !== "/dashboard/notifications"
                ) {
                    router.replace("/dashboard/recruiter");
                    return;
                }

                if (
                    currentRole !== "RECRUITER" &&
                    isRecruiterRoute
                ) {
                    router.replace(getDashboardPath(currentRole));
                    return;
                }

                if (
                    currentRole === "RECRUITER" &&
                    isCandidateOnlyRoute
                ) {
                    router.replace("/dashboard/recruiter");
                    return;
                }

                if (
                    currentRole === "ADMIN" &&
                    isCandidateOnlyRoute
                ) {
                    router.replace("/dashboard/admin");
                    return;
                }

                try {
                    const notificationResponse = await api.get<
                        Notification[] | { results: Notification[] }
                    >("/notifications/");

                    if (!active) return;

                    const notifications = Array.isArray(
                        notificationResponse.data
                    )
                        ? notificationResponse.data
                        : notificationResponse.data.results || [];

                    setUnreadCount(
                        notifications.filter(
                            (item) => !item.is_read
                        ).length
                    );
                } catch {
                    if (active) {
                        setUnreadCount(0);
                    }
                }

                if (active) {
                    setLoading(false);
                }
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

                setAuthError(
                    "Unable to verify your account. Check your connection and try again."
                );

                setLoading(false);
            }
        };

        loadDashboardData();

        return () => {
            active = false;
        };
    }, [pathname, router]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setGreeting(greetingForHour(new Date().getHours()));

        const narrowLaptop = window.innerWidth < 1280;

        try {
            const saved = localStorage.getItem(COLLAPSE_KEY);
            setCollapsed(
                saved === null ? narrowLaptop : saved === "1"
            );
        } catch {
            setCollapsed(narrowLaptop);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMoreOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (!moreOpen) return;

        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setMoreOpen(false);
            }
        };

        const previous = document.body.style.overflow;

        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);

        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener("keydown", onKey);
        };
    }, [moreOpen]);

    const toggleCollapsed = () => {
        setCollapsed((previous) => {
            const next = !previous;

            try {
                localStorage.setItem(
                    COLLAPSE_KEY,
                    next ? "1" : "0"
                );
            } catch {
                // Sidebar preference is optional.
            }

            return next;
        });
    };


    const handleSignOut = async () => {
        if (signingOut) return;

        setSigningOut(true);
        setAuthError("");

        try {
            const csrfResponse = await api.get<CsrfResponse>(
                "/accounts/login/",
                { timeout: 15000 }
            );

            await api.post(
                "/accounts/logout/",
                {},
                {
                    timeout: 15000,
                    headers: {
                        "X-CSRFToken": csrfResponse.data.csrfToken,
                    },
                }
            );

            router.replace("/login");
            router.refresh();
        } catch {
            setAuthError(
                "Sign out failed. Please check your connection and try again."
            );
        } finally {
            setSigningOut(false);
        }
    };


    const displayName =
        user?.first_name || user?.username || "User";

    const fullName =
        [user?.first_name, user?.last_name]
            .filter(Boolean)
            .join(" ") || displayName;

    const initial = displayName.charAt(0).toUpperCase();

    const navigation = isAdmin
        ? adminNavigation
        : isRecruiter
            ? recruiterNavigation
            : candidateNavigation;

    const dashboardPath = role
        ? getDashboardPath(role)
        : "/dashboard";

    const workspaceTitle = isAdmin
        ? "Admin"
        : isRecruiter
            ? "Recruiter"
            : "Candidate";

    const isItemActive = (href: string) =>
        ROOT_PATHS.includes(href)
            ? pathname === href
            : pathname.startsWith(href);

    const activeItem = navigation.find(
        (item) => isItemActive(item.href)
    );

    const pageTitle = activeItem?.name ?? "Dashboard";

    const notificationsHref = isAdmin
        ? "/dashboard/admin/notifications"
        : "/dashboard/notifications";

    const tabItems = navigation.slice(0, 4);

    const moreHasActive = navigation
        .slice(4)
        .some((item) => isItemActive(item.href));

    const sideLink = (item: NavigationItem) => {
        const Icon = item.icon;
        const active = isItemActive(item.href);
        const isNotifications = item.href.endsWith("/notifications");

        return (
            <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.name : undefined}
                aria-label={collapsed ? item.name : undefined}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center rounded-xl text-sm font-medium transition-colors ${focusRing} ${collapsed
                    ? "h-11 w-11 justify-center"
                    : "h-11 gap-3 px-3"
                    } ${active
                        ? "bg-[#5b3df5] text-white shadow-md shadow-[#5b3df5]/25"
                        : "text-slate-600 hover:bg-slate-100 hover:text-[#14142b]"
                    }`}
            >
                <Icon size={20} className="shrink-0" />

                {!collapsed && (
                    <span className="truncate">{item.name}</span>
                )}

                {isNotifications && unreadCount > 0 && (
                    <span
                        className={
                            collapsed
                                ? "absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#d4f56a] ring-2 ring-white"
                                : `ml-auto min-w-[22px] rounded-full px-1.5 py-0.5 text-center text-xs font-semibold ${active
                                    ? "bg-white text-[#5b3df5]"
                                    : "bg-[#5b3df5] text-white"
                                }`
                        }
                    >
                        {!collapsed &&
                            (unreadCount > 99 ? "99+" : unreadCount)}
                    </span>
                )}
            </Link>
        );
    };

    if (loading) {
        return (
            <div className="grid min-h-[100dvh] place-items-center bg-[#eceef6] text-sm text-slate-500">
                <div className="text-center">
                    <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-[#5b3df5]" />
                    Verifying your account...
                </div>
            </div>
        );
    }

    if (authError || !user) {
        return (
            <div className="grid min-h-[100dvh] place-items-center bg-[#eceef6] px-4">
                <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
                    <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-red-50 text-red-600">
                        <LogOut size={23} />
                    </div>

                    <h1 className={`${display.className} text-xl font-bold text-[#14142b]`}>
                        Authentication problem
                    </h1>

                    <p className="mt-3 text-sm leading-6 text-slate-500">
                        {authError || "Your account could not be verified."}
                    </p>

                    <button
                        type="button"
                        onClick={() => router.replace("/login")}
                        className={`mt-6 h-11 w-full rounded-xl bg-[#5b3df5] px-4 text-sm font-semibold text-white transition hover:bg-[#4930d0] ${focusRing}`}
                    >
                        Return to login
                    </button>

                    <button
                        type="button"
                        onClick={() => router.refresh()}
                        className={`mt-3 h-11 w-full rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 ${focusRing}`}
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`${body.className} min-h-[100dvh] bg-[#eceef6] text-[#14142b]`}>
            <aside
                className={`fixed bottom-3 left-3 top-3 z-40 hidden flex-col rounded-2xl bg-white shadow-[0_8px_30px_rgba(20,20,43,0.08)] ring-1 ring-slate-200/70 transition-[width] duration-200 motion-reduce:transition-none min-[900px]:flex ${collapsed
                    ? "w-[76px] items-center"
                    : "w-64"
                    }`}
            >
                <div className={`flex h-16 items-center ${collapsed
                    ? "justify-center"
                    : "justify-between px-4"
                    }`}>
                    <Link
                        href={dashboardPath}
                        aria-label="HireSense AI home"
                        className={`flex items-center gap-2.5 rounded-lg ${focusRing}`}
                    >
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#14142b] text-[#d4f56a]">
                            <BrainCircuit size={22} />
                        </span>

                        {!collapsed && (
                            <span className={`${display.className} text-lg font-bold`}>
                                HireSense AI
                            </span>
                        )}
                    </Link>

                    {!collapsed && (
                        <button
                            type="button"
                            onClick={toggleCollapsed}
                            aria-label="Collapse sidebar"
                            className={`grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 ${focusRing}`}
                        >
                            <PanelLeftClose size={19} />
                        </button>
                    )}
                </div>

                {collapsed && (
                    <button
                        type="button"
                        onClick={toggleCollapsed}
                        aria-label="Expand sidebar"
                        className={`mb-2 grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 ${focusRing}`}
                    >
                        <PanelLeftOpen size={19} />
                    </button>
                )}

                {!collapsed && (
                    <p className="px-6 pb-2 pt-3 text-xs font-medium text-slate-400">
                        {workspaceTitle} workspace
                    </p>
                )}

                <nav
                    aria-label="Main"
                    className={`flex-1 space-y-1 overflow-y-auto ${collapsed ? "px-0 pt-2" : "px-3"
                        }`}
                >
                    {navigation.map(sideLink)}
                </nav>

                <div className={`border-t border-slate-100 p-3 ${collapsed ? "w-full" : ""}`}>
                    <div className={`flex items-center ${collapsed ? "justify-center" : "gap-3 px-1"
                        }`}>
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#5b3df5] to-[#8b6cff] font-bold text-white">
                            {initial}
                        </span>

                        {!collapsed && (
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold">{fullName}</p>
                                <p className="truncate text-xs text-slate-500">{formatRole(user.role)}</p>
                            </div>
                        )}

                        {!collapsed && (
                            <button
                                type="button"
                                onClick={handleSignOut}
                                disabled={signingOut}
                                aria-label="Sign out"
                                title="Sign out"
                                className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
                            >
                                <LogOut size={18} />
                            </button>
                        )}
                    </div>

                    {collapsed && (
                        <button
                            type="button"
                            onClick={handleSignOut}
                            disabled={signingOut}
                            aria-label="Sign out"
                            title="Sign out"
                            className={`mx-auto mt-2 grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
                        >
                            <LogOut size={18} />
                        </button>
                    )}
                </div>
            </aside>

            <div className={`min-w-0 transition-[margin] duration-200 motion-reduce:transition-none ${collapsed
                ? "min-[900px]:ml-[100px]"
                : "min-[900px]:ml-[280px]"
                }`}>
                <header className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-6 min-[900px]:px-8 min-[900px]:pt-6">
                    <Link
                        href={dashboardPath}
                        className={`flex items-center gap-2.5 rounded-lg min-[900px]:hidden ${focusRing}`}
                    >
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#14142b] text-[#d4f56a]">
                            <BrainCircuit size={22} />
                        </span>

                        <span className={`${display.className} text-lg font-bold`}>
                            HireSense AI
                        </span>
                    </Link>

                    <div className="hidden min-w-0 min-[900px]:block">
                        <p className="text-sm text-slate-500">
                            {greeting}, {displayName}
                        </p>

                        <h1 className={`${display.className} truncate text-3xl font-bold tracking-tight`}>
                            {pageTitle}
                        </h1>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link
                            href={notificationsHref}
                            aria-label={
                                unreadCount > 0
                                    ? `View notifications, ${unreadCount} unread`
                                    : "View notifications"
                            }
                            className={`relative grid h-11 w-11 place-items-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200/70 transition hover:text-[#5b3df5] ${focusRing}`}
                        >
                            <Bell size={20} />

                            {unreadCount > 0 && (
                                <span className="absolute -right-1 -top-1 grid min-w-[20px] place-items-center rounded-full bg-[#5b3df5] px-1 text-[11px] font-semibold leading-5 text-white ring-2 ring-[#eceef6]">
                                    {unreadCount > 9 ? "9+" : unreadCount}
                                </span>
                            )}
                        </Link>

                        <Link
                            href="/dashboard/profile"
                            className={`flex h-11 items-center gap-2.5 rounded-xl bg-white pl-1.5 pr-3 shadow-sm ring-1 ring-slate-200/70 transition hover:ring-[#5b3df5]/40 ${focusRing}`}
                        >
                            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#5b3df5] to-[#8b6cff] text-sm font-bold text-white">
                                {initial}
                            </span>

                            <span className="hidden text-sm font-semibold sm:block">
                                {displayName}
                            </span>
                        </Link>
                    </div>
                </header>

                <div className="px-4 pb-1 pt-3 sm:px-6 min-[900px]:hidden">
                    <p className="text-sm text-slate-500">
                        {greeting}, {displayName}
                    </p>

                    <h1 className={`${display.className} text-2xl font-bold tracking-tight`}>
                        {pageTitle}
                    </h1>
                </div>

                <main className="mx-auto w-full max-w-[1500px] px-4 pb-28 pt-4 sm:px-6 min-[900px]:px-8 min-[900px]:pb-10">
                    {children}
                </main>
            </div>

            <nav
                aria-label="Main"
                className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur min-[900px]:hidden"
                style={{
                    paddingBottom: "env(safe-area-inset-bottom, 0px)",
                }}
            >
                <ul className="mx-auto grid max-w-xl grid-cols-5">
                    {tabItems.map((item) => {
                        const Icon = item.icon;
                        const active = isItemActive(item.href);

                        return (
                            <li key={item.href}>
                                <Link
                                    href={item.href}
                                    aria-current={active ? "page" : undefined}
                                    className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${focusRing} ${active
                                        ? "text-[#5b3df5]"
                                        : "text-slate-500"
                                        }`}
                                >
                                    <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-[#5b3df5]/10" : ""
                                        }`}>
                                        <Icon size={20} />
                                    </span>

                                    <span className="max-w-full truncate px-1">
                                        {item.name.replace(/^My /, "")}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}

                    <li>
                        <button
                            type="button"
                            onClick={() => setMoreOpen(true)}
                            aria-haspopup="dialog"
                            aria-expanded={moreOpen}
                            className={`relative flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium ${focusRing} ${moreHasActive
                                ? "text-[#5b3df5]"
                                : "text-slate-500"
                                }`}
                        >
                            <span className={`relative grid h-7 w-12 place-items-center rounded-full ${moreHasActive ? "bg-[#5b3df5]/10" : ""
                                }`}>
                                <Grid2x2 size={20} />

                                {unreadCount > 0 &&
                                    navigation.slice(4).some((item) =>
                                        item.href.endsWith("/notifications")
                                    ) && (
                                        <span className="absolute right-2 top-0.5 h-2.5 w-2.5 rounded-full bg-[#5b3df5] ring-2 ring-white" />
                                    )}
                            </span>

                            More
                        </button>
                    </li>
                </ul>
            </nav>

            {moreOpen && (
                <div
                    className="fixed inset-0 z-50 min-[900px]:hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-label="All navigation"
                >
                    <button
                        type="button"
                        className="absolute inset-0 bg-[#14142b]/50 backdrop-blur-[2px]"
                        onClick={() => setMoreOpen(false)}
                        aria-label="Close menu"
                    />

                    <div
                        className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl"
                        style={{
                            paddingBottom: "max(1.25rem, env(safe-area-inset-bottom, 0px))",
                        }}
                    >
                        <div
                            className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200"
                            aria-hidden
                        />

                        <div className="mb-5 flex items-center gap-3">
                            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#5b3df5] to-[#8b6cff] text-lg font-bold text-white">
                                {initial}
                            </span>

                            <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold">{fullName}</p>
                                <p className="truncate text-sm text-slate-500">
                                    {formatRole(user.role)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setMoreOpen(false)}
                                aria-label="Close menu"
                                className={`grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 ${focusRing}`}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            {navigation.map((item) => {
                                const Icon = item.icon;
                                const active = isItemActive(item.href);
                                const isNotifications = item.href.endsWith("/notifications");

                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setMoreOpen(false)}
                                        aria-current={active ? "page" : undefined}
                                        className={`relative flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl p-3 text-center text-xs font-medium ${focusRing} ${active
                                            ? "bg-[#5b3df5] text-white"
                                            : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                                            }`}
                                    >
                                        <Icon size={22} />

                                        <span className="leading-tight">
                                            {item.name}
                                        </span>

                                        {isNotifications && unreadCount > 0 && (
                                            <span className="absolute right-2 top-2 min-w-[20px] rounded-full bg-[#d4f56a] px-1.5 text-[11px] font-semibold leading-5 text-[#14142b]">
                                                {unreadCount > 99 ? "99+" : unreadCount}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={handleSignOut}
                            disabled={signingOut}
                            className={`mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
                        >
                            <LogOut size={18} />
                            {signingOut ? "Signing out..." : "Sign out"}
                        </button>
                    </div>
                </div>
            )}

            {authError && (
                <div
                    role="alert"
                    className="fixed bottom-20 left-4 right-4 z-[60] rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700 shadow-lg min-[900px]:bottom-4 min-[900px]:left-auto min-[900px]:right-4 min-[900px]:max-w-md"
                >
                    {authError}
                </div>
            )}
        </div>
    );
}

export default function DashboardLayout({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <Suspense
            fallback={
                <div className="grid min-h-[100dvh] place-items-center bg-[#eceef6] text-sm text-slate-500">
                    Loading dashboard...
                </div>
            }
        >
            <DashboardContent>{children}</DashboardContent>
        </Suspense>
    );
}
