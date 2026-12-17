import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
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
    <div className="relative flex min-h-screen min-h-[100dvh] w-full max-w-full flex-col overflow-x-hidden bg-[#F8FAFC] text-[#172554] md:grid md:grid-cols-12">
      {/* Subtle decorative background orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="animate-login-float absolute -left-24 -top-24 hidden h-80 w-80 rounded-full bg-[#4F46E5]/10 blur-3xl md:block" />
        <div className="animate-login-float absolute bottom-0 right-0 hidden h-96 w-96 rounded-full bg-[#7C3AED]/10 blur-3xl md:block" />
        <div className="absolute left-1/2 top-1/3 hidden h-64 w-64 rounded-full bg-[#06B6D4]/8 blur-3xl lg:block" />
      </div>

      {/* Left Brand & Colourful Payment Routing Section (Tablet & Desktop) */}
      <section
        aria-label="PayRoute brand introduction"
        className="relative z-10 hidden flex-col justify-between border-r border-[#E2E8F0] bg-gradient-to-br from-white via-[#EEF2FF]/65 to-[#F5F3FF]/80 p-8 md:col-span-5 md:flex lg:col-span-6 lg:p-12 xl:p-16"
      >
        {/* Subtle minimal dot grid pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'radial-gradient(#CBD5E1 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Top Logo */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] shadow-md shadow-[#4F46E5]/25">
            <span className="text-lg font-bold leading-none text-white">P</span>
          </div>
          <div>
            <span className="block text-lg font-bold leading-tight text-[#172554]">
              PayRoute
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Intelligent Payment Orchestration
            </span>
          </div>
        </div>

        {/* Center Intro + Colourful Payment-Routing Illustration */}
        <div className="relative my-8 max-w-xl space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4F46E5]/25 bg-white/90 px-3 py-1 text-xs font-semibold text-[#4F46E5] shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-[#7C3AED]" />
              Enterprise Payment Control Plane
            </span>

            <h1 className="text-2xl font-bold leading-snug tracking-tight text-[#172554] lg:text-3xl xl:text-[34px]">
              <span className="text-[#4F46E5]">Intelligent Payment</span>{' '}
              Orchestration for{' '}
              <span className="text-[#7C3AED]">Modern Fintech Teams</span>
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-[#64748B]">
              Route every transaction across multiple gateways using real-time
              availability, latency, cost, and rule-based failover from one
              unified orchestration console.
            </p>
          </div>

          {/* 4-Node Colourful Payment-Routing Illustration */}
          <div
            aria-hidden="true"
            className="rounded-2xl border border-[#E2E8F0] bg-white/90 p-5 shadow-[0_14px_35px_-12px_rgba(79,70,229,0.12)] backdrop-blur-xs"
          >
            <div className="mb-3 flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
              <span>Live Orchestration Flow (Illustrative)</span>
              <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                Multi-Gateway Ready
              </span>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* 1. Payment Intent – Blue */}
              <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/75 px-3.5 py-2.5 shadow-xs ring-1 ring-blue-500/10">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
                  <CreditCard className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-700">
                      Inbound
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#172554]">
                    Payment Intent
                  </p>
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
                  stroke="#4F46E5"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="animate-route-flow"
                />
              </svg>

              {/* 2. Smart Routing Engine – Violet */}
              <div className="flex items-center gap-2.5 rounded-xl border border-violet-200 bg-violet-50/80 px-3.5 py-2.5 shadow-xs ring-1 ring-[#7C3AED]/15">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#7C3AED] text-white">
                  <GitBranch className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#7C3AED]" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7C3AED]">
                      Engine
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#172554]">
                    Smart Routing
                  </p>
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
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="animate-route-flow"
                />
                <path
                  d="M2 32C16 32 16 50 30 50"
                  stroke="#06B6D4"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="animate-route-flow"
                />
              </svg>

              {/* 3. Primary Gateway (Green) & 4. Backup Gateway (Cyan) */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 shadow-xs ring-1 ring-[#10B981]/15">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#10B981] text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#172554]">
                      Primary Gateway
                    </p>
                    <p className="text-[10px] font-medium text-emerald-700">
                      Active · Healthy
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-cyan-200 bg-cyan-50/80 px-3 py-2 shadow-xs ring-1 ring-[#06B6D4]/15">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#06B6D4] text-white">
                    <Server className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#172554]">
                      Backup Gateway
                    </p>
                    <p className="text-[10px] font-medium text-cyan-700">
                      Failover Standby
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <p className="relative text-xs text-[#64748B]">
          PayRoute Orchestration UI · Frontend Sandbox Ready for Spring Boot Auth
        </p>
      </section>

      {/* Right Login Card Section */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center p-4 sm:p-8 md:col-span-7 lg:col-span-6 lg:p-12">
        <div className="animate-login-fade w-full max-w-md space-y-5">
          {/* Mobile-only Brand Header */}
          <div className="flex items-center justify-center gap-2.5 md:hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] shadow-sm shadow-[#4F46E5]/25">
              <span className="text-base font-bold leading-none text-white">P</span>
            </div>
            <div>
              <span className="block text-base font-bold leading-tight text-[#172554]">
                PayRoute
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Intelligent Payment Orchestration
              </span>
            </div>
          </div>

          {/* Login Card */}
          <div className="overflow-hidden rounded-[22px] border border-[#E2E8F0] bg-white shadow-[0_20px_50px_-15px_rgba(79,70,229,0.16)]">
            {/* Top Gradient Accent Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#06B6D4]" />

            <div className="p-6 sm:p-8">
              <div className="mb-6">
                <h2 className="text-xl font-bold tracking-tight text-[#172554] sm:text-2xl">
                  Welcome Back
                </h2>
                <p className="mt-1 text-xs text-[#64748B] sm:text-sm">
                  Sign in to access your PayRoute orchestration workspace.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* Email Field */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-semibold text-[#172554]"
                  >
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F46E5]" />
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
                      className={`h-11 w-full rounded-xl border bg-[#F8FAFC]/60 pl-10 pr-3.5 text-sm text-[#172554] placeholder-[#64748B]/70 outline-none transition-all duration-200 focus:bg-white focus:ring-4 ${
                        emailError
                          ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-100'
                          : 'border-[#E2E8F0] focus:border-[#4F46E5] focus:ring-[#4F46E5]/12'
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
                    className="mb-1.5 block text-xs font-semibold text-[#172554]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C3AED]" />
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
                      className={`h-11 w-full rounded-xl border bg-[#F8FAFC]/60 pl-10 pr-11 text-sm text-[#172554] placeholder-[#64748B]/70 outline-none transition-all duration-200 focus:bg-white focus:ring-4 ${
                        passwordError
                          ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-100'
                          : 'border-[#E2E8F0] focus:border-[#4F46E5] focus:ring-[#4F46E5]/12'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/25"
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
                    className="flex items-start gap-2 rounded-xl border border-[#4F46E5]/20 bg-[#EEF2FF] p-3 text-xs text-[#3730A3]"
                  >
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
                    <span>{statusNotice}</span>
                  </div>
                )}

                {/* Gradient Sign In Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] px-4 text-sm font-semibold text-white shadow-md shadow-[#4F46E5]/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#4F46E5]/30 focus:outline-none focus:ring-4 focus:ring-[#4F46E5]/25 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>{isSubmitting ? 'Submitting...' : 'Sign In'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Sandbox Dashboard Link */}
              <div className="mt-6 border-t border-[#E2E8F0] pt-4 text-center">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] transition-colors hover:text-[#7C3AED]"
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
