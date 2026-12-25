import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  FileSearch,
  FileText,
  Menu,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Zap,
  BarChart3,
  BriefcaseBusiness,
  GraduationCap,
  ChevronRight,
} from "lucide-react";

const features = [
  {
    icon: FileSearch,
    title: "AI Resume Analysis",
    description:
      "Analyze your resume, identify skill gaps, and receive practical suggestions to improve your professional profile.",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: Target,
    title: "Smart Job Matching",
    description:
      "Discover relevant opportunities through intelligent matching based on your skills, experience, and education.",
    color: "bg-violet-50 text-violet-600",
  },
  {
    icon: BarChart3,
    title: "Career Insights",
    description:
      "Understand your strengths, track your progress, and make informed decisions about your career.",
    color: "bg-emerald-50 text-emerald-600",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your profile",
    description:
      "Register and build your professional profile with your skills, education, and experience.",
    icon: Users,
  },
  {
    number: "02",
    title: "Analyze your resume",
    description:
      "Upload your resume and let HireSense AI identify your strengths and improvement areas.",
    icon: FileText,
  },
  {
    number: "03",
    title: "Find your opportunity",
    description:
      "Explore matching jobs, apply to opportunities, and track your applications.",
    icon: BriefcaseBusiness,
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900">

      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-200">
              <BrainCircuit size={23} />
            </div>
            <div>
              <span className="block text-xl font-extrabold tracking-tight">
                HireSense<span className="text-blue-600"> AI</span>
              </span>
              <span className="text-[10px] font-medium tracking-[0.2em] text-slate-400">
                INTELLIGENT RECRUITMENT
              </span>
            </div>
          </a>

          <div className="hidden items-center gap-9 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="transition hover:text-blue-600">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-blue-600">
              How it works
            </a>
            <a href="#for-everyone" className="transition hover:text-blue-600">
              Who we serve
            </a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href="/login"
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Log in
            </a>
            <a
              href="/register"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700"
            >
              Get started <ArrowRight className="ml-1 inline" size={16} />
            </a>
          </div>

          <a
            href="/login"
            aria-label="Open login"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 md:hidden"
          >
            <Menu size={22} />
          </a>
        </nav>
      </header>


      <section className="relative">
        <div className="absolute -left-40 top-10 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl" />
        <div className="absolute -right-40 top-20 h-96 w-96 rounded-full bg-violet-100/70 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
              <Sparkles size={16} />
              AI-powered recruitment platform
            </div>

            <h1 className="max-w-2xl text-5xl font-extrabold leading-[1.12] tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">
              Smarter Hiring.
              <span className="block bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                Brighter Careers.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              Discover a smarter way to connect talent with opportunity.
              Analyze resumes, find relevant jobs, and simplify recruitment
              with HireSense AI.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <a
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-4 font-semibold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-1 hover:bg-blue-700"
              >
                Get started free <ArrowRight size={18} />
              </a>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-7 py-4 font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
              >
                Explore platform <ChevronRight size={18} />
              </a>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-emerald-500" />
                AI-powered insights
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-emerald-500" />
                Easy to use
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-emerald-500" />
                Role-based access
              </span>
            </div>
          </div>


          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-blue-100 to-violet-100 blur-2xl" />

            <div className="relative rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-200/80 sm:p-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div>
                  <p className="text-sm font-semibold text-slate-500">
                    Candidate overview
                  </p>
                  <h3 className="mt-1 text-xl font-bold">Your career dashboard</h3>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <GraduationCap size={25} />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-blue-50 p-4">
                  <div className="flex items-center justify-between">
                    <FileText className="text-blue-600" size={21} />
                    <span className="text-xs font-semibold text-blue-600">
                      Preview
                    </span>
                  </div>
                  <p className="mt-5 text-3xl font-extrabold text-slate-900">
                    AI
                  </p>
                  <p className="mt-1 text-sm text-slate-500">Resume insights</p>
                </div>

                <div className="rounded-2xl bg-violet-50 p-4">
                  <div className="flex items-center justify-between">
                    <Target className="text-violet-600" size={21} />
                    <span className="text-xs font-semibold text-violet-600">
                      Preview
                    </span>
                  </div>
                  <p className="mt-5 text-3xl font-extrabold text-slate-900">
                    Smart
                  </p>
                  <p className="mt-1 text-sm text-slate-500">Job matching</p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-100 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold">Resume analysis</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Understand your professional profile
                    </p>
                  </div>
                  <div className="rounded-full bg-emerald-50 p-2 text-emerald-600">
                    <ShieldCheck size={20} />
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  {[
                    ["Technical skills", "bg-blue-500", "85%"],
                    ["Experience", "bg-violet-500", "70%"],
                    ["Profile completeness", "bg-emerald-500", "90%"],
                  ].map(([label, color, width]) => (
                    <div key={label}>
                      <div className="mb-2 flex justify-between text-xs font-semibold text-slate-600">
                        <span>{label}</span>
                        <span>{width}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${color}`}
                          style={{ width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 p-4 text-white">
                <div className="rounded-xl bg-white/20 p-2">
                  <Zap size={22} />
                </div>
                <div>
                  <p className="font-bold">Your next opportunity starts here</p>
                  <p className="mt-1 text-xs text-blue-100">
                    Explore your career possibilities
                  </p>
                </div>
                <ArrowRight className="ml-auto shrink-0" size={20} />
              </div>
            </div>

            <div className="absolute -left-7 top-24 hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-xl sm:block">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                  <CheckCircle2 size={21} />
                </div>
                <div>
                  <p className="text-sm font-bold">Smart insights</p>
                  <p className="text-xs text-slate-500">AI-powered analysis</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      <section className="border-y border-slate-100 bg-slate-50/80">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-10 md:grid-cols-4 lg:px-8">
          {[
            ["01", "AI resume analysis"],
            ["02", "Intelligent matching"],
            ["03", "Recruitment tools"],
            ["04", "Career insights"],
          ].map(([number, label]) => (
            <div key={number} className="flex items-center gap-3">
              <span className="text-xl font-extrabold text-blue-600">
                {number}
              </span>
              <span className="text-sm font-semibold text-slate-700">
                {label}
              </span>
            </div>
          ))}
        </div>
      </section>


      <section id="features" className="mx-auto max-w-7xl px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
            Powerful features
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Everything you need to move forward
          </h2>
          <p className="mt-5 leading-7 text-slate-500">
            Technology that makes recruitment more intelligent and career
            development more accessible.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="group rounded-3xl border border-slate-200 bg-white p-8 transition duration-300 hover:-translate-y-2 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100/60"
              >
                <div className={`inline-flex rounded-2xl p-4 ${feature.color}`}>
                  <Icon size={28} />
                </div>
                <h3 className="mt-7 text-xl font-bold">{feature.title}</h3>
                <p className="mt-4 leading-7 text-slate-500">
                  {feature.description}
                </p>
                <a
                  href="/register"
                  className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-blue-600"
                >
                  Get started <ArrowRight size={16} />
                </a>
              </article>
            );
          })}
        </div>
      </section>


      <section id="how-it-works" className="bg-slate-950 py-24 text-white">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-[0.18em] text-blue-400">
              Simple process
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Your journey, made smarter
            </h2>
            <p className="mt-5 leading-7 text-slate-400">
              Three simple steps to make the most of intelligent recruitment.
            </p>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 transition hover:bg-white/[0.08]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-4xl font-extrabold text-blue-400/60">
                      {step.number}
                    </span>
                    <div className="rounded-2xl bg-blue-500/15 p-3 text-blue-400">
                      <Icon size={26} />
                    </div>
                  </div>
                  <h3 className="mt-8 text-xl font-bold">{step.title}</h3>
                  <p className="mt-4 leading-7 text-slate-400">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>


      <section id="for-everyone" className="mx-auto max-w-7xl px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
            Built for everyone
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            One platform. Two career journeys.
          </h2>
          <p className="mt-5 text-slate-500">
            Whether you are finding your next role or searching for great
            talent, HireSense AI brings the right tools together.
          </p>
        </div>

        <div className="mt-12 grid gap-7 md:grid-cols-2">
          <div className="rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-9">
            <div className="inline-flex rounded-2xl bg-blue-600 p-4 text-white">
              <GraduationCap size={30} />
            </div>
            <h3 className="mt-7 text-2xl font-bold">For candidates</h3>
            <p className="mt-3 leading-7 text-slate-600">
              Build your profile, analyze your resume, discover relevant jobs,
              and manage your applications in one place.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-600">
              {[
                "AI-powered resume feedback",
                "Personalized job recommendations",
                "Application tracking",
                "Skill assessment",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-blue-600" />
                  {item}
                </li>
              ))}
            </ul>
            <a
              href="/register"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
            >
              Join as candidate <ArrowRight size={17} />
            </a>
          </div>

          <div className="rounded-3xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-9">
            <div className="inline-flex rounded-2xl bg-violet-600 p-4 text-white">
              <BriefcaseBusiness size={30} />
            </div>
            <h3 className="mt-7 text-2xl font-bold">For recruiters</h3>
            <p className="mt-3 leading-7 text-slate-600">
              Publish job opportunities, review applications, manage
              candidates, and organize your recruitment workflow.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-600">
              {[
                "Job posting management",
                "Applicant management",
                "Candidate matching insights",
                "Application status tracking",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-violet-600" />
                  {item}
                </li>
              ))}
            </ul>
            <a
              href="/register"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-700"
            >
              Join as recruiter <ArrowRight size={17} />
            </a>
          </div>
        </div>
      </section>


      <section className="px-6 pb-24 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-gradient-to-r from-blue-700 via-blue-600 to-violet-700 px-8 py-16 text-center text-white sm:px-16">
          <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full border-[45px] border-white/10" />
          <div className="absolute -bottom-40 -left-20 h-80 w-80 rounded-full border-[45px] border-white/10" />
          <div className="relative">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <Sparkles size={29} />
            </div>
            <h2 className="mx-auto mt-7 max-w-2xl text-3xl font-extrabold sm:text-5xl">
              Ready to make your next move?
            </h2>
            <p className="mx-auto mt-5 max-w-xl leading-7 text-blue-100">
              Start exploring smarter recruitment and career opportunities
              with HireSense AI.
            </p>
            <a
              href="/register"
              className="mt-9 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 font-bold text-blue-700 shadow-xl transition hover:-translate-y-1 hover:bg-blue-50"
            >
              Create your account <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </section>


      <footer className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-6 py-10 md:flex-row md:items-center lg:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 p-2.5 text-white">
              <BrainCircuit size={22} />
            </div>
            <div>
              <p className="font-extrabold">
                HireSense<span className="text-blue-600"> AI</span>
              </p>
              <p className="text-xs text-slate-500">
                Smarter Hiring. Brighter Careers.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-slate-500">
            <a href="#features" className="hover:text-blue-600">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-blue-600">
              How it works
            </a>
            <a href="/login" className="hover:text-blue-600">
              Login
            </a>
            <a href="/register" className="hover:text-blue-600">
              Register
            </a>
          </div>

          <p className="text-sm text-slate-400">
            © 2026 HireSense AI. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
