import { useCallback, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import DashboardLayout from './components/layout/DashboardLayout'
import AppRoutes from './routes/AppRoutes'
import Login from './pages/Login'
import SplashScreen from './pages/SplashScreen'

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [showSplash, setShowSplash] = useState(
    () => location.pathname === '/' || location.pathname === '/login'
  )

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false)
    if (location.pathname === '/') {
      navigate('/login', { replace: true })
    }
  }, [location.pathname, navigate])

  if (showSplash) {
    return <SplashScreen onComplete={handleSplashComplete} />
  }

  if (location.pathname === '/' || location.pathname === '/login') {
    return <Login />
  }

  return (
    <DashboardLayout>
      <AppRoutes />
    </DashboardLayout>
  )
}

export default App
