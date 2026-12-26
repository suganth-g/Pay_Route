import { NavLink } from 'react-router-dom'

const RISK_SUB_LINKS = [
  { label: 'Risk Overview', path: '/risk' },
  { label: 'Fraud Alerts', path: '/risk/alerts' },
  { label: 'Risk Rules', path: '/risk/rules' },
  { label: 'Blocklist & Allowlist', path: '/risk/lists' },
  { label: 'Risk Simulator', path: '/risk/simulator' },
]

export default function RiskSubNav() {
  return (
    <nav
      aria-label="Risk and fraud management sub-navigation"
      className="flex flex-wrap gap-1.5 rounded-xl border border-surface-300 bg-surface-50 p-2"
    >
      {RISK_SUB_LINKS.map((item) => (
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
