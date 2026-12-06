import { RotateCcw, Trash2, X } from 'lucide-react'
import { PRESET_COLORS } from '../../shared/seed'
import type { BudgetFlow, BudgetSettings } from '../../shared/types'
import type { ResolvedFlow } from '../lib/budgetGraph'
import { formatCurrency } from '../lib/format'

interface FlowPopoverProps {
  flow: ResolvedFlow
  sourceName: string
  targetName: string
  sourceKind: 'income' | 'hub' | 'category'
  x: number
  y: number
  isDark: boolean
  settings: BudgetSettings
  onClose: () => void
  onUpdateFlow: (flowId: string, patch: Partial<Pick<BudgetFlow, 'amount' | 'isRemainder' | 'color'>>) => void
  onDeleteFlow: (flowId: string) => void
}

export function FlowPopover({
  flow,
  sourceName,
  targetName,
  sourceKind,
  x,
  y,
  isDark,
  settings,
  onClose,
  onUpdateFlow,
  onDeleteFlow
}: FlowPopoverProps) {
  const canBeRemainder = sourceKind !== 'income'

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
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold">
          {sourceName} → {targetName}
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
        <span className="mb-1 block text-xs font-medium opacity-75">
          {flow.isRemainder ? 'Auto-Remainder Amount' : 'Amount'}
        </span>
        {flow.isRemainder ? (
          <div
            className={`rounded-lg border px-2.5 py-1.5 text-sm font-medium ${
              isDark
                ? 'border-zinc-700 bg-zinc-800/70 text-emerald-400'
                : 'border-zinc-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {formatCurrency(flow.resolvedAmount, settings)} (auto)
          </div>
        ) : (
          <input
            type="number"
            min="0"
            step="any"
            value={flow.amount}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value)
              onUpdateFlow(flow.id, { amount: Number.isFinite(parsed) ? parsed : 0 })
            }}
            autoFocus
            className={`w-full rounded-lg border px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-sky-500/40 ${
              isDark
                ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                : 'border-zinc-300 bg-zinc-50 text-zinc-900'
            }`}
          />
        )}
      </label>

      {canBeRemainder && (
        <label className="mb-3 flex cursor-pointer items-center justify-between rounded-lg border border-zinc-500/20 px-2.5 py-2 text-xs">
          <span>Auto-remainder (*)</span>
          <input
            type="checkbox"
            checked={Boolean(flow.isRemainder)}
            onChange={(e) => onUpdateFlow(flow.id, { isRemainder: e.target.checked })}
            className="h-3.5 w-3.5 accent-sky-600"
          />
        </label>
      )}

      <div className="mb-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-medium opacity-75">Flow Color Override</span>
          {flow.color && (
            <button
              type="button"
              onClick={() => onUpdateFlow(flow.id, { color: '' })}
              className="flex items-center gap-1 text-[11px] text-sky-500 hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_COLORS.slice(0, 10).map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => onUpdateFlow(flow.id, { color: swatch })}
              className={`h-4 w-4 rounded-full transition-transform hover:scale-110 ${
                flow.color?.toLowerCase() === swatch.toLowerCase()
                  ? 'ring-2 ring-sky-500 ring-offset-1'
                  : ''
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
          <input
            type="color"
            value={flow.color || '#8a4f9e'}
            onChange={(e) => onUpdateFlow(flow.id, { color: e.target.value })}
            className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
            title="Custom flow color"
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-zinc-500/15 pt-2.5">
        <button
          type="button"
          onClick={() => {
            onDeleteFlow(flow.id)
            onClose()
          }}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-500 hover:bg-rose-500/10"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete Flow
        </button>
      </div>
    </div>
  )
}
