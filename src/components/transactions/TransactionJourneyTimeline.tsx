import type { TransactionLifecycleEvent } from '../../types'
import { cn } from '../../utils/cn'
import { categoryDotStyles } from '../../utils/lifecycleHelpers'
import LifecycleStatusBadge from '../ui/LifecycleStatusBadge'

interface TransactionJourneyTimelineProps {
  events: TransactionLifecycleEvent[]
}

function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
}

export default function TransactionJourneyTimeline({
  events,
}: TransactionJourneyTimelineProps) {
  if (events.length === 0) {
    return (
      <p className="text-xs text-navy-500">
        No lifecycle journey events recorded for this simulated transaction.
      </p>
    )
  }

  return (
    <ol className="relative space-y-4 border-l-2 border-surface-300 pl-5">
      {events.map((event) => (
        <li key={event.id} className="relative">
          <span
            className={cn(
              'absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-surface-50',
              categoryDotStyles[event.category]
            )}
            aria-hidden="true"
          />
          <div className="rounded-lg border border-surface-200 bg-surface-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <LifecycleStatusBadge status={event.stage} />
              <span className="font-mono text-[11px] text-navy-500">
                +{event.durationMs} ms
              </span>
            </div>
            <p className="mt-1.5 text-xs text-navy-700">{event.description}</p>
            <p className="mt-1 font-mono text-[11px] text-navy-400">
              {formatTime(event.timestamp)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}
