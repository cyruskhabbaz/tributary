import { useState } from 'react'
import {
  ChevronDown,
  Copy,
  Download,
  Moon,
  PanelLeft,
  Pencil,
  Percent,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Upload
} from 'lucide-react'
import type { BudgetDocument, BudgetSettings } from '../../shared/types'
import type { SaveStatus } from '../hooks/useBudgetStore'
import type { BudgetSummary } from '../lib/budgetGraph'
import { formatCurrency } from '../lib/format'

interface TopBarProps {
  budgets: BudgetDocument[]
  activeBudget: BudgetDocument
  summary: BudgetSummary
  saveStatus: SaveStatus
  sidebarOpen: boolean
  onToggleSidebar: () => void
  onSelectBudget: (id: string) => void
  onCreateBudget: (name: string) => void
  onDuplicateBudget: (id: string) => void
  onRenameBudget: (id: string, name: string) => void
  onDeleteBudget: (id: string) => void
  onResetPositions: () => void
  onUpdateSettings: (patch: Partial<BudgetSettings>) => void
  onExportPng: () => void
  onExportSvg: () => void
  onExportJson: () => void
  onImportJson: () => void
}

export function TopBar({
  budgets,
  activeBudget,
  summary,
  saveStatus,
  sidebarOpen,
  onToggleSidebar,
  onSelectBudget,
  onCreateBudget,
  onDuplicateBudget,
  onRenameBudget,
  onDeleteBudget,
  onResetPositions,
  onUpdateSettings,
  onExportPng,
  onExportSvg,
  onExportJson,
  onImportJson
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState<'budget' | 'export' | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')

  const isDark = activeBudget.settings.theme === 'dark'

  const startRename = () => {
    setRenameValue(activeBudget.name)
    setRenaming(true)
    setMenuOpen(null)
  }

  const commitRename = (e: React.FormEvent) => {
    e.preventDefault()
    if (renameValue.trim()) {
      onRenameBudget(activeBudget.id, renameValue.trim())
    }
    setRenaming(false)
  }

  const commitCreate = (e: React.FormEvent) => {
    e.preventDefault()
    onCreateBudget(newName.trim() || `Budget ${budgets.length + 1}`)
    setNewName('')
    setCreating(false)
    setMenuOpen(null)
  }

  const statusText =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'error'
        ? 'Save error'
        : saveStatus === 'loading'
          ? 'Loading…'
          : 'Saved'

  return (
    <header
      className={`app-drag relative z-30 flex h-12 shrink-0 items-center justify-between border-b px-3 pl-20 ${
        isDark
          ? 'border-zinc-800 bg-zinc-900/95 text-zinc-100'
          : 'border-zinc-200 bg-zinc-50/95 text-zinc-900'
      }`}
    >
      {/* Left: Sidebar toggle + Budget switcher */}
      <div className="app-no-drag flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          className={`rounded-lg p-1.5 transition-colors ${
            isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-200/70'
          }`}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {renaming ? (
          <form onSubmit={commitRename} className="flex items-center gap-1">
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={() => setRenaming(false)}
              autoFocus
              className={`w-44 rounded-lg border px-2 py-1 text-xs font-medium outline-none ${
                isDark
                  ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                  : 'border-zinc-300 bg-white text-zinc-900'
              }`}
            />
          </form>
        ) : (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => (prev === 'budget' ? null : 'budget'))}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                isDark
                  ? 'border-zinc-700 bg-zinc-800 hover:bg-zinc-700'
                  : 'border-zinc-300 bg-white hover:bg-zinc-100'
              }`}
            >
              <span className="max-w-40 truncate">{activeBudget.name}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </button>

            {menuOpen === 'budget' && (
              <div
                className={`absolute left-0 top-full mt-1.5 w-60 rounded-xl border p-1.5 shadow-xl ${
                  isDark
                    ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                    : 'border-zinc-200 bg-white text-zinc-900'
                }`}
              >
                <div className="mb-1 max-h-48 overflow-y-auto">
                  {budgets.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        onSelectBudget(b.id)
                        setMenuOpen(null)
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                        b.id === activeBudget.id
                          ? 'bg-sky-600 font-semibold text-white'
                          : isDark
                            ? 'hover:bg-zinc-800'
                            : 'hover:bg-zinc-100'
                      }`}
                    >
                      <span className="truncate">{b.name}</span>
                    </button>
                  ))}
                </div>

                <div className="border-t border-zinc-500/20 pt-1">
                  {creating ? (
                    <form onSubmit={commitCreate} className="flex gap-1 p-1">
                      <input
                        type="text"
                        placeholder="Scenario name"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        autoFocus
                        className={`w-full rounded-md border px-2 py-1 text-xs outline-none ${
                          isDark
                            ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                            : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                        }`}
                      />
                      <button
                        type="submit"
                        className="rounded-md bg-sky-600 px-2 py-1 text-xs font-medium text-white"
                      >
                        Add
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCreating(true)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                        isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New Budget
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onDuplicateBudget(activeBudget.id)
                      setMenuOpen(null)
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                      isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                    }`}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Duplicate Current
                  </button>

                  <button
                    type="button"
                    onClick={startRename}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                      isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Rename Current
                  </button>

                  {budgets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteBudget(activeBudget.id)
                        setMenuOpen(null)
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Current
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <span className="text-[11px] opacity-50">{statusText}</span>
      </div>

      {/* Center: Live summary pills */}
      <div className="hidden items-center gap-2 md:flex">
        <div
          className={`rounded-full px-2.5 py-1 text-xs ${
            isDark ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-200/70 text-zinc-800'
          }`}
        >
          <span className="opacity-65">Income </span>
          <span className="font-semibold">
            {formatCurrency(summary.totalIncome, activeBudget.settings)}
          </span>
        </div>
        <div
          className={`rounded-full px-2.5 py-1 text-xs ${
            isDark ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-200/70 text-zinc-800'
          }`}
        >
          <span className="opacity-65">Allocated </span>
          <span className="font-semibold">
            {formatCurrency(summary.totalAllocated, activeBudget.settings)}
          </span>
        </div>
        {summary.totalDeficit > 0 ? (
          <div className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
            Over by {formatCurrency(summary.totalDeficit, activeBudget.settings)}
          </div>
        ) : (
          <div
            className={`rounded-full px-2.5 py-1 text-xs ${
              isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-500/10 text-emerald-700'
            }`}
          >
            <span className="opacity-75">Unallocated </span>
            <span className="font-semibold">
              {formatCurrency(summary.unallocated, activeBudget.settings)}
            </span>
          </div>
        )}
      </div>

      {/* Right: Actions */}
      <div className="app-no-drag flex items-center gap-1">
        <button
          type="button"
          onClick={() =>
            onUpdateSettings({ showPercentages: !activeBudget.settings.showPercentages })
          }
          title="Toggle percentages"
          className={`rounded-lg p-1.5 transition-colors ${
            activeBudget.settings.showPercentages
              ? 'bg-sky-600 text-white'
              : isDark
                ? 'hover:bg-zinc-800'
                : 'hover:bg-zinc-200/70'
          }`}
        >
          <Percent className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onResetPositions}
          title="Reset dragged node positions"
          className={`rounded-lg p-1.5 transition-colors ${
            isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-200/70'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onUpdateSettings({ theme: isDark ? 'light' : 'dark' })}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className={`rounded-lg p-1.5 transition-colors ${
            isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-200/70'
          }`}
        >
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => (prev === 'export' ? null : 'export'))}
            className={`ml-1 flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
              isDark
                ? 'border-zinc-700 bg-zinc-800 hover:bg-zinc-700'
                : 'border-zinc-300 bg-white hover:bg-zinc-100'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>

          {menuOpen === 'export' && (
            <div
              className={`absolute right-0 top-full mt-1.5 w-44 rounded-xl border p-1.5 shadow-xl ${
                isDark
                  ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                  : 'border-zinc-200 bg-white text-zinc-900'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(null)
                  onExportPng()
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                  isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                Export PNG (2x)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(null)
                  onExportSvg()
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                  isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                Export SVG
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(null)
                  onExportJson()
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                  isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <div className="my-1 border-t border-zinc-500/20" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(null)
                  onImportJson()
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                  isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON…
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
