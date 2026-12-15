import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, Menu } from 'lucide-react'
import { getRouteMetadata } from '../../config/routeMetadata'
import GlobalSearch from './GlobalSearch'
import NotificationDropdown from './NotificationDropdown'
import ProfileDropdown from './ProfileDropdown'

interface TopNavProps {
  onMenuClick: () => void
}

export default function TopNav({ onMenuClick }: TopNavProps) {
  const location = useLocation()
  const meta = getRouteMetadata(location.pathname)

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-surface-300 bg-surface-50/90 px-4 backdrop-blur-md sm:px-6">
      {/* Left: mobile menu toggle + page title & breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-navy-400 transition-colors hover:bg-surface-200 hover:text-navy-700 md:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 flex-col">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 truncate text-xs text-navy-400"
          >
            {meta.breadcrumbs.map((crumb, idx) => {
              const isLast = idx === meta.breadcrumbs.length - 1
              return (
                <span key={`${crumb.label}-${idx}`} className="flex items-center gap-1.5">
                  {idx > 0 && <ChevronRight className="h-3 w-3 text-navy-300" />}
                  {crumb.path && !isLast ? (
                    <Link
                      to={crumb.path}
                      className="hover:text-navy-700 transition-colors"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={isLast ? 'font-medium text-navy-600' : ''}>
                      {crumb.label}
                    </span>
                  )}
                </span>
              )
            })}
          </nav>
          <h2 className="truncate text-base font-semibold leading-tight text-navy-900">
            {meta.title}
          </h2>
        </div>
      </div>

      {/* Right: global search, notification dropdown, profile dropdown */}
      <div className="flex items-center gap-2 sm:gap-3">
        <GlobalSearch />
        <NotificationDropdown />
        <ProfileDropdown />
      </div>
    </header>
  )
}
