import type {
  ApiRequestLog,
  DevEnvironment,
  HttpMethod,
} from '../types/developer'
import { INITIAL_API_REQUEST_LOGS } from '../data/developerMockData'
import { safeReadArray, safeWriteJson } from '../utils/storageHelpers'

export const DEV_API_LOGS_KEY = 'payroute_dev_api_logs_v1'

export function getApiLogs(filters?: {
  search?: string
  method?: HttpMethod | 'ALL'
  statusGroup?: 'ALL' | '2xx' | '4xx' | '5xx'
  environment?: DevEnvironment | 'ALL'
  dateFrom?: string
  dateTo?: string
}): ApiRequestLog[] {
  const all = safeReadArray<ApiRequestLog>(
    DEV_API_LOGS_KEY,
    INITIAL_API_REQUEST_LOGS
  )
  if (!filters) return all

  const q = (filters.search ?? '').trim().toLowerCase()
  return all.filter((log) => {
    if (filters.method && filters.method !== 'ALL' && log.method !== filters.method) {
      return false
    }
    if (
      filters.environment &&
      filters.environment !== 'ALL' &&
      log.environment !== filters.environment
    ) {
      return false
    }
    if (filters.statusGroup === '2xx' && (log.status < 200 || log.status >= 300)) {
      return false
    }
    if (filters.statusGroup === '4xx' && (log.status < 400 || log.status >= 500)) {
      return false
    }
    if (filters.statusGroup === '5xx' && log.status < 500) {
      return false
    }
    const day = log.timestamp.slice(0, 10)
    if (filters.dateFrom && day < filters.dateFrom) return false
    if (filters.dateTo && day > filters.dateTo) return false
    if (q) {
      const hit =
        log.id.toLowerCase().includes(q) ||
        log.endpoint.toLowerCase().includes(q) ||
        log.merchantName.toLowerCase().includes(q) ||
        String(log.status).includes(q)
      if (!hit) return false
    }
    return true
  })
}

export function appendApiLog(
  input: Omit<ApiRequestLog, 'id' | 'timestamp' | 'isSimulated'>
): ApiRequestLog {
  const existing = getApiLogs()
  const entry: ApiRequestLog = {
    ...input,
    id: `req-sim-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toISOString(),
    isSimulated: true,
  }
  safeWriteJson(DEV_API_LOGS_KEY, [entry, ...existing].slice(0, 250))
  return entry
}

export function apiLogsToCsv(logs: ApiRequestLog[]): string {
  const header = [
    'Request ID',
    'Method',
    'Endpoint',
    'Merchant',
    'Environment',
    'Status',
    'Duration (ms)',
    'Timestamp',
  ]
  const rows = logs.map((l) => [
    l.id,
    l.method,
    `"${l.endpoint.replace(/"/g, '""')}"`,
    `"${l.merchantName.replace(/"/g, '""')}"`,
    l.environment,
    l.status,
    l.durationMs,
    l.timestamp,
  ])
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
}

export function resetApiLogsDemoData(): void {
  safeWriteJson(DEV_API_LOGS_KEY, [...INITIAL_API_REQUEST_LOGS])
}
