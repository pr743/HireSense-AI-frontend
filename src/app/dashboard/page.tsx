import Link from "next/link";
import {
    FileText,
    UserRound,
    Bell,
    ArrowRight,
    Sparkles,
    BriefcaseBusiness,
    Target,
    CheckCircle2,
} from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";

const display = Bricolage_Grotesque({
    subsets: ["latin"],
    weight: ["600", "700", "800"],
});

const workspaceItems = [
    {
        title: "My Resume",
        description:
            "Upload your resume and review your AI-powered analysis, skills and experience.",
        href: "/dashboard/resume",
        action: "Open Resume",
        icon: FileText,
        iconStyle: "bg-violet-50 text-violet-600",
    },
    {
        title: "My Profile",
        description:
            "Keep your personal information and professional details up to date.",
        href: "/dashboard/profile",
        action: "View Profile",
        icon: UserRound,
        iconStyle: "bg-indigo-50 text-indigo-600",
    },
    {
        title: "Notifications",
        description:
            "Stay informed about application updates and important account activity.",
        href: "/dashboard/notifications",
        action: "View Notifications",
        icon: Bell,
        iconStyle: "bg-amber-50 text-amber-600",
    },
];

const gettingStarted = [
    {
        title: "Complete your profile",
        description: "Add your personal and professional information.",
    },
    {
        title: "Upload your resume",
        description: "Let HireSense AI analyze your professional experience.",
    },
    {
        title: "Explore opportunities",
        description: "Discover jobs that match your skills and interests.",
    },
    {
        title: "Track your progress",
        description: "Follow your applications and stay updated.",
    },
];

export default function DashboardPage() {
    return (
        <div className="mx-auto max-w-7xl space-y-8">


            <section className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-violet-600" />
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                        Candidate Workspace
                    </p>
                </div>

                <h2
                    className={`${display.className} text-3xl font-bold tracking-tight text-[#17172b] sm:text-4xl`}
                >
                    Welcome to HireSense AI
                </h2>

                <p className="max-w-2xl text-sm leading-7 text-slate-500 sm:text-base">
                    Your career journey starts here. Manage your resume,
                    discover opportunities and track your application progress
                    from one place.
                </p>
            </section>


            <section className="relative isolate overflow-hidden rounded-3xl bg-[#17172b] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-9 lg:p-11">

                <div className="pointer-events-none absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full bg-violet-600/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-32 right-1/4 -z-10 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />

                <div className="relative max-w-2xl">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold tracking-wide text-[#d4f56a]">
                        <Sparkles size={15} />
                        YOUR CAREER, POWERED BY AI
                    </div>

                    <h2
                        className={`${display.className} mt-6 text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl`}
                    >
                        Make your next career move{" "}
                        <span className="text-[#d4f56a]">
                            smarter.
                        </span>
                    </h2>

                    <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                        Upload your resume and let HireSense AI analyze your
                        skills, experience and education to help you discover
                        better career opportunities.
                    </p>

                    <Link
                        href="/dashboard/resume"
                        className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#d4f56a] px-5 py-3 text-sm font-bold text-[#17172b] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#e0ff80] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d4f56a]"
                    >
                        <FileText size={18} />
                        Analyze My Resume
                        <ArrowRight size={17} />
                    </Link>
                </div>

                <div className="pointer-events-none absolute bottom-8 right-10 hidden h-36 w-36 items-center justify-center rounded-[2rem] border border-white/10 bg-white/5 lg:flex">
                    <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-[#d4f56a] text-[#17172b] shadow-xl">
                        <BrainCircuitIcon />
                    </div>
                </div>
            </section>


            <section>
                <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div>
                        <h2
                            className={`${display.className} text-2xl font-bold text-[#17172b]`}
                        >
                            Your Workspace
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Everything you need to manage your career.
                        </p>
                    </div>

                    <span className="text-xs font-medium text-slate-400">
                        Quick access
                    </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {workspaceItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.title}
                                href={item.href}
                                className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg hover:shadow-violet-900/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                            >
                                <div className="flex items-center justify-between">
                                    <div
                                        className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.iconStyle}`}
                                    >
                                        <Icon size={23} />
                                    </div>

                                    <ArrowRight
                                        size={19}
                                        className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-violet-600"
                                    />
                                </div>

                                <h3
                                    className={`${display.className} mt-5 text-lg font-bold text-[#17172b]`}
                                >
                                    {item.title}
                                </h3>

                                <p className="mt-2 flex-1 text-sm leading-6 text-slate-500">
                                    {item.description}
                                </p>

                                <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-violet-600">
                                    {item.action}
                                    <ArrowRight size={16} />
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </section>


            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2
                            className={`${display.className} text-2xl font-bold text-[#17172b]`}
                        >
                            Getting Started
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Four simple steps to get the most out of HireSense AI.
                        </p>
                    </div>

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d4f56a]/30 text-[#17172b]">
                        <Target size={22} />
                    </div>
                </div>

                <div className="mt-7 grid gap-6 sm:grid-cols-2">
                    {gettingStarted.map((item, index) => (
                        <div
                            key={item.title}
                            className="flex items-start gap-4"
                        >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-sm font-bold text-violet-700">
                                {String(index + 1).padStart(2, "0")}
                            </div>

                            <div className="min-w-0">
                                <h3 className="flex items-center gap-2 text-sm font-bold text-[#17172b]">
                                    {item.title}
                                    <CheckCircle2
                                        size={15}
                                        className="shrink-0 text-emerald-500"
                                    />
                                </h3>

                                <p className="mt-1 text-sm leading-6 text-slate-500">
                                    {item.description}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>


            <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-violet-100 bg-violet-50/70 p-6 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm">
                        <BriefcaseBusiness size={21} />
                    </div>

                    <div>
                        <h3 className="font-bold text-[#17172b]">
                            Ready for your next opportunity?
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-slate-600">
                            Explore available jobs and find a role that fits your skills.
                        </p>
                    </div>
                </div>

                <Link
                    href="/dashboard/jobs"
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                >
                    Explore Jobs
                    <ArrowRight size={16} />
                </Link>
            </section>

        </div>
    );
}

function BrainCircuitIcon() {
    return <Sparkles size={42} strokeWidth={1.7} />;
}








