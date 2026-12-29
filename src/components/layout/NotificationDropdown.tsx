import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import { getTransactions } from '../../services/simulationService'
import { getRefunds } from '../../services/refundService'
import { getGateways } from '../../services/gatewayService'
import { getFailoverEvents } from '../../services/failoverEngine'
import { getMerchantNotifications } from '../../services/merchantAuditService'
import { getFinancialNotifications } from '../../services/reconciliationAuditService'
import { getAppSettings } from '../../services/settingsService'

interface NotificationItem {
  id: string
  type: 'failure' | 'gateway' | 'refund' | 'simulation'
  title: string
  description: string
  timestamp: string
  path: string
}

const READ_NOTIFICATIONS_KEY = 'payroute_read_notifications_v1'

function loadReadIds(): string[] {
  try {
    const raw = window.localStorage.getItem(READ_NOTIFICATIONS_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

function buildNotifications(): NotificationItem[] {
  const items: NotificationItem[] = []
  const prefs = getAppSettings().notifications

  if (prefs.systemAlerts) {
    for (const fn of getFinancialNotifications().slice(0, 4)) {
      items.push({
        id: fn.id,
        type:
          fn.severity === 'danger'
            ? 'failure'
            : fn.severity === 'warning'
              ? 'gateway'
              : 'simulation',
        title: fn.title,
        description: fn.description,
        timestamp: fn.timestamp,
        path: fn.path,
      })
    }

    for (const mn of getMerchantNotifications().slice(0, 4)) {
      items.push({
        id: mn.id,
        type: mn.eventType === 'REJECTED' || mn.eventType === 'SUSPENDED' ? 'failure' : 'simulation',
        title: mn.title,
        description: mn.description,
        timestamp: mn.timestamp,
        path: mn.path,
      })
    }
  }

  if (prefs.gatewayFailure) {
    for (const gw of getGateways()) {
      if (gw.status === 'Degraded' || gw.status === 'Failed') {
        items.push({
          id: `notif-gw-${gw.id}-${gw.status}`,
          type: 'gateway',
          title: `Simulated Gateway ${gw.status}: ${gw.name}`,
          description: `Success rate ${gw.successRate}% · Avg latency ${gw.avgLatencyMs} ms`,
          timestamp: gw.lastHealthCheck,
          path: `/gateways/${gw.id}`,
        })
      }
    }

    for (const ev of getFailoverEvents().slice(0, 2)) {
      items.push({
        id: `notif-fo-${ev.id}`,
        type: 'gateway',
        title: `Simulated Failover: ${ev.fromGateway} → ${ev.toGateway}`,
        description: ev.reason,
        timestamp: ev.timestamp,
        path: '/failover',
      })
    }
  }

  if (prefs.refundUpdates) {
    for (const r of getRefunds().slice(0, 2)) {
      items.push({
        id: `notif-rfd-${r.refundId}`,
        type: 'refund',
        title: `Simulated Refund ${r.status}: ${r.refundId}`,
        description: `${r.merchantName} · ${r.refundType} refund`,
        timestamp: r.createdAt,
        path: '/refunds',
      })
    }
  }

  for (const txn of getTransactions().slice(0, 4)) {
    const isFail =
      txn.status === 'Payment Failed' || txn.status === 'Payment Timeout'
    if (isFail && !prefs.paymentFailure) continue
    if (!isFail && !prefs.paymentSuccess) continue
    items.push({
      id: `notif-txn-${txn.id}`,
      type: isFail ? 'failure' : 'simulation',
      title: `${txn.status}: ${txn.id}`,
      description: `${txn.merchantName} via ${txn.gateway}`,
      timestamp: txn.createdAt,
      path: '/transactions',
    })
  }

  return items.slice(0, 10)
}

export default function NotificationDropdown() {
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [readIds, setReadIds] = useState<string[]>(() => loadReadIds())
  const containerRef = useRef<HTMLDivElement>(null)

  const notifications = buildNotifications()
  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length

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

  const persistRead = (next: string[]) => {
    setReadIds(next)
    try {
      window.localStorage.setItem(READ_NOTIFICATIONS_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage errors
    }
  }

  const handleMarkRead = (id: string) => {
    if (!readIds.includes(id)) {
      persistRead([...readIds, id])
    }
  }

  const handleMarkAllRead = () => {
    persistRead(notifications.map((n) => n.id))
  }

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'failure':
        return <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" />
      case 'gateway':
        return <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" />
      case 'refund':
        return <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
      default:
        return <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-600" />
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="relative rounded-lg p-2 text-navy-400 transition-colors hover:bg-surface-200 hover:text-navy-700"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-bold text-white ring-2 ring-surface-50">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-11 z-50 w-80 rounded-xl border border-surface-300 bg-surface-50 shadow-modal sm:w-96">
          <div className="flex items-center justify-between border-b border-surface-200 px-4 py-3">
            <div>
              <h3 className="text-xs font-semibold text-navy-900">
                Simulated Alerts & Events
              </h3>
              <p className="text-[11px] text-navy-500">
                {unreadCount} unread simulated notification{unreadCount === 1 ? '' : 's'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-600 hover:text-primary-700"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-navy-500">
              No simulated notifications available.
            </div>
          ) : (
            <ul className="max-h-80 divide-y divide-surface-200 overflow-y-auto">
              {notifications.map((n) => {
                const isRead = readIds.includes(n.id)
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        handleMarkRead(n.id)
                        setIsOpen(false)
                        navigate(n.path)
                      }}
                      className={`flex w-full items-start gap-2.5 px-4 py-3 text-left text-xs transition-colors hover:bg-surface-100 ${
                        isRead ? 'opacity-70' : 'bg-primary-50/30'
                      }`}
                    >
                      {getIcon(n.type)}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-semibold text-navy-900">
                            {n.title}
                          </p>
                          {!isRead && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-primary-600" />
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-navy-600">
                          {n.description}
                        </p>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
