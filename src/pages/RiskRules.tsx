import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/ui/Card'
import ToastContainer, { type ToastMessage } from '../components/ui/Toast'
import RiskSubNav from '../components/risk/RiskSubNav'
import { RiskDecisionBadge } from '../components/risk/RiskBadges'
import type {
  RiskDecision,
  RiskRule,
  RiskRuleCategory,
  RiskRuleField,
  RiskRuleOperator,
} from '../types/riskFraud'
import {
  createRiskRule,
  deleteRiskRule,
  getRiskRules,
  toggleRiskRule,
} from '../services/riskRulesService'

const CATEGORIES: RiskRuleCategory[] = [
  'Amount',
  'Velocity',
  'Geography',
  'Device',
  'Method',
  'Merchant',
]

const FIELDS: RiskRuleField[] = [
  'amountMinor',
  'velocityCount1h',
  'velocityAmount1h',
  'paymentMethod',
  'currency',
  'country',
  'merchantId',
  'isNewDevice',
  'geoMismatch',
]

const OPERATORS: RiskRuleOperator[] = ['gte', 'gt', 'lte', 'lt', 'eq', 'neq', 'in']
const ACTIONS: RiskDecision[] = ['ALLOW', 'CHALLENGE', 'REVIEW', 'BLOCK']

export default function RiskRules() {
  const [rules, setRules] = useState<RiskRule[]>(() => getRiskRules())
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<RiskRuleCategory>('Amount')
  const [priority, setPriority] = useState(10)
  const [scoreImpact, setScoreImpact] = useState(25)
  const [action, setAction] = useState<RiskDecision>('REVIEW')
  const [field, setField] = useState<RiskRuleField>('amountMinor')
  const [operator, setOperator] = useState<RiskRuleOperator>('gte')
  const [value, setValue] = useState('1000000')
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const addToast = (message: string, variant: ToastMessage['variant'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev, { id, message, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const res = createRiskRule({
      name,
      description,
      category,
      enabled: true,
      priority: Number(priority),
      scoreImpact: Number(scoreImpact),
      action,
      conditions: [{ field, operator, value }],
    })
    if (!res.success) {
      addToast(res.error ?? 'Could not create risk rule.', 'warning')
      return
    }
    setRules(getRiskRules())
    setName('')
    setDescription('')
    addToast(`Risk rule "${res.rule?.name}" created.`, 'success')
  }

  const handleToggle = (id: string) => {
    const updated = toggleRiskRule(id)
    if (!updated) return
    setRules(getRiskRules())
    addToast(
      `Rule "${updated.name}" ${updated.enabled ? 'enabled' : 'disabled'}.`,
      'info'
    )
  }

  const handleDelete = (rule: RiskRule) => {
    if (!deleteRiskRule(rule.id)) return
    setRules(getRiskRules())
    addToast(`Deleted rule "${rule.name}".`, 'info')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk Rules Engine"
        description="Configure priority-ordered fraud detection rules, score impacts, and enforcement actions."
      />

      <RiskSubNav />

      {/* Create Rule Form */}
      <Card>
        <h2 className="mb-4 text-sm font-semibold text-navy-900">
          Create Risk Rule
        </h2>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Rule Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. High-Risk Country Check"
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RiskRuleCategory)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Priority</span>
              <input
                type="number"
                min={1}
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">
                Score Impact (+1 to +100)
              </span>
              <input
                type="number"
                min={1}
                max={100}
                value={scoreImpact}
                onChange={(e) => setScoreImpact(Number(e.target.value))}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Condition Field</span>
              <select
                value={field}
                onChange={(e) => setField(e.target.value as RiskRuleField)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              >
                {FIELDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Operator</span>
              <select
                value={operator}
                onChange={(e) => setOperator(e.target.value as RiskRuleOperator)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              >
                {OPERATORS.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Value</span>
              <input
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="e.g. 1500000 or true or RU,NG"
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-navy-600">Action</span>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as RiskDecision)}
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              >
                {ACTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <label className="min-w-[240px] flex-1 space-y-1 text-xs">
              <span className="font-medium text-navy-600">Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain when this rule should trigger..."
                className="w-full rounded-lg border border-surface-300 bg-surface-50 px-3 py-2 text-xs text-navy-900 focus:border-primary-500 focus:outline-none"
              />
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
            >
              <Plus className="h-4 w-4" />
              Add Rule
            </button>
          </div>
        </form>
      </Card>

      {/* Rules List */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-navy-900">
            Configured Rules ({rules.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-surface-200 text-navy-500">
                <th className="pb-2.5 pr-4 font-semibold">Priority</th>
                <th className="pb-2.5 pr-4 font-semibold">Rule</th>
                <th className="pb-2.5 pr-4 font-semibold">Category</th>
                <th className="pb-2.5 pr-4 font-semibold">Condition</th>
                <th className="pb-2.5 pr-4 font-semibold">Impact</th>
                <th className="pb-2.5 pr-4 font-semibold">Action</th>
                <th className="pb-2.5 pr-4 font-semibold">Hits</th>
                <th className="pb-2.5 pr-4 font-semibold">Status</th>
                <th className="pb-2.5 font-semibold">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-surface-100/70">
                  <td className="py-3 pr-4 font-semibold text-navy-900">
                    #{rule.priority}
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-navy-900">{rule.name}</p>
                    <p className="max-w-xs truncate text-[11px] text-navy-500">
                      {rule.description}
                    </p>
                  </td>
                  <td className="py-3 pr-4 text-navy-700">{rule.category}</td>
                  <td className="py-3 pr-4 font-mono text-[11px] text-navy-600">
                    {rule.conditions
                      .map((c) => `${c.field} ${c.operator} ${c.value}`)
                      .join(' AND ')}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-navy-900">
                    +{rule.scoreImpact}
                  </td>
                  <td className="py-3 pr-4">
                    <RiskDecisionBadge decision={rule.action} />
                  </td>
                  <td className="py-3 pr-4 text-navy-700">{rule.hitCount}</td>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => handleToggle(rule.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                        rule.enabled
                          ? 'bg-success-50 text-success-700 hover:bg-success-100'
                          : 'bg-surface-200 text-navy-600 hover:bg-surface-300'
                      }`}
                    >
                      {rule.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => handleDelete(rule)}
                      className="rounded p-1.5 text-navy-400 hover:bg-danger-50 hover:text-danger-600"
                      aria-label={`Delete rule ${rule.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
