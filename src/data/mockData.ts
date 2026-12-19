import type {
  CustomDateRange,
  DateRangePreset,
  MetricCard,
  OverviewDataset,
  StatusDistributionItem,
} from '../types'
import { formatInrFromPaise } from '../utils/currency'

function buildEmptyMetrics(): MetricCard[] {
  return [
    {
      id: 'total-payments',
      title: 'Total Payments',
      value: '0',
      change: '0%',
      changeType: 'neutral',
      comparisonLabel: 'no records yet',
      icon: 'CreditCard',
    },
    {
      id: 'successful-payments',
      title: 'Successful Payments',
      value: '0',
      change: '0%',
      changeType: 'neutral',
      comparisonLabel: 'no records yet',
      icon: 'CheckCircle2',
    },
    {
      id: 'failed-payments',
      title: 'Failed Payments',
      value: '0',
      change: '0%',
      changeType: 'neutral',
      comparisonLabel: 'no records yet',
      icon: 'XCircle',
    },
    {
      id: 'total-volume',
      title: 'Total Volume',
      value: formatInrFromPaise(0),
      change: '0%',
      changeType: 'neutral',
      comparisonLabel: 'no records yet',
      icon: 'IndianRupee',
    },
    {
      id: 'success-rate',
      title: 'Success Rate',
      value: '0.0%',
      change: '0%',
      changeType: 'neutral',
      comparisonLabel: 'no records yet',
      icon: 'TrendingUp',
    },
  ]
}

function buildEmptyStatusDistribution(): StatusDistributionItem[] {
  return [
    { status: 'success', label: 'Successful', count: 0, color: '#10b981' },
    { status: 'failed', label: 'Failed', count: 0, color: '#ef4444' },
    { status: 'pending', label: 'Pending', count: 0, color: '#f59e0b' },
    { status: 'unknown', label: 'Unknown', count: 0, color: '#ea580c' },
  ]
}

export function getOverviewDataset(
  _preset: DateRangePreset,
  _customRange?: CustomDateRange
): OverviewDataset {
  return {
    metrics: buildEmptyMetrics(),
    volumeSeries: [],
    statusDistribution: buildEmptyStatusDistribution(),
    gateways: [],
    transactions: [],
    activities: [],
  }
}
