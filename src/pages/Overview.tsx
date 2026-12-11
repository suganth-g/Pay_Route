import { useEffect, useMemo, useRef, useState } from 'react'
import type { CustomDateRange, DateRangePreset, TransactionRecord } from '../types'
import { getOverviewDataset } from '../data/mockData'
import PageHeader from '../components/common/PageHeader'
import MetricCardComponent from '../components/ui/MetricCardComponent'
import DashboardFiltersBar from '../components/dashboard/DashboardFiltersBar'
import PaymentVolumeChart from '../components/dashboard/PaymentVolumeChart'
import PaymentStatusChart from '../components/dashboard/PaymentStatusChart'
import GatewayPerformanceSection from '../components/dashboard/GatewayPerformanceSection'
import RecentTransactionsTable from '../components/dashboard/RecentTransactionsTable'
import RecentActivityTimeline from '../components/dashboard/RecentActivityTimeline'
import TransactionDetailsModal from '../components/dashboard/TransactionDetailsModal'
import SimulatedActivitySection from '../components/dashboard/SimulatedActivitySection'

export default function Overview() {
  const [preset, setPreset] = useState<DateRangePreset>('7d')
  const [customRange, setCustomRange] = useState<CustomDateRange>({
    startDate: '2026-11-24',
    endDate: '2026-12-01',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [selectedTransaction, setSelectedTransaction] =
    useState<TransactionRecord | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  const triggerFilterTransition = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
    }
    setIsLoading(true)
    timerRef.current = window.setTimeout(() => {
      setIsLoading(false)
    }, 180)
  }

  const handlePresetChange = (nextPreset: DateRangePreset) => {
    setPreset(nextPreset)
    triggerFilterTransition()
  }

  const handleCustomRangeChange = (nextRange: CustomDateRange) => {
    setCustomRange(nextRange)
    triggerFilterTransition()
  }

  const dataset = useMemo(
    () => getOverviewDataset(preset, customRange),
    [preset, customRange]
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <PageHeader
          title="Overview Dashboard"
          description="Monitor simulated payment orchestration volume, gateway health, and transaction lifecycle events in INR."
        />
        <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
          Illustrative Mock Data · Simulated Gateways
        </span>
      </div>

      {/* Dashboard Filters */}
      <DashboardFiltersBar
        preset={preset}
        customRange={customRange}
        onPresetChange={handlePresetChange}
        onCustomRangeChange={handleCustomRangeChange}
      />

      {/* Five Summary Metric Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="h-32 animate-pulse rounded-xl bg-surface-200" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {dataset.metrics.map((metric) => (
            <MetricCardComponent key={metric.id} metric={metric} />
          ))}
        </div>
      )}

      {/* Charts Row: Payment Volume + Payment Status Breakdown */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <PaymentVolumeChart data={dataset.volumeSeries} isLoading={isLoading} />
        </div>
        <div>
          <PaymentStatusChart
            data={dataset.statusDistribution}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Gateway Performance Section (Gateway A, B, C) */}
      <GatewayPerformanceSection gateways={dataset.gateways} isLoading={isLoading} />

      {/* Bottom Row: Recent Transactions Table + Recent Activity Timeline */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentTransactionsTable
            transactions={dataset.transactions}
            isLoading={isLoading}
            onSelectTransaction={setSelectedTransaction}
          />
        </div>
        <div>
          <RecentActivityTimeline
            activities={dataset.activities}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Phase 4: Simulated Payment Activity */}
      <SimulatedActivitySection />

      {/* Transaction Details Modal */}
      <TransactionDetailsModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </div>
  )
}
