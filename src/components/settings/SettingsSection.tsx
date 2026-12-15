import type { ReactNode } from 'react'
import Card from '../ui/Card'

interface SettingsSectionProps {
  id?: string
  title: string
  description: string
  children: ReactNode
}

export default function SettingsSection({
  id,
  title,
  description,
  children,
}: SettingsSectionProps) {
  return (
    <div id={id}>
      <Card className="p-6">
        <div className="mb-4 border-b border-surface-200 pb-3">
          <h2 className="text-sm font-semibold text-navy-900">{title}</h2>
          <p className="mt-0.5 text-xs text-navy-500">{description}</p>
        </div>
        <div className="space-y-4">{children}</div>
      </Card>
    </div>
  )
}
