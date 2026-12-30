import PageHeader from '../../components/common/PageHeader'
import Card from '../../components/ui/Card'
import DeveloperSubNav from '../../components/developer/DeveloperSubNav'
import { HttpStatusBadge } from '../../components/developer/DeveloperBadges'
import { API_ERROR_CATALOG } from '../../data/developerMockData'

export default function ApiErrorCatalog() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="API Error Catalog"
        description="Standardized error codes, causes, resolutions, and sample responses matching the simulated API Explorer."
      />

      <DeveloperSubNav />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {API_ERROR_CATALOG.map((err) => (
          <Card key={err.code} className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-navy-900">{err.code}</span>
              <HttpStatusBadge status={err.httpStatus} />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-600">
              {err.category}
            </p>
            <p className="text-navy-700">{err.description}</p>
            <p className="text-navy-500">
              <strong>Cause:</strong> {err.possibleCause}
            </p>
            <p className="text-navy-500">
              <strong>Resolution:</strong> {err.resolution}
            </p>
            <pre className="overflow-auto rounded-lg bg-navy-900 p-2.5 font-mono text-[10px] text-warning-100">
              {JSON.stringify(err.exampleResponse, null, 2)}
            </pre>
          </Card>
        ))}
      </div>
    </div>
  )
}
