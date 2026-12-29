import { useMemo, useRef, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../../components/ui/Toast'
import ReconciliationSubNav from '../../components/reconciliation/ReconciliationSubNav'
import type { FinancialReportType } from '../../types/reconciliation'
import {
  generateFinancialReport,
  REPORT_CATALOG,
  reportToCsv,
} from '../../services/financialReportService'
import { DEMO_GATEWAYS, DEMO_MERCHANTS } from '../../data/reconciliationMockData'
import { triggerFileDownload } from '../../utils/downloadHelpers'

export default function FinancialReports() {
  const [reportType, setReportType] = useState<FinancialReportType>('daily_reconciliation')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [merchantId, setMerchantId] = useState('ALL')
  const [gateway, setGateway] = useState('ALL')
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastSeqRef = useRef(0)

  const addToast = (message: string, variant: ToastMessage['variant'] = 'info') => {
    toastSeqRef.current += 1
    const id = toastSeqRef.current
    setToasts((prev) => [...prev, { id, message, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const report = useMemo(
    () =>
      generateFinancialReport(reportType, {
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        merchantId,
        gateway,
      }),
    [reportType, dateFrom, dateTo, merchantId, gateway]
  )

  const handleExportCsv = () => {
    const audited = generateFinancialReport(
      reportType,
      { dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, merchantId, gateway },
      true
    )
    triggerFileDownload(
      reportToCsv(audited),
      `payroute-${reportType}.csv`,
      'text/csv;charset=utf-8'
    )
    addToast(`Exported ${audited.title} (CSV).`, 'success')
  }

  const handleExportJson = () => {
    const audited = generateFinancialReport(
      reportType,
      { dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, merchantId, gateway },
      true
    )
    triggerFileDownload(
      JSON.stringify(audited, null, 2),
      `payroute-${reportType}.json`,
      'application/json'
    )
    addToast(`Exported ${audited.title} (JSON).`, 'success')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Reporting & Exports"
        description="Preview and export simulated reconciliation, settlement, discrepancy, fee, and refund adjustment reports."
      />

      <ReconciliationSubNav />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {REPORT_CATALOG.map((item) => (
          <button
            key={item.type}
            type="button"
            onClick={() => setReportType(item.type)}
            className={`rounded-xl border p-4 text-left transition-colors ${
              reportType === item.type
                ? 'border-primary-500 bg-primary-50'
                : 'border-surface-300 bg-surface-50 hover:bg-surface-100'
            }`}
          >
            <p className="text-xs font-bold text-navy-900">{item.label}</p>
            <p className="mt-1 text-[11px] text-navy-500">{item.description}</p>
          </button>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Date From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Date To</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Merchant</span>
              <select
                value={merchantId}
                onChange={(e) => setMerchantId(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs"
              >
                <option value="ALL">All Merchants</option>
                {DEMO_MERCHANTS.map((m) => (
                  <option key={m.merchantId} value={m.merchantId}>{m.merchantName}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Gateway</span>
              <select
                value={gateway}
                onChange={(e) => setGateway(e.target.value)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-2.5 py-2 text-xs"
              >
                <option value="ALL">All Gateways</option>
                {DEMO_GATEWAYS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-100"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs font-semibold text-navy-700 hover:bg-surface-100"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-navy-900">{report.title}</h2>
            <p className="text-xs text-navy-500">
              {report.rows.length} row(s) matching active filters · Simulated data only
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                {report.columns.map((col) => (
                  <th key={col} className="pb-2.5 pr-4 font-semibold">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {report.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-surface-100/60">
                  {row.map((cell, ci) => (
                    <td key={ci} className="py-2.5 pr-4 text-navy-800">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              {report.rows.length === 0 && (
                <tr>
                  <td
                    colSpan={report.columns.length}
                    className="py-8 text-center text-navy-500"
                  >
                    No records match the selected date range and filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
