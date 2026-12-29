import type { ReconciliationStatus } from '../../types/reconciliation'
import type {
  DiscrepancySeverity,
  DiscrepancyStatus,
} from '../../types/discrepancy'
import type {
  SettlementBatchStatus,
  SettlementStatus,
} from '../../types/settlement'
import { cn } from '../../utils/cn'

const RECON_STYLES: Record<ReconciliationStatus, string> = {
  Matched: 'bg-success-50 text-success-700 border-success-100',
  'Partially Matched': 'bg-primary-50 text-primary-700 border-primary-200',
  Unmatched: 'bg-danger-50 text-danger-700 border-danger-100',
  Mismatch: 'bg-warning-50 text-warning-700 border-warning-100',
  Duplicate: 'bg-purple-50 text-purple-700 border-purple-100',
  'Under Review': 'bg-orange-50 text-orange-700 border-orange-200',
  Resolved: 'bg-surface-200 text-navy-700 border-surface-300',
}

const SEVERITY_STYLES: Record<DiscrepancySeverity, string> = {
  Low: 'bg-surface-200 text-navy-700 border-surface-300',
  Medium: 'bg-warning-50 text-warning-700 border-warning-100',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Critical: 'bg-danger-50 text-danger-700 border-danger-100',
}

const DISC_STATUS_STYLES: Record<DiscrepancyStatus, string> = {
  Open: 'bg-danger-50 text-danger-700 border-danger-100',
  Assigned: 'bg-primary-50 text-primary-700 border-primary-200',
  Investigating: 'bg-warning-50 text-warning-700 border-warning-100',
  Escalated: 'bg-purple-50 text-purple-700 border-purple-100',
  Resolved: 'bg-success-50 text-success-700 border-success-100',
  Closed: 'bg-surface-200 text-navy-600 border-surface-300',
}

const SETTLEMENT_STYLES: Record<SettlementStatus, string> = {
  Pending: 'bg-warning-50 text-warning-700 border-warning-100',
  Scheduled: 'bg-primary-50 text-primary-700 border-primary-200',
  Processing: 'bg-purple-50 text-purple-700 border-purple-100',
  Completed: 'bg-success-50 text-success-700 border-success-100',
  'On Hold': 'bg-orange-50 text-orange-700 border-orange-200',
  Delayed: 'bg-warning-100 text-warning-700 border-warning-200',
  Failed: 'bg-danger-50 text-danger-700 border-danger-100',
  Cancelled: 'bg-surface-200 text-navy-600 border-surface-300',
  Reversed: 'bg-danger-100 text-danger-700 border-danger-200',
}

const BATCH_STYLES: Record<SettlementBatchStatus, string> = {
  Draft: 'bg-surface-200 text-navy-700 border-surface-300',
  Validating: 'bg-primary-50 text-primary-700 border-primary-200',
  Ready: 'bg-primary-100 text-primary-700 border-primary-200',
  Processing: 'bg-purple-50 text-purple-700 border-purple-100',
  Completed: 'bg-success-50 text-success-700 border-success-100',
  'Partially Completed': 'bg-warning-50 text-warning-700 border-warning-100',
  Failed: 'bg-danger-50 text-danger-700 border-danger-100',
  Cancelled: 'bg-surface-200 text-navy-600 border-surface-300',
}

const baseBadge =
  'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap'

export function ReconStatusBadge({ status }: { status: ReconciliationStatus }) {
  return <span className={cn(baseBadge, RECON_STYLES[status])}>{status}</span>
}

export function SeverityBadge({ severity }: { severity: DiscrepancySeverity }) {
  return <span className={cn(baseBadge, SEVERITY_STYLES[severity])}>{severity}</span>
}

export function DiscrepancyStatusBadge({ status }: { status: DiscrepancyStatus }) {
  return <span className={cn(baseBadge, DISC_STATUS_STYLES[status])}>{status}</span>
}

export function SettlementStatusBadge({ status }: { status: SettlementStatus }) {
  return <span className={cn(baseBadge, SETTLEMENT_STYLES[status])}>{status}</span>
}

export function BatchStatusBadge({ status }: { status: SettlementBatchStatus }) {
  return <span className={cn(baseBadge, BATCH_STYLES[status])}>{status}</span>
}
