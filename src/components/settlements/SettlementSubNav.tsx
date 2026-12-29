import { NavLink } from 'react-router-dom'

const LINKS = [
  { label: 'Settlements', path: '/settlements' },
  { label: 'Batches', path: '/settlements/batches' },
  { label: 'Configuration', path: '/settlements/configuration' },
  { label: 'Gateway Analytics', path: '/settlements/gateway-analytics' },
  { label: 'Calendar', path: '/settlements/calendar' },
]

export default function SettlementSubNav() {
  return (
    <nav
      aria-label="Settlement management sub-navigation"
      className="flex flex-wrap gap-1.5 rounded-xl border border-surface-300 bg-surface-50 p-2"
    >
      {LINKS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end
          className={({ isActive }) =>
            `rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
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
