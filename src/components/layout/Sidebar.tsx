import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  CreditCard,
  ArrowRightLeft,
  PlayCircle,
  RotateCcw,
  Server,
  GitBranch,
  Cpu,
  History,
  Zap,
  Activity,
  ShieldAlert,
  TrendingUp,
  BarChart3,
  Users,
  UserPlus,
  ClipboardCheck,
  Layers,
  Settings,
  ShieldCheck,
  AlertOctagon,
  SlidersHorizontal,
  Ban,
  Radar,
  Scale,
  FileSearch,
  AlertTriangle,
  FileSpreadsheet,
  ClipboardList,
  Landmark,
  Boxes,
  CalendarDays,
  Code2,
  KeyRound,
  Terminal,
  Webhook,
  BookOpen,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { cn } from '../../utils/cn'

interface SidebarProps {
  isOpen: boolean
  isCollapsed: boolean
  onClose: () => void
  onToggleCollapse: () => void
}

const navItems = [
  { label: 'Overview', path: '/overview', icon: LayoutDashboard },
  { label: 'Payments', path: '/payments', icon: CreditCard },
  { label: 'Payment Simulator', path: '/simulator', icon: PlayCircle },
  { label: 'Transactions', path: '/transactions', icon: ArrowRightLeft },
  { label: 'Refunds', path: '/refunds', icon: RotateCcw },
  { label: 'Gateway Management', path: '/gateways', icon: Server },
  { label: 'Intelligent Routing', path: '/routing', icon: GitBranch },
  { label: 'Routing Engine', path: '/routing/engine', icon: Cpu },
  { label: 'Routing Rules', path: '/routing/rules', icon: GitBranch },
  { label: 'Circuit Breakers', path: '/routing/circuit-breaker', icon: Zap },
  { label: 'Routing History', path: '/routing/history', icon: History },
  { label: 'Gateway Health', path: '/gateway-health', icon: Activity },
  { label: 'Failover', path: '/failover', icon: ShieldAlert },
  { label: 'Gateway Analytics', path: '/gateway-analytics', icon: TrendingUp },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Merchants', path: '/merchants', icon: Users },
  { label: 'Merchant Onboarding', path: '/merchants/onboarding', icon: UserPlus },
  { label: 'Verification Queue', path: '/merchants/verification', icon: ClipboardCheck },
  { label: 'Merchant Groups', path: '/merchants/groups', icon: Layers },
  { label: 'Risk & Fraud', path: '/risk', icon: ShieldCheck },
  { label: 'Fraud Alerts', path: '/risk/alerts', icon: AlertOctagon },
  { label: 'Risk Rules', path: '/risk/rules', icon: SlidersHorizontal },
  { label: 'Block/Allow Lists', path: '/risk/lists', icon: Ban },
  { label: 'Risk Simulator', path: '/risk/simulator', icon: Radar },
  { label: 'Reconciliation', path: '/reconciliation', icon: Scale },
  { label: 'Recon Records', path: '/reconciliation/records', icon: FileSearch },
  { label: 'Discrepancies', path: '/reconciliation/discrepancies', icon: AlertTriangle },
  { label: 'Financial Reports', path: '/reconciliation/reports', icon: FileSpreadsheet },
  { label: 'Recon Audit Logs', path: '/reconciliation/audit-logs', icon: ClipboardList },
  { label: 'Settlements', path: '/settlements', icon: Landmark },
  { label: 'Settlement Batches', path: '/settlements/batches', icon: Boxes },
  { label: 'Settlement Config', path: '/settlements/configuration', icon: SlidersHorizontal },
  { label: 'GW Settlement Analytics', path: '/settlements/gateway-analytics', icon: TrendingUp },
  { label: 'Settlement Calendar', path: '/settlements/calendar', icon: CalendarDays },
  { label: 'Developer Portal', path: '/developer', icon: Code2 },
  { label: 'API Keys', path: '/developer/api-keys', icon: KeyRound },
  { label: 'API Explorer', path: '/developer/api-explorer', icon: Terminal },
  { label: 'Webhooks', path: '/developer/webhooks', icon: Webhook },
  { label: 'API Docs', path: '/developer/documentation', icon: BookOpen },
  { label: 'Settings', path: '/settings', icon: Settings },
]

export default function Sidebar({
  isOpen,
  isCollapsed,
  onClose,
  onToggleCollapse,
}: SidebarProps) {
  const location = useLocation()

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-900/20 backdrop-blur-xs md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar: drawer on mobile, compact on tablet (md), full/collapsible on desktop (lg) */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 flex h-full flex-col border-r border-surface-300 bg-surface-50',
          'transition-all duration-300 ease-in-out',
          'w-64 md:w-[72px]',
          isCollapsed ? 'lg:w-[72px]' : 'lg:w-64',
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Logo area */}
        <div className="flex h-16 items-center justify-between border-b border-surface-300 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-600 shadow-xs">
              <span className="text-lg font-bold leading-none text-white">P</span>
            </div>
            <div
              className={cn(
                'flex flex-col transition-opacity duration-200',
                'md:hidden',
                !isCollapsed && 'lg:flex'
              )}
            >
              <span className="text-[15px] font-bold leading-tight text-navy-900">
                PayRoute
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-navy-400">
                Orchestration
              </span>
            </div>
          </div>

          {/* Mobile close button */}
          <button
            onClick={onClose}
            className="rounded-md p-1 text-navy-400 hover:bg-surface-200 hover:text-navy-700 md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {navItems.map(({ label, path, icon: Icon }) => {
            const isActive = (() => {
              if (path === '/overview') {
                return location.pathname === '/overview'
              }
              if (path === '/routing/rules') {
                return (
                  location.pathname === '/routing/rules' ||
                  location.pathname === '/routing-rules'
                )
              }
              if (path === '/routing') {
                return location.pathname === '/routing'
              }
              if (path === '/gateways') {
                return (
                  location.pathname === '/gateways' ||
                  location.pathname.startsWith('/gateways/')
                )
              }
              if (path === '/payments') {
                return (
                  location.pathname === '/payments' ||
                  location.pathname.startsWith('/payments/')
                )
              }
              if (path === '/merchants') {
                const subRoutes = [
                  '/merchants/onboarding',
                  '/merchants/verification',
                  '/merchants/groups',
                ]
                if (subRoutes.includes(location.pathname)) return false
                return (
                  location.pathname === '/merchants' ||
                  location.pathname.startsWith('/merchants/')
                )
              }
              return location.pathname === path
            })()

            return (
              <NavLink
                key={path}
                to={path}
                onClick={onClose}
                title={label}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                  'md:justify-center lg:justify-start',
                  isCollapsed && 'lg:justify-center',
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-navy-500 hover:bg-surface-200 hover:text-navy-800'
                )}
              >
                <Icon
                  className={cn(
                    'h-[18px] w-[18px] shrink-0',
                    isActive ? 'text-primary-600' : 'text-navy-400'
                  )}
                />
                <span
                  className={cn(
                    'truncate',
                    'md:hidden',
                    !isCollapsed && 'lg:inline'
                  )}
                >
                  {label}
                </span>
              </NavLink>
            )
          })}
        </nav>

        {/* Collapse toggle – desktop only */}
        <div className="hidden border-t border-surface-300 p-3 lg:block">
          <button
            onClick={onToggleCollapse}
            className="flex w-full items-center justify-center rounded-lg p-2 text-navy-400 transition-colors hover:bg-surface-200 hover:text-navy-700"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  )
}
