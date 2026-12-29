import { useEffect, useRef } from 'react'

interface SplashScreenProps {
  onComplete: () => void
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const onCompleteRef = useRef(onComplete)
  const completedRef = useRef(false)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const finish = () => {
    if (completedRef.current) return
    completedRef.current = true
    onCompleteRef.current()
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (completedRef.current) return
      completedRef.current = true
      onCompleteRef.current()
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div
      aria-label="Loading Pay Route"
      onClick={finish}
      className="relative flex min-h-screen min-h-[100dvh] w-full cursor-pointer items-center justify-center overflow-hidden bg-black select-none"
    >
      {/* Brighter small grid lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148, 163, 184, 0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.55) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative flex flex-col items-center gap-16">
        <div className="animate-splash-logo relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="animate-splash-ring absolute h-44 w-44 rounded-[44px] bg-blue-500/25 blur-2xl sm:h-52 sm:w-52"
          />
          <div
            aria-hidden="true"
            className="animate-splash-ring absolute h-36 w-36 rounded-[40px] border border-blue-400/35 sm:h-44 sm:w-44 sm:rounded-[46px]"
          />
          <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-[34px] bg-gradient-to-br from-[#0F172A] via-[#1D4ED8] to-[#06B6D4] p-[2px] shadow-2xl shadow-blue-500/40 sm:h-40 sm:w-40 sm:rounded-[40px]">
            <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[32px] bg-gradient-to-br from-[#0B1220] via-[#172554] to-[#1E3A8A] sm:rounded-[38px]">
              <div
                aria-hidden="true"
                className="animate-splash-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              />
              <span className="relative flex items-baseline font-black leading-none tracking-[-0.08em] select-none">
                <span className="text-5xl text-white sm:text-6xl">P</span>
                <span className="bg-gradient-to-b from-[#38BDF8] to-[#60A5FA] bg-clip-text text-5xl text-transparent sm:text-6xl">
                  R
                </span>
              </span>
              <span
                aria-hidden="true"
                className="absolute bottom-5 h-[3px] w-10 rounded-full bg-gradient-to-r from-[#38BDF8] to-transparent sm:bottom-6 sm:w-12"
              />
            </div>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Loading"
          className="relative h-1.5 w-44 overflow-hidden rounded-full bg-white/15 sm:w-52"
        >
          <div className="animate-splash-progress relative h-full overflow-hidden rounded-full bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#38BDF8]">
            <div
              aria-hidden="true"
              className="animate-splash-shimmer absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
