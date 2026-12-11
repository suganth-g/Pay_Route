import { Routes, Route, Navigate } from 'react-router-dom'
import Overview from '../pages/Overview'
import Payments from '../pages/Payments'
import PaymentDetails from '../pages/PaymentDetails'
import PaymentSimulator from '../pages/PaymentSimulator'
import Refunds from '../pages/Refunds'
import Transactions from '../pages/Transactions'
import Gateways from '../pages/Gateways'
import RoutingRules from '../pages/RoutingRules'
import Analytics from '../pages/Analytics'
import Merchants from '../pages/Merchants'
import SettingsPage from '../pages/SettingsPage'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Overview />} />
      <Route path="/payments" element={<Payments />} />
      <Route path="/payments/:paymentId" element={<PaymentDetails />} />
      <Route path="/simulator" element={<PaymentSimulator />} />
      <Route path="/transactions" element={<Transactions />} />
      <Route path="/refunds" element={<Refunds />} />
      <Route path="/gateways" element={<Gateways />} />
      <Route path="/routing-rules" element={<RoutingRules />} />
      <Route path="/analytics" element={<Analytics />} />
      <Route path="/merchants" element={<Merchants />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
