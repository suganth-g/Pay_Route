import type { CurrencyCode, SimulationPaymentMethod } from '../types'
import { safeReadObject, safeWriteJson } from '../utils/storageHelpers'

export interface AppSettings {
  general: {
    appName: string
    appDescription: string
    timezone: string
    dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD'
    currencyDisplay: CurrencyCode
  }
  appearance: {
    theme: 'light' | 'dark'
    compactSidebar: boolean
    tableDensity: 'comfortable' | 'compact'
    showSimulatedBanner: boolean
  }
  notifications: {
    paymentSuccess: boolean
    paymentFailure: boolean
    gatewayFailure: boolean
    refundUpdates: boolean
    systemAlerts: boolean
  }
  paymentDisplay: {
    defaultCurrency: CurrencyCode
    defaultPaymentMethodFilter: 'ALL' | SimulationPaymentMethod
    transactionPageSize: 5 | 8 | 15
    defaultSortField: 'createdAt' | 'amountMinor' | 'status'
  }
  securityDisplay: {
    adminDisplayName: string
    adminEmail: string
    sessionTimeoutMinutes: 15 | 30 | 60
  }
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  general: {
    appName: 'PayRoute',
    appDescription: 'Intelligent Payment Orchestration Engine (Simulated)',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    currencyDisplay: 'INR',
  },
  appearance: {
    theme: 'light',
    compactSidebar: false,
    tableDensity: 'comfortable',
    showSimulatedBanner: true,
  },
  notifications: {
    paymentSuccess: true,
    paymentFailure: true,
    gatewayFailure: true,
    refundUpdates: true,
    systemAlerts: true,
  },
  paymentDisplay: {
    defaultCurrency: 'INR',
    defaultPaymentMethodFilter: 'ALL',
    transactionPageSize: 8,
    defaultSortField: 'createdAt',
  },
  securityDisplay: {
    adminDisplayName: 'Admin',
    adminEmail: 'admin@payroute.io',
    sessionTimeoutMinutes: 30,
  },
}

const SETTINGS_STORAGE_KEY = 'payroute_app_settings_v1'

export function getAppSettings(): AppSettings {
  const parsed = safeReadObject<AppSettings>(
    SETTINGS_STORAGE_KEY,
    DEFAULT_APP_SETTINGS
  )
  return {
    general: { ...DEFAULT_APP_SETTINGS.general, ...parsed.general },
    appearance: { ...DEFAULT_APP_SETTINGS.appearance, ...parsed.appearance },
    notifications: {
      ...DEFAULT_APP_SETTINGS.notifications,
      ...parsed.notifications,
    },
    paymentDisplay: {
      ...DEFAULT_APP_SETTINGS.paymentDisplay,
      ...parsed.paymentDisplay,
    },
    securityDisplay: {
      ...DEFAULT_APP_SETTINGS.securityDisplay,
      ...parsed.securityDisplay,
    },
  }
}

export function saveAppSettings(settings: AppSettings): void {
  safeWriteJson(SETTINGS_STORAGE_KEY, settings)
}

export function resetAppSettings(): AppSettings {
  saveAppSettings(DEFAULT_APP_SETTINGS)
  return DEFAULT_APP_SETTINGS
}
