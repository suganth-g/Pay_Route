import { NavLink } from 'react-router-dom'

const SUB_LINKS = [
  { label: 'Overview & Simulator', path: '/routing' },
  { label: 'Routing Engine', path: '/routing/engine' },
  { label: 'Routing Rules', path: '/routing/rules' },
  { label: 'Gateway Performance', path: '/routing/performance' },
  { label: 'Failover Policy', path: '/routing/failover' },
  { label: 'Circuit Breakers', path: '/routing/circuit-breaker' },
  { label: 'Routing Analytics', path: '/routing/analytics' },
  { label: 'Interactive Simulator', path: '/routing/simulator' },
  { label: 'Routing History', path: '/routing/history' },
]

export default function RoutingSubNav() {
  return (
    <nav
      aria-label="Routing orchestration sub-navigation"
      className="flex flex-wrap gap-1.5 rounded-xl border border-surface-300 bg-surface-50 p-2"
    >
      {SUB_LINKS.map((item) => (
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
