import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { BudgetDocument, BudgetFlow, BudgetNode } from '../../shared/types'
import type { ResolvedBudgetGraph } from '../lib/budgetGraph'
import { formatCurrency } from '../lib/format'

interface SidebarProps {
  doc: BudgetDocument
  resolved: ResolvedBudgetGraph
  highlightedFlowId: string | null
  onHoverFlow: (flowId: string | null) => void
  onHoverNode: (nodeId: string | null) => void
  onAddIncome: (name: string, amount: number) => void
  onAddChildFlow: (parentNodeId: string, name: string, amount: number, color?: string, isRemainder?: boolean) => void
  onUpdateNode: (nodeId: string, patch: Partial<Pick<BudgetNode, 'name' | 'color'>>) => void
  onUpdateFlow: (flowId: string, patch: Partial<Pick<BudgetFlow, 'amount' | 'isRemainder'>>) => void
  onDeleteFlow: (flowId: string) => void
}

export function Sidebar({
  doc,
  resolved,
  highlightedFlowId,
  onHoverFlow,
  onHoverNode,
  onAddIncome,
  onAddChildFlow,
  onUpdateNode,
  onUpdateFlow,
  onDeleteFlow
}: SidebarProps) {
  const [newIncomeName, setNewIncomeName] = useState('')
  const [newIncomeAmount, setNewIncomeAmount] = useState('')
  const [addingChildFor, setAddingChildFor] = useState<string | null>(null)
  const [newCatName, setNewCatName] = useState('')
  const [newCatAmount, setNewCatAmount] = useState('')

  const isDark = doc.settings.theme === 'dark'
  const nodeById = new Map(doc.nodes.map((n) => [n.id, n]))
  const hub = doc.nodes.find((n) => n.kind === 'hub')

  const incomeFlows = resolved.flows.filter((f) => nodeById.get(f.sourceId)?.kind === 'income')

  // Group allocation outflows by parent (hub first, then subcategories with children)
  const parentOrder: BudgetNode[] = []
  if (hub) parentOrder.push(hub)
  for (const n of doc.nodes) {
    if (n.kind === 'category' && resolved.flows.some((f) => f.sourceId === n.id)) {
      parentOrder.push(n)
    }
  }

  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault()
    const name = newIncomeName.trim()
    if (!name) return
    const amt = parseFloat(newIncomeAmount)
    onAddIncome(name, Number.isFinite(amt) ? amt : 0)
    setNewIncomeName('')
    setNewIncomeAmount('')
  }

  const handleAddCategory = (e: React.FormEvent, parentId: string) => {
    e.preventDefault()
    const name = newCatName.trim()
    if (!name) return
    const amt = parseFloat(newCatAmount)
    onAddChildFlow(parentId, name, Number.isFinite(amt) ? amt : 0)
    setNewCatName('')
    setNewCatAmount('')
    setAddingChildFor(null)
  }

  return (
    <aside
      className={`flex h-full w-80 shrink-0 flex-col border-r ${
        isDark
          ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
          : 'border-zinc-200 bg-zinc-50 text-zinc-900'
      }`}
    >
      <div className="flex-1 space-y-6 overflow-y-auto p-3.5">
        {/* Income Section */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
              Income Sources
            </h2>
            <span className="text-xs font-semibold">
              {formatCurrency(resolved.summary.totalIncome, doc.settings)}
            </span>
          </div>

          <div className="space-y-1.5">
            {incomeFlows.map((flow) => {
              const source = nodeById.get(flow.sourceId)
              if (!source) return null
              const isHighlighted = highlightedFlowId === flow.id
              return (
                <div
                  key={flow.id}
                  onMouseEnter={() => {
                    onHoverFlow(flow.id)
                    onHoverNode(source.id)
                  }}
                  onMouseLeave={() => {
                    onHoverFlow(null)
                    onHoverNode(null)
                  }}
                  className={`group flex items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors ${
                    isHighlighted
                      ? isDark
                        ? 'border-sky-500/60 bg-zinc-800'
                        : 'border-sky-500/60 bg-white'
                      : isDark
                        ? 'border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800/70'
                        : 'border-zinc-200/80 bg-white hover:border-zinc-300'
                  }`}
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: source.color }}
                  />
                  <input
                    type="text"
                    value={source.name}
                    onChange={(e) => onUpdateNode(source.id, { name: e.target.value })}
                    className="min-w-0 flex-1 bg-transparent text-xs font-medium outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={flow.amount}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value)
                      onUpdateFlow(flow.id, { amount: Number.isFinite(val) ? val : 0 })
                    }}
                    className={`w-20 rounded border px-1.5 py-0.5 text-right text-xs font-medium outline-none ${
                      isDark
                        ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => onDeleteFlow(flow.id)}
                    title="Delete income"
                    className="rounded p-1 opacity-0 transition-opacity hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            })}
          </div>

          <form onSubmit={handleAddIncome} className="mt-2 flex items-center gap-1.5">
            <input
              type="text"
              placeholder="Add income…"
              value={newIncomeName}
              onChange={(e) => setNewIncomeName(e.target.value)}
              className={`min-w-0 flex-1 rounded-lg border px-2 py-1 text-xs outline-none ${
                isDark
                  ? 'border-zinc-700 bg-zinc-800 text-zinc-100 placeholder:text-zinc-500'
                  : 'border-zinc-200 bg-white text-zinc-900 placeholder:text-zinc-400'
              }`}
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder="0"
              value={newIncomeAmount}
              onChange={(e) => setNewIncomeAmount(e.target.value)}
              className={`w-20 rounded-lg border px-2 py-1 text-right text-xs outline-none ${
                isDark
                  ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                  : 'border-zinc-200 bg-white text-zinc-900'
              }`}
            />
            <button
              type="submit"
              title="Add income"
              className="rounded-lg bg-sky-600 p-1.5 text-white hover:bg-sky-500"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>

        {/* Allocations Section */}
        {parentOrder.map((parent) => {
          const children = resolved.flows.filter((f) => f.sourceId === parent.id)
          const isHub = parent.kind === 'hub'
          return (
            <section key={parent.id}>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                  {isHub ? 'Budget Allocations' : `${parent.name} Subcategories`}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setAddingChildFor((prev) => (prev === parent.id ? null : parent.id))
                  }
                  className="flex items-center gap-0.5 text-[11px] font-medium text-sky-500 hover:underline"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              </div>

              <div className="space-y-1.5">
                {children.map((flow) => {
                  const target = nodeById.get(flow.targetId)
                  if (!target) return null
                  const isHighlighted = highlightedFlowId === flow.id
                  return (
                    <div
                      key={flow.id}
                      onMouseEnter={() => {
                        onHoverFlow(flow.id)
                        onHoverNode(target.id)
                      }}
                      onMouseLeave={() => {
                        onHoverFlow(null)
                        onHoverNode(null)
                      }}
                      className={`group flex items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors ${
                        isHighlighted
                          ? isDark
                            ? 'border-sky-500/60 bg-zinc-800'
                            : 'border-sky-500/60 bg-white'
                          : isDark
                            ? 'border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800/70'
                            : 'border-zinc-200/80 bg-white hover:border-zinc-300'
                      }`}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: target.color }}
                      />
                      <input
                        type="text"
                        value={target.name}
                        onChange={(e) => onUpdateNode(target.id, { name: e.target.value })}
                        className="min-w-0 flex-1 bg-transparent text-xs font-medium outline-none"
                      />
                      {flow.isRemainder ? (
                        <button
                          type="button"
                          onClick={() => onUpdateFlow(flow.id, { isRemainder: false, amount: flow.resolvedAmount })}
                          title="Auto-remainder (click to switch to fixed amount)"
                          className={`w-20 rounded border px-1.5 py-0.5 text-right text-xs font-semibold ${
                            isDark
                              ? 'border-emerald-700/60 bg-emerald-950/50 text-emerald-400'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {formatCurrency(flow.resolvedAmount, doc.settings)}*
                        </button>
                      ) : (
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={flow.amount}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value)
                            onUpdateFlow(flow.id, { amount: Number.isFinite(val) ? val : 0 })
                          }}
                          className={`w-20 rounded border px-1.5 py-0.5 text-right text-xs font-medium outline-none ${
                            isDark
                              ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-900'
                          }`}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAddingChildFor(target.id)
                          setNewCatName('')
                          setNewCatAmount('')
                        }}
                        title={`Add subcategory under ${target.name}`}
                        className="rounded p-1 opacity-0 transition-opacity hover:bg-sky-500/10 hover:text-sky-500 group-hover:opacity-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFlow(flow.id)}
                        title="Delete category"
                        className="rounded p-1 opacity-0 transition-opacity hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )
                })}
              </div>

              {addingChildFor === parent.id && (
                <form
                  onSubmit={(e) => handleAddCategory(e, parent.id)}
                  className="mt-2 flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    placeholder={`Add under ${parent.name}…`}
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    autoFocus
                    className={`min-w-0 flex-1 rounded-lg border px-2 py-1 text-xs outline-none ${
                      isDark
                        ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                        : 'border-zinc-200 bg-white text-zinc-900'
                    }`}
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0"
                    value={newCatAmount}
                    onChange={(e) => setNewCatAmount(e.target.value)}
                    className={`w-20 rounded-lg border px-2 py-1 text-right text-xs outline-none ${
                      isDark
                        ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                        : 'border-zinc-200 bg-white text-zinc-900'
                    }`}
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-sky-600 p-1.5 text-white hover:bg-sky-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </section>
          )
        })}

        {/* If user clicked "+" on a leaf category that doesn't have a section yet */}
        {addingChildFor &&
          !parentOrder.some((p) => p.id === addingChildFor) &&
          nodeById.get(addingChildFor) && (
            <section>
              <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider opacity-60">
                New under {nodeById.get(addingChildFor)!.name}
              </h2>
              <form
                onSubmit={(e) => handleAddCategory(e, addingChildFor)}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  placeholder="Subcategory name…"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  autoFocus
                  className={`min-w-0 flex-1 rounded-lg border px-2 py-1 text-xs outline-none ${
                    isDark
                      ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-200 bg-white text-zinc-900'
                  }`}
                />
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={newCatAmount}
                  onChange={(e) => setNewCatAmount(e.target.value)}
                  className={`w-20 rounded-lg border px-2 py-1 text-right text-xs outline-none ${
                    isDark
                      ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-200 bg-white text-zinc-900'
                  }`}
                />
                <button
                  type="submit"
                  className="rounded-lg bg-sky-600 p-1.5 text-white hover:bg-sky-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </form>
            </section>
          )}
      </div>

      <div
        className={`border-t px-3.5 py-2 text-[11px] opacity-60 ${
          isDark ? 'border-zinc-800' : 'border-zinc-200'
        }`}
      >
        Tip: Click any node or flow on the chart to edit, or drag bars vertically.
      </div>
    </aside>
  )
}
