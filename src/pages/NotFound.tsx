import { AlertCircle, ArrowLeft } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import Card from '../components/ui/Card'

export default function NotFound() {
  const location = useLocation()

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-50 text-danger-600">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-navy-900">
          404 – Page Not Found
        </h1>
        <p className="mt-2 text-xs text-navy-500">
          No PayRoute module exists at{' '}
          <span className="font-mono font-semibold text-navy-800">
            {location.pathname}
          </span>
          .
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/overview"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Overview
          </Link>
        </div>
      </Card>
    </div>
  )
}
