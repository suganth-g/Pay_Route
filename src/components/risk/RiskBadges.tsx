import type {
  FraudAlertStatus,
  RiskDecision,
  RiskLevel,
} from '../../types/riskFraud'
import { cn } from '../../utils/cn'

const LEVEL_STYLES: Record<RiskLevel, string> = {
  LOW: 'bg-success-50 text-success-700 border-success-100',
  MEDIUM: 'bg-warning-50 text-warning-700 border-warning-100',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  CRITICAL: 'bg-danger-50 text-danger-700 border-danger-100',
}

const DECISION_STYLES: Record<RiskDecision, string> = {
  ALLOW: 'bg-success-50 text-success-700 border-success-100',
  CHALLENGE: 'bg-warning-50 text-warning-700 border-warning-100',
  REVIEW: 'bg-primary-50 text-primary-700 border-primary-200',
  BLOCK: 'bg-danger-50 text-danger-700 border-danger-100',
}

const ALERT_STATUS_STYLES: Record<FraudAlertStatus, string> = {
  OPEN: 'bg-danger-50 text-danger-700 border-danger-100',
  INVESTIGATING: 'bg-warning-50 text-warning-700 border-warning-100',
  APPROVED: 'bg-success-50 text-success-700 border-success-100',
  CONFIRMED_FRAUD: 'bg-danger-100 text-danger-700 border-danger-200',
  DISMISSED: 'bg-surface-200 text-navy-600 border-surface-300',
}

export function RiskLevelBadge({ level }: { level: RiskLevel }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide',
        LEVEL_STYLES[level]
      )}
    >
      {level}
    </span>
  )
}

export function RiskDecisionBadge({ decision }: { decision: RiskDecision }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide',
        DECISION_STYLES[decision]
      )}
    >
      {decision}
    </span>
  )
}

export function AlertStatusBadge({ status }: { status: FraudAlertStatus }) {
  const label = status.replace(/_/g, ' ')
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide',
        ALERT_STATUS_STYLES[status]
      )}
    >
      {label}
    </span>
  )
}
