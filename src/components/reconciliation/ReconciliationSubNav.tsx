import { NavLink } from 'react-router-dom'

const LINKS = [
  { label: 'Overview', path: '/reconciliation' },
  { label: 'Records', path: '/reconciliation/records' },
  { label: 'Discrepancies', path: '/reconciliation/discrepancies' },
  { label: 'Reports', path: '/reconciliation/reports' },
  { label: 'Audit Logs', path: '/reconciliation/audit-logs' },
]

export default function ReconciliationSubNav() {
  return (
    <nav
      aria-label="Reconciliation sub-navigation"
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
