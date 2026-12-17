import { useLocation } from 'react-router-dom'
import DashboardLayout from './components/layout/DashboardLayout'
import AppRoutes from './routes/AppRoutes'
import Login from './pages/Login'

function App() {
  const location = useLocation()

  if (location.pathname === '/login') {
    return <Login />
  }

  return (
    <DashboardLayout>
      <AppRoutes />
    </DashboardLayout>
  )
}

export default App
