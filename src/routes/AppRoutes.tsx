import { Routes, Route, Navigate } from 'react-router-dom'
import Overview from '../pages/Overview'
import Payments from '../pages/Payments'
import PaymentDetails from '../pages/PaymentDetails'
import PaymentSimulator from '../pages/PaymentSimulator'
import Refunds from '../pages/Refunds'
import Transactions from '../pages/Transactions'
import Gateways from '../pages/Gateways'
import GatewayDetails from '../pages/GatewayDetails'
import GatewayHealth from '../pages/GatewayHealth'
import GatewayAnalytics from '../pages/GatewayAnalytics'
import GatewayPerformanceIntelligence from '../pages/GatewayPerformanceIntelligence'
import IntelligentRouting from '../pages/IntelligentRouting'
import Login from '../pages/Login'
import CircuitBreakerManagement from '../pages/CircuitBreakerManagement'
import FailoverManagement from '../pages/FailoverManagement'
import RoutingAnalytics from '../pages/RoutingAnalytics'
import RoutingEngineConfig from '../pages/RoutingEngineConfig'
import RoutingHistory from '../pages/RoutingHistory'
import RoutingRules from '../pages/RoutingRules'
import Analytics from '../pages/Analytics'
import Merchants from '../pages/Merchants'
import RiskDashboard from '../pages/RiskDashboard'
import FraudAlerts from '../pages/FraudAlerts'
import RiskRules from '../pages/RiskRules'
import RiskLists from '../pages/RiskLists'
import RiskSimulator from '../pages/RiskSimulator'
import ReconciliationDashboard from '../pages/reconciliation/ReconciliationDashboard'
import ReconciliationRecords from '../pages/reconciliation/ReconciliationRecords'
import DiscrepancyManagement from '../pages/reconciliation/DiscrepancyManagement'
import FinancialReports from '../pages/reconciliation/FinancialReports'
import ReconciliationAuditLogs from '../pages/reconciliation/ReconciliationAuditLogs'
import SettlementsDashboard from '../pages/settlements/SettlementsDashboard'
import SettlementBatches from '../pages/settlements/SettlementBatches'
import MerchantSettlementConfigPage from '../pages/settlements/MerchantSettlementConfig'
import GatewaySettlementAnalytics from '../pages/settlements/GatewaySettlementAnalytics'
import SettlementCalendar from '../pages/settlements/SettlementCalendar'
import DeveloperDashboard from '../pages/developer/DeveloperDashboard'
import ApiKeyManagement from '../pages/developer/ApiKeyManagement'
import ApiExplorer from '../pages/developer/ApiExplorer'
import WebhookManagement from '../pages/developer/WebhookManagement'
import WebhookEvents from '../pages/developer/WebhookEvents'
import WebhookDeliveries from '../pages/developer/WebhookDeliveries'
import WebhookSecurity from '../pages/developer/WebhookSecurity'
import ApiLogs from '../pages/developer/ApiLogs'
import RateLimits from '../pages/developer/RateLimits'
import ApiDocumentation from '../pages/developer/ApiDocumentation'
import SdkExamples from '../pages/developer/SdkExamples'
import ApiErrorCatalog from '../pages/developer/ApiErrorCatalog'
import DeveloperSettingsPage from '../pages/developer/DeveloperSettings'
import DeveloperAuditLogs from '../pages/developer/DeveloperAuditLogs'
import MerchantAnalytics from '../pages/MerchantAnalytics'
import MerchantAuditLogs from '../pages/MerchantAuditLogs'
import MerchantDetails from '../pages/MerchantDetails'
import MerchantGroups from '../pages/MerchantGroups'
import MerchantOnboarding from '../pages/MerchantOnboarding'
import MerchantVerification from '../pages/MerchantVerification'
import NotFound from '../pages/NotFound'
import SettingsPage from '../pages/SettingsPage'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/overview" element={<Overview />} />
      <Route path="/login" element={<Login />} />
      <Route path="/payments" element={<Payments />} />
      <Route path="/payments/:paymentId" element={<PaymentDetails />} />
      <Route path="/simulator" element={<PaymentSimulator />} />
      <Route path="/transactions" element={<Transactions />} />
      <Route path="/refunds" element={<Refunds />} />
      <Route path="/gateways" element={<Gateways />} />
      <Route path="/gateways/:id" element={<GatewayDetails />} />
      <Route path="/routing" element={<IntelligentRouting />} />
      <Route path="/routing/engine" element={<RoutingEngineConfig />} />
      <Route path="/routing/rules" element={<RoutingRules />} />
      <Route path="/routing/performance" element={<GatewayPerformanceIntelligence />} />
      <Route path="/routing/failover" element={<FailoverManagement />} />
      <Route path="/routing/circuit-breaker" element={<CircuitBreakerManagement />} />
      <Route path="/routing/analytics" element={<RoutingAnalytics />} />
      <Route path="/routing/simulator" element={<IntelligentRouting />} />
      <Route path="/routing/history" element={<RoutingHistory />} />
      <Route path="/routing-rules" element={<Navigate to="/routing/rules" replace />} />
      <Route path="/gateway-health" element={<GatewayHealth />} />
      <Route path="/failover" element={<FailoverManagement />} />
      <Route path="/gateway-analytics" element={<GatewayAnalytics />} />
      <Route path="/analytics" element={<Analytics />} />
      <Route path="/merchants" element={<Merchants />} />
      <Route path="/merchants/onboarding" element={<MerchantOnboarding />} />
      <Route path="/merchants/verification" element={<MerchantVerification />} />
      <Route path="/merchants/groups" element={<MerchantGroups />} />
      <Route path="/merchants/analytics" element={<MerchantAnalytics />} />
      <Route path="/merchants/audit-logs" element={<MerchantAuditLogs />} />
      <Route path="/merchants/:merchantId" element={<MerchantDetails />} />
      <Route path="/risk" element={<RiskDashboard />} />
      <Route path="/risk/alerts" element={<FraudAlerts />} />
      <Route path="/risk/rules" element={<RiskRules />} />
      <Route path="/risk/lists" element={<RiskLists />} />
      <Route path="/risk/simulator" element={<RiskSimulator />} />
      <Route path="/reconciliation" element={<ReconciliationDashboard />} />
      <Route path="/reconciliation/records" element={<ReconciliationRecords />} />
      <Route path="/reconciliation/discrepancies" element={<DiscrepancyManagement />} />
      <Route path="/reconciliation/reports" element={<FinancialReports />} />
      <Route path="/reconciliation/audit-logs" element={<ReconciliationAuditLogs />} />
      <Route path="/settlements" element={<SettlementsDashboard />} />
      <Route path="/settlements/batches" element={<SettlementBatches />} />
      <Route path="/settlements/configuration" element={<MerchantSettlementConfigPage />} />
      <Route path="/settlements/gateway-analytics" element={<GatewaySettlementAnalytics />} />
      <Route path="/settlements/calendar" element={<SettlementCalendar />} />
      <Route path="/developer" element={<DeveloperDashboard />} />
      <Route path="/developer/api-keys" element={<ApiKeyManagement />} />
      <Route path="/developer/api-explorer" element={<ApiExplorer />} />
      <Route path="/developer/webhooks" element={<WebhookManagement />} />
      <Route path="/developer/webhook-events" element={<WebhookEvents />} />
      <Route path="/developer/webhook-deliveries" element={<WebhookDeliveries />} />
      <Route path="/developer/webhook-security" element={<WebhookSecurity />} />
      <Route path="/developer/api-logs" element={<ApiLogs />} />
      <Route path="/developer/rate-limits" element={<RateLimits />} />
      <Route path="/developer/documentation" element={<ApiDocumentation />} />
      <Route path="/developer/sdks" element={<SdkExamples />} />
      <Route path="/developer/errors" element={<ApiErrorCatalog />} />
      <Route path="/developer/settings" element={<DeveloperSettingsPage />} />
      <Route path="/developer/audit-logs" element={<DeveloperAuditLogs />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
