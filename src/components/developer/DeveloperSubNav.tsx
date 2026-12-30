import { NavLink } from 'react-router-dom'

const DEV_LINKS = [
  { label: 'Overview', path: '/developer' },
  { label: 'API Keys', path: '/developer/api-keys' },
  { label: 'API Explorer', path: '/developer/api-explorer' },
  { label: 'Webhooks', path: '/developer/webhooks' },
  { label: 'Events', path: '/developer/webhook-events' },
  { label: 'Deliveries', path: '/developer/webhook-deliveries' },
  { label: 'Security', path: '/developer/webhook-security' },
  { label: 'API Logs', path: '/developer/api-logs' },
  { label: 'Rate Limits', path: '/developer/rate-limits' },
  { label: 'Docs', path: '/developer/documentation' },
  { label: 'SDKs', path: '/developer/sdks' },
  { label: 'Errors', path: '/developer/errors' },
  { label: 'Settings', path: '/developer/settings' },
  { label: 'Audit Logs', path: '/developer/audit-logs' },
]

export default function DeveloperSubNav() {
  return (
    <nav
      aria-label="Developer portal sub-navigation"
      className="flex flex-wrap gap-1.5 rounded-xl border border-surface-300 bg-surface-50 p-2"
    >
      {DEV_LINKS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end
          className={({ isActive }) =>
            `rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isActive
                ? 'bg-primary-600 text-white'
                : 'text-navy-600 hover:bg-surface-100 hover:text-navy-900'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
