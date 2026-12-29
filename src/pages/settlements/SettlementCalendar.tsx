import { useMemo, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import SettlementSubNav from '../../components/settlements/SettlementSubNav'
import {
  BatchStatusBadge,
  SettlementStatusBadge,
} from '../../components/financial/FinancialBadges'
import { getSettlements } from '../../services/settlementService'
import { getSettlementBatches } from '../../services/settlementBatchService'
import { formatCurrencyFromMinor } from '../../utils/currency'

const DAYS_IN_DEC_2026 = Array.from({ length: 31 }, (_, i) => {
  const day = String(i + 1).padStart(2, '0')
  return `2026-12-${day}`
})

export default function SettlementCalendar() {
  const settlements = useMemo(() => getSettlements(), [])
  const batches = useMemo(() => getSettlementBatches(), [])
  const [selectedDate, setSelectedDate] = useState('2026-12-26')

  const daySettlements = useMemo(
    () => settlements.filter((s) => s.scheduledDate === selectedDate),
    [settlements, selectedDate]
  )
  const dayBatches = useMemo(
    () => batches.filter((b) => b.scheduledDate === selectedDate),
    [batches, selectedDate]
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settlement Calendar"
        description="December 2026 interactive settlement schedule showing daily payouts, batch indicators, delays, and failures."
      />

      <SettlementSubNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900">
              <CalendarDays className="h-4 w-4 text-primary-600" />
              December 2026
            </h2>
            <div className="flex flex-wrap gap-3 text-[11px] text-navy-600">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-success-500" /> Completed
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-primary-500" /> Scheduled
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-warning-500" /> Delayed/Hold
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-danger-500" /> Failed
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-navy-400">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-2">
            {/* Dec 1, 2026 is Tuesday (offset 2) */}
            <div />
            <div />
            {DAYS_IN_DEC_2026.map((date) => {
              const items = settlements.filter((s) => s.scheduledDate === date)
              const hasBatch = batches.some((b) => b.scheduledDate === date)
              const isSelected = selectedDate === date
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  className={`flex min-h-[68px] flex-col items-start justify-between rounded-lg border p-2 text-left text-xs transition-colors ${
                    isSelected
                      ? 'border-primary-600 bg-primary-50'
                      : 'border-surface-200 bg-surface-50 hover:bg-surface-100'
                  }`}
                >
                  <span className="font-semibold text-navy-800">
                    {Number(date.slice(-2))}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {items.map((item) => (
                      <span
                        key={item.id}
                        className={`h-2 w-2 rounded-full ${
                          item.status === 'Completed'
                            ? 'bg-success-500'
                            : item.status === 'Failed'
                              ? 'bg-danger-500'
                              : item.status === 'Delayed' || item.status === 'On Hold'
                                ? 'bg-warning-500'
                                : 'bg-primary-500'
                        }`}
                        title={`${item.id}: ${item.status}`}
                      />
                    ))}
                    {hasBatch && (
                      <span
                        className="rounded bg-primary-100 px-1 text-[9px] font-bold text-primary-700"
                        title="Settlement batch scheduled"
                      >
                        B
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-bold text-navy-900">
            Schedule for {selectedDate}
          </h2>
          <p className="mt-0.5 text-xs text-navy-500">
            {daySettlements.length} settlement(s) · {dayBatches.length} batch(es)
          </p>

          <div className="mt-4 space-y-3 text-xs">
            {dayBatches.map((b) => (
              <div
                key={b.id}
                className="rounded-lg border border-primary-200 bg-primary-50/50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-primary-700">{b.id}</span>
                  <BatchStatusBadge status={b.status} />
                </div>
                <p className="mt-1 font-semibold text-navy-900">{b.name}</p>
                <p className="text-navy-600">
                  {formatCurrencyFromMinor(b.netTotalMinor, b.currency)} ({b.recordCount} txns)
                </p>
              </div>
            ))}

            {daySettlements.map((s) => (
              <div
                key={s.id}
                className="rounded-lg border border-surface-200 bg-surface-50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-navy-900">{s.id}</span>
                  <SettlementStatusBadge status={s.status} />
                </div>
                <p className="mt-1 font-medium text-navy-800">{s.merchantName}</p>
                <p className="text-navy-500">
                  {s.gateway} ·{' '}
                  <strong className="text-success-700">
                    {formatCurrencyFromMinor(s.netSettlementMinor, s.currency)}
                  </strong>
                </p>
              </div>
            ))}

            {daySettlements.length === 0 && dayBatches.length === 0 && (
              <p className="rounded-lg border border-dashed border-surface-300 p-6 text-center text-navy-500">
                No simulated settlements or batches scheduled for this date.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
