import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  GitBranch,
  Info,
  Lock,
  Mail,
  Server,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { submitLoginPlaceholder } from '../services/authService'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validateForm = (): boolean => {
    let valid = true
    const trimmedEmail = email.trim()
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!trimmedEmail) {
      setEmailError('Email address is required.')
      valid = false
    } else if (!emailPattern.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.')
      valid = false
    } else {
      setEmailError(null)
    }

    if (!password) {
      setPasswordError('Password is required.')
      valid = false
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.')
      valid = false
    } else {
      setPasswordError(null)
    }

    return valid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatusNotice(null)

    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const response = await submitLoginPlaceholder({
        email: email.trim(),
        password,
      })
      setStatusNotice(response.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen min-h-[100dvh] w-full max-w-full flex-col overflow-x-hidden bg-[#F1F5F9] text-[#0F172A] md:grid md:grid-cols-12">
      {/* Left Brand & Dark Royal Blue Fintech Command Panel (Tablet & Desktop) */}
      <section
        aria-label="PayRoute brand introduction"
        className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#312E81] p-8 text-white md:col-span-6 md:flex lg:col-span-7 lg:p-12 xl:p-16"
      >
        {/* Subtle glowing ambient orbs */}
        <div
          aria-hidden="true"
          className="animate-login-float pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#38BDF8]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-login-float pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-[#818CF8]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-1/4 top-1/3 h-64 w-64 rounded-full bg-[#60A5FA]/15 blur-3xl"
        />

        {/* Subtle geometric grid pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94A3B8 1px, transparent 1px), linear-gradient(to bottom, #94A3B8 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Top Brand Logo */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#14B8A6] via-[#06B6D4] to-[#0EA5E9] shadow-lg shadow-[#06B6D4]/30 ring-1 ring-white/25">
            <span className="text-lg font-extrabold leading-none text-white">P</span>
          </div>
          <div>
            <span className="block text-xl font-bold tracking-tight text-white">
              PayRoute
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7DD3FC]">
              Intelligent Payment Orchestration
            </span>
          </div>
        </div>

        {/* Center Headline, Intro & Glassmorphic Routing Flow */}
        <div className="relative z-10 my-8 max-w-2xl space-y-7">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-sky-400/10 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-300" />
              Enterprise Payment Control Plane
            </span>

            <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-white lg:text-4xl xl:text-[42px]">
              Route Every Payment with{' '}
              <span className="bg-gradient-to-r from-[#38BDF8] via-[#60A5FA] to-[#A5B4FC] bg-clip-text text-transparent">
                Speed, Intelligence &amp; Zero Downtime
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-300 lg:text-[15px]">
              Orchestrate transactions across multiple payment gateways using live
              health scoring, cost optimization, smart failover, and granular
              merchant rules from one unified command console.
            </p>
          </div>

          {/* Glassmorphic 4-Node Payment Routing Diagram */}
          <div
            aria-hidden="true"
            className="rounded-2xl border border-white/12 bg-white/[0.04] p-5 shadow-2xl shadow-black/30 backdrop-blur-md"
          >
            <div className="mb-4 flex items-center justify-between text-[11px] font-medium">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Activity className="h-3.5 w-3.5 text-[#22D3EE]" />
                Live Orchestration Flow (Illustrative)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Multi-Gateway Active
              </span>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* 1. Payment Intent – Cyan */}
              <div className="flex items-center gap-3 rounded-xl border border-cyan-400/25 bg-[#0C2538]/90 px-3.5 py-3 shadow-md shadow-cyan-950/50">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#06B6D4] to-[#0284C7] text-white shadow-sm shadow-cyan-500/40">
                  <CreditCard className="h-4 w-4" />
                </div>
                <div>
                  <span className="block text-[9px] font-semibold uppercase tracking-widest text-cyan-300">
                    Inbound
                  </span>
                  <p className="text-xs font-bold text-white">Payment Intent</p>
                </div>
              </div>

              {/* Animated Connector 1 */}
              <svg
                className="hidden h-5 w-8 shrink-0 lg:block"
                viewBox="0 0 32 20"
                fill="none"
              >
                <path
                  d="M2 10H30"
                  stroke="#22D3EE"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="animate-route-flow"
                />
              </svg>

              {/* 2. Smart Routing Engine – Teal */}
              <div className="flex items-center gap-3 rounded-xl border border-teal-400/35 bg-[#0B2E34]/90 px-3.5 py-3 shadow-md shadow-teal-950/50 ring-1 ring-teal-400/20">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#14B8A6] to-[#0D9488] text-white shadow-sm shadow-teal-500/40">
                  <GitBranch className="h-4 w-4" />
                </div>
                <div>
                  <span className="block text-[9px] font-semibold uppercase tracking-widest text-teal-300">
                    Engine
                  </span>
                  <p className="text-xs font-bold text-white">Smart Routing</p>
                </div>
              </div>

              {/* Animated Branching Connectors */}
              <svg
                className="hidden h-16 w-8 shrink-0 lg:block"
                viewBox="0 0 32 64"
                fill="none"
              >
                <path
                  d="M2 32C16 32 16 14 30 14"
                  stroke="#34D399"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="animate-route-flow"
                />
                <path
                  d="M2 32C16 32 16 50 30 50"
                  stroke="#FBBF24"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="animate-route-flow"
                />
              </svg>

              {/* 3. Primary (Emerald) & 4. Backup (Amber) */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <div className="flex items-center gap-2.5 rounded-xl border border-emerald-400/30 bg-[#0A2C27]/90 px-3 py-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white shadow-sm shadow-emerald-500/30">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-white">
                      Primary Gateway
                    </p>
                    <p className="text-[10px] font-medium text-emerald-300">
                      Active · 99.98%
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/30 bg-[#2A2315]/85 px-3 py-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white shadow-sm shadow-amber-500/30">
                    <Server className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-white">
                      Backup Gateway
                    </p>
                    <p className="text-[10px] font-medium text-amber-300">
                      Standby · Ready
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mini Trust / Metric Highlights */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Availability
              </div>
              <p className="mt-1 text-base font-bold text-white">99.98%</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <Zap className="h-3.5 w-3.5 text-cyan-400" />
                Avg Latency
              </div>
              <p className="mt-1 text-base font-bold text-white">&lt; 180 ms</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <GitBranch className="h-3.5 w-3.5 text-teal-400" />
                Strategies
              </div>
              <p className="mt-1 text-base font-bold text-white">6 Engines</p>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <p className="relative z-10 text-xs text-blue-200/70">
          PayRoute Orchestration UI · Frontend Sandbox Ready for Spring Boot Auth
        </p>
      </section>

      {/* Right Login Card Section */}
      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#F8FAFC] via-[#EFF6FF] to-[#DBEAFE]/60 p-4 sm:p-8 md:col-span-6 lg:col-span-5 lg:p-12">
        {/* Subtle corner glow on light side */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#3B82F6]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#1D4ED8]/10 blur-3xl"
        />

        <div className="animate-login-fade relative z-10 w-full max-w-[440px] space-y-5">
          {/* Mobile-only Brand Header */}
          <div className="flex items-center justify-center gap-3 md:hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#38BDF8] shadow-md shadow-blue-500/25">
              <span className="text-base font-extrabold leading-none text-white">
                P
              </span>
            </div>
            <div>
              <span className="block text-lg font-bold leading-tight text-[#0F172A]">
                PayRoute
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                Intelligent Payment Orchestration
              </span>
            </div>
          </div>

          {/* Login Card */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-[0_24px_60px_-15px_rgba(30,58,138,0.18)] backdrop-blur-sm">
            {/* Top Multi-Tone Blue Gradient Accent Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#38BDF8]" />

            <div className="p-7 sm:p-9">
              <div className="mb-7 space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Secure Admin Portal
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
                  Welcome Back
                </h2>
                <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
                  Sign in to access your PayRoute orchestration workspace.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* Email Field */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2563EB]" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (emailError) setEmailError(null)
                      }}
                      placeholder="name@company.com"
                      aria-invalid={Boolean(emailError)}
                      aria-describedby={emailError ? 'login-email-error' : undefined}
                      className={`h-11 w-full rounded-xl border bg-[#F8FAFC] pl-10 pr-3.5 text-sm text-[#0F172A] placeholder-slate-400 outline-none transition-all duration-200 focus:bg-white focus:ring-4 ${
                        emailError
                          ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-100'
                          : 'border-slate-200 hover:border-slate-300 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                      }`}
                    />
                  </div>
                  {emailError && (
                    <p
                      id="login-email-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {emailError}
                    </p>
                  )}
                </div>

                {/* Password Field */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1D4ED8]" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        if (passwordError) setPasswordError(null)
                      }}
                      placeholder="Enter your password"
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={
                        passwordError ? 'login-password-error' : undefined
                      }
                      className={`h-11 w-full rounded-xl border bg-[#F8FAFC] pl-10 pr-11 text-sm text-[#0F172A] placeholder-slate-400 outline-none transition-all duration-200 focus:bg-white focus:ring-4 ${
                        passwordError
                          ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-100'
                          : 'border-slate-200 hover:border-slate-300 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-blue-50 hover:text-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {passwordError && (
                    <p
                      id="login-password-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {passwordError}
                    </p>
                  )}
                </div>

                {/* Placeholder Submission Feedback */}
                {statusNotice && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900"
                  >
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                    <span>{statusNotice}</span>
                  </div>
                )}

                {/* Gradient Sign In Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0F172A] via-[#1D4ED8] to-[#2563EB] px-4 text-sm font-semibold text-white shadow-lg shadow-blue-700/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/30 focus:outline-none focus:ring-4 focus:ring-blue-500/30 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>{isSubmitting ? 'Submitting...' : 'Sign In'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Sandbox Dashboard Link */}
              <div className="mt-6 border-t border-slate-200 pt-4 text-center">
                <Link
                  to="/overview"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] transition-colors hover:text-[#2563EB]"
                >
                  Open Sandbox Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
