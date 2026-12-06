import { useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { PRESET_COLORS } from '../../shared/seed'
import type { BudgetNode } from '../../shared/types'

interface NodePopoverProps {
  node: BudgetNode
  x: number
  y: number
  isDark: boolean
  onClose: () => void
  onUpdateNode: (nodeId: string, patch: Partial<Pick<BudgetNode, 'name' | 'color' | 'yOffset'>>) => void
  onAddChildFlow: (parentNodeId: string, name: string, amount: number, color?: string, isRemainder?: boolean) => void
  onDeleteNode: (nodeId: string) => void
}

export function NodePopover({
  node,
  x,
  y,
  isDark,
  onClose,
  onUpdateNode,
  onAddChildFlow,
  onDeleteNode
}: NodePopoverProps) {
  const [childName, setChildName] = useState('')
  const [childAmount, setChildAmount] = useState('100')
  const [showAddChild, setShowAddChild] = useState(false)

  const canAddChild = node.kind !== 'income'
  const canDelete = node.kind !== 'hub'

  const handleAddChild = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = parseFloat(childAmount)
    if (!childName.trim()) return
    onAddChildFlow(node.id, childName.trim(), Number.isFinite(parsed) ? parsed : 0)
    setChildName('')
    setChildAmount('100')
    setShowAddChild(false)
  }

  return (
    <div
      className={`absolute z-30 w-64 rounded-xl border p-3.5 shadow-xl ${
        isDark
          ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
          : 'border-zinc-200 bg-white text-zinc-900'
      }`}
      style={{ left: x, top: y }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider opacity-60">
          {node.kind === 'hub' ? 'Hub Node' : node.kind === 'income' ? 'Income Source' : 'Category'}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 opacity-60 hover:bg-zinc-500/10 hover:opacity-100"
          aria-label="Close"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <label className="mb-3 block">
        <span className="mb-1 block text-xs font-medium opacity-75">Name</span>
        <input
          type="text"
          value={node.name}
          onChange={(e) => onUpdateNode(node.id, { name: e.target.value })}
          className={`w-full rounded-lg border px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-sky-500/40 ${
            isDark
              ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
              : 'border-zinc-300 bg-zinc-50 text-zinc-900'
          }`}
        />
      </label>

      <div className="mb-3">
        <span className="mb-1.5 block text-xs font-medium opacity-75">Color</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_COLORS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => onUpdateNode(node.id, { color: swatch })}
              className={`h-5 w-5 rounded-full transition-transform hover:scale-110 ${
                node.color.toLowerCase() === swatch.toLowerCase()
                  ? 'ring-2 ring-sky-500 ring-offset-1'
                  : ''
              }`}
              style={{ backgroundColor: swatch }}
              title={swatch}
            />
          ))}
          <input
            type="color"
            value={node.color}
            onChange={(e) => onUpdateNode(node.id, { color: e.target.value })}
            className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
            title="Custom color"
          />
        </div>
      </div>

      {canAddChild && (
        <div className="mb-3 border-t border-zinc-500/15 pt-2.5">
          {!showAddChild ? (
            <button
              type="button"
              onClick={() => setShowAddChild(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-500/40 px-2.5 py-1.5 text-xs font-medium hover:border-sky-500 hover:text-sky-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Child Category
            </button>
          ) : (
            <form onSubmit={handleAddChild} className="space-y-2">
              <input
                type="text"
                placeholder="Category name"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                autoFocus
                className={`w-full rounded-lg border px-2.5 py-1 text-xs outline-none ${
                  isDark
                    ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                    : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                }`}
              />
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Amount"
                  value={childAmount}
                  onChange={(e) => setChildAmount(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1 text-xs outline-none ${
                    isDark
                      ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                  }`}
                />
                <button
                  type="submit"
                  className="rounded-lg bg-sky-600 px-3 py-1 text-xs font-medium text-white hover:bg-sky-500"
                >
                  Add
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {canDelete && (
        <div className="flex justify-end border-t border-zinc-500/15 pt-2.5">
          <button
            type="button"
            onClick={() => {
              onDeleteNode(node.id)
              onClose()
            }}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-500 hover:bg-rose-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Node
          </button>
        </div>
      )}
    </div>
  )
}
