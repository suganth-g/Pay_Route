import { useMemo, useState } from 'react'
import { Copy, Edit2, Plus, Power, Trash2 } from 'lucide-react'
import type { RoutingRule } from '../types'
import {
  createRoutingRule,
  deleteRoutingRule,
  duplicateRoutingRule,
  getRoutingRules,
  updateRoutingRule,
} from '../services/routingRulesEngine'
import { getGateways } from '../services/gatewayService'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import RoutingRuleModal from '../components/routing/RoutingRuleModal'
import RoutingSubNav from '../components/routing/RoutingSubNav'

export default function RoutingRules() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<RoutingRule | null>(null)

  const rules = useMemo(() => {
    void refreshTick
    return getRoutingRules()
  }, [refreshTick])

  const gateways = useMemo(() => getGateways(), [])

  const handleSaveRule = (
    data: Omit<RoutingRule, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    if (editingRule) {
      updateRoutingRule(editingRule.id, data)
    } else {
      createRoutingRule(data)
    }
    setIsModalOpen(false)
    setEditingRule(null)
    setRefreshTick((t) => t + 1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <PageHeader
          title="Routing Rules Management"
          description="Create, edit, prioritize, duplicate, enable, and disable custom payment routing rules with advanced conditions."
        />
        <button
          type="button"
          onClick={() => {
            setEditingRule(null)
            setIsModalOpen(true)
          }}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Create Rule
        </button>
      </div>

      <RoutingSubNav />

      <div className="space-y-3">
        {rules.map((rule: RoutingRule) => {
          const targetGw = gateways.find(
            (g) => g.id === rule.actions.targetGatewayId
          )
          return (
            <Card key={rule.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-surface-200 px-2 py-0.5 font-mono text-xs font-bold text-navy-800">
                      P{rule.priority}
                    </span>
                    <h3 className="text-sm font-semibold text-navy-900">
                      {rule.name}
                    </h3>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        rule.enabled
                          ? 'border-success-200 bg-success-50 text-success-700'
                          : 'border-surface-300 bg-surface-200 text-navy-600'
                      }`}
                    >
                      {rule.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-navy-600">{rule.description}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-navy-500">
                    <span>Currency: {rule.conditions.currency ?? 'ANY'}</span>
                    <span>·</span>
                    <span>Method: {rule.conditions.paymentMethod ?? 'ANY'}</span>
                    {rule.conditions.country && rule.conditions.country !== 'ANY' && (
                      <>
                        <span>·</span>
                        <span>Country: {rule.conditions.country}</span>
                      </>
                    )}
                    {rule.conditions.cardNetwork &&
                      rule.conditions.cardNetwork !== 'ANY' && (
                        <>
                          <span>·</span>
                          <span>Network: {rule.conditions.cardNetwork}</span>
                        </>
                      )}
                    {rule.conditions.merchantId &&
                      rule.conditions.merchantId !== 'ANY' && (
                        <>
                          <span>·</span>
                          <span>Merchant: {rule.conditions.merchantId}</span>
                        </>
                      )}
                    {(rule.conditions.minAmountMinor !== undefined ||
                      rule.conditions.maxAmountMinor !== undefined) && (
                      <>
                        <span>·</span>
                        <span>
                          Amount:{' '}
                          {rule.conditions.minAmountMinor !== undefined
                            ? rule.conditions.minAmountMinor / 100
                            : '0'}{' '}
                          –{' '}
                          {rule.conditions.maxAmountMinor !== undefined
                            ? rule.conditions.maxAmountMinor / 100
                            : '∞'}
                        </span>
                      </>
                    )}
                    <span>·</span>
                    <span>
                      Action:{' '}
                      {targetGw
                        ? `Target ${targetGw.name}`
                        : rule.actions.applyStrategy ?? 'Smart'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRule(rule)
                      setIsModalOpen(true)
                    }}
                    className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-100"
                    title="Edit Rule"
                    aria-label={`Edit ${rule.name}`}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateRoutingRule(rule.id, { enabled: !rule.enabled })
                      setRefreshTick((t) => t + 1)
                    }}
                    className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-100"
                    title={rule.enabled ? 'Disable Rule' : 'Enable Rule'}
                  >
                    <Power
                      className={`h-3.5 w-3.5 ${
                        rule.enabled ? 'text-success-600' : 'text-navy-400'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      duplicateRoutingRule(rule.id)
                      setRefreshTick((t) => t + 1)
                    }}
                    className="rounded-md border border-surface-300 p-1.5 text-navy-700 hover:bg-surface-100"
                    title="Duplicate Rule"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteRoutingRule(rule.id)
                      setRefreshTick((t) => t + 1)
                    }}
                    className="rounded-md border border-danger-200 p-1.5 text-danger-600 hover:bg-danger-50"
                    title="Delete Rule"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {isModalOpen && (
        <RoutingRuleModal
          initialRule={editingRule}
          gateways={gateways}
          onClose={() => {
            setIsModalOpen(false)
            setEditingRule(null)
          }}
          onSave={handleSaveRule}
        />
      )}
    </div>
  )
}
