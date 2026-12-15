import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlayCircle, Settings, ShieldCheck, User } from 'lucide-react'
import { getAppSettings } from '../../services/settingsService'

export default function ProfileDropdown() {
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const settings = getAppSettings()

  const initials = settings.securityDisplay.adminDisplayName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'PR'

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [])

  const goTo = (path: string) => {
    setIsOpen(false)
    navigate(path)
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Open admin profile menu"
        aria-expanded={isOpen}
        className="ml-1 flex items-center gap-2.5 rounded-lg p-1.5 transition-colors hover:bg-surface-200"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-xs font-semibold text-primary-700">
          {initials}
        </div>
        <div className="hidden text-left sm:block">
          <p className="text-sm font-medium leading-none text-navy-800">
            {settings.securityDisplay.adminDisplayName}
          </p>
          <p className="mt-0.5 text-xs text-navy-400">
            {settings.securityDisplay.adminEmail}
          </p>
        </div>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-surface-300 bg-surface-50 py-2 shadow-modal">
          <div className="border-b border-surface-200 px-4 py-2.5">
            <p className="text-xs font-semibold text-navy-900">
              {settings.securityDisplay.adminDisplayName}
            </p>
            <p className="text-[11px] text-navy-500">
              {settings.securityDisplay.adminEmail}
            </p>
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-[10px] font-semibold text-primary-700">
              <ShieldCheck className="h-3 w-3" />
              Simulated Sandbox Mode
            </span>
          </div>

          <div className="py-1 text-xs">
            <button
              type="button"
              onClick={() => goTo('/settings#security')}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-navy-700 hover:bg-surface-100"
            >
              <User className="h-3.5 w-3.5 text-navy-400" />
              Profile & Session Settings
            </button>
            <button
              type="button"
              onClick={() => goTo('/settings')}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-navy-700 hover:bg-surface-100"
            >
              <Settings className="h-3.5 w-3.5 text-navy-400" />
              Application Settings
            </button>
            <button
              type="button"
              onClick={() => goTo('/simulator')}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-navy-700 hover:bg-surface-100"
            >
              <PlayCircle className="h-3.5 w-3.5 text-navy-400" />
              Payment Simulator
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
