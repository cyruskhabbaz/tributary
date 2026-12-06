import { useMemo, useRef, useState } from 'react'
import { SankeyCanvas } from './components/SankeyCanvas'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { useBudgetStore } from './hooks/useBudgetStore'
import { resolveBudgetFlows } from './lib/budgetGraph'
import { serializeSvg, svgToPngDataUrl } from './lib/exportSvg'

function sanitizeFilename(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9-_]+/g, '-') || 'budget'
}

export function App() {
  const {
    store,
    activeBudget,
    saveStatus,
    selectBudget,
    createBudget,
    duplicateBudget,
    renameBudget,
    deleteBudget,
    importBudget,
    addIncome,
    addChildFlow,
    updateNode,
    updateFlow,
    deleteNode,
    deleteFlow,
    resetNodePositions,
    updateSettings
  } = useBudgetStore()

  const svgRef = useRef<SVGSVGElement | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [highlightedNodeId, setHighlightedNodeId] = useState<string | null>(null)
  const [highlightedFlowId, setHighlightedFlowId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const resolved = useMemo(
    () => resolveBudgetFlows(activeBudget.nodes, activeBudget.flows),
    [activeBudget.nodes, activeBudget.flows]
  )

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev))
    }, 2600)
  }

  const isDark = activeBudget.settings.theme === 'dark'
  const bgHex = isDark ? '#09090b' : '#ffffff'

  const handleExportSvg = async () => {
    const svg = svgRef.current
    if (!svg) return
    const markup = serializeSvg(svg, bgHex)
    const baseName = sanitizeFilename(activeBudget.name)
    if (window.budgetApi) {
      const res = await window.budgetApi.exportSvg(markup, baseName)
      if (res.saved) showToast('Exported SVG')
    } else {
      const blob = new Blob([markup], { type: 'image/svg+xml' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${baseName}.svg`
      a.click()
      URL.revokeObjectURL(url)
    }
  }

  const handleExportPng = async () => {
    const svg = svgRef.current
    if (!svg) return
    const width = Number(svg.getAttribute('width')) || svg.clientWidth || 1000
    const height = Number(svg.getAttribute('height')) || svg.clientHeight || 640
    const markup = serializeSvg(svg, bgHex)
    const dataUrl = await svgToPngDataUrl(markup, width, height, 2)
    const baseName = sanitizeFilename(activeBudget.name)
    if (window.budgetApi) {
      const res = await window.budgetApi.exportPng(dataUrl, baseName)
      if (res.saved) showToast('Exported PNG (2x)')
    } else {
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `${baseName}.png`
      a.click()
    }
  }

  const handleExportJson = async () => {
    const baseName = sanitizeFilename(activeBudget.name)
    if (window.budgetApi) {
      const res = await window.budgetApi.exportJson(activeBudget, baseName)
      if (res.saved) showToast('Exported JSON')
    } else {
      const blob = new Blob([JSON.stringify(activeBudget, null, 2)], {
        type: 'application/json'
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${baseName}.json`
      a.click()
      URL.revokeObjectURL(url)
    }
  }

  const handleImportJson = async () => {
    if (!window.budgetApi) return
    const res = await window.budgetApi.importJson()
    if (res.ok) {
      importBudget(res.doc)
      showToast(`Imported "${res.doc.name}"`)
    } else if (!res.canceled && res.error) {
      showToast(res.error)
    }
  }

  return (
    <div className={`flex h-screen w-screen flex-col overflow-hidden ${isDark ? 'dark bg-zinc-950 text-zinc-100' : 'bg-white text-zinc-900'}`}>
      <TopBar
        budgets={store.budgets}
        activeBudget={activeBudget}
        summary={resolved.summary}
        saveStatus={saveStatus}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onSelectBudget={selectBudget}
        onCreateBudget={createBudget}
        onDuplicateBudget={duplicateBudget}
        onRenameBudget={renameBudget}
        onDeleteBudget={deleteBudget}
        onResetPositions={resetNodePositions}
        onUpdateSettings={updateSettings}
        onExportPng={handleExportPng}
        onExportSvg={handleExportSvg}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
      />

      <main className="flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && (
          <Sidebar
            doc={activeBudget}
            resolved={resolved}
            highlightedFlowId={highlightedFlowId}
            onHoverFlow={setHighlightedFlowId}
            onHoverNode={setHighlightedNodeId}
            onAddIncome={addIncome}
            onAddChildFlow={addChildFlow}
            onUpdateNode={updateNode}
            onUpdateFlow={updateFlow}
            onDeleteFlow={deleteFlow}
          />
        )}

        <SankeyCanvas
          doc={activeBudget}
          svgRef={svgRef}
          highlightedNodeId={highlightedNodeId}
          highlightedFlowId={highlightedFlowId}
          onHoverNode={setHighlightedNodeId}
          onHoverFlow={setHighlightedFlowId}
          onUpdateNode={updateNode}
          onUpdateFlow={updateFlow}
          onAddChildFlow={addChildFlow}
          onDeleteNode={deleteNode}
          onDeleteFlow={deleteFlow}
        />
      </main>

      {toast && (
        <div className="pointer-events-none fixed bottom-4 right-4 z-50 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
