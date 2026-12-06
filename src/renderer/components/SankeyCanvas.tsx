import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Minus, Plus } from 'lucide-react'
import type { BudgetDocument, BudgetFlow, BudgetNode } from '../../shared/types'
import { buildSankeyLayout, type LayoutLink, type LayoutNode } from '../lib/budgetGraph'
import { formatCurrency, formatPercent } from '../lib/format'
import { FlowPopover } from './FlowPopover'
import { NodePopover } from './NodePopover'

export type SelectionTarget =
  | { type: 'node'; id: string; x: number; y: number }
  | { type: 'flow'; id: string; x: number; y: number }
  | null

interface SankeyCanvasProps {
  doc: BudgetDocument
  svgRef: React.RefObject<SVGSVGElement | null>
  highlightedNodeId: string | null
  highlightedFlowId: string | null
  onHoverNode: (nodeId: string | null) => void
  onHoverFlow: (flowId: string | null) => void
  onUpdateNode: (nodeId: string, patch: Partial<Pick<BudgetNode, 'name' | 'color' | 'yOffset'>>) => void
  onUpdateFlow: (flowId: string, patch: Partial<Pick<BudgetFlow, 'amount' | 'isRemainder' | 'color'>>) => void
  onAddChildFlow: (parentNodeId: string, name: string, amount: number, color?: string, isRemainder?: boolean) => void
  onDeleteNode: (nodeId: string) => void
  onDeleteFlow: (flowId: string) => void
}

interface DragState {
  nodeId: string
  startClientY: number
  initialOffset: number
  moved: boolean
}

interface PanDragState {
  startClientX: number
  startClientY: number
  initialPanX: number
  initialPanY: number
  moved: boolean
}

const DEFAULT_ZOOM = 0.82
const MIN_ZOOM = 0.35
const MAX_ZOOM = 2.5

export function SankeyCanvas({
  doc,
  svgRef,
  highlightedNodeId,
  highlightedFlowId,
  onHoverNode,
  onHoverFlow,
  onUpdateNode,
  onUpdateFlow,
  onAddChildFlow,
  onDeleteNode,
  onDeleteFlow
}: SankeyCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState({ width: 960, height: 640 })
  const [selection, setSelection] = useState<SelectionTarget>(null)
  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const dragRef = useRef<DragState | null>(null)
  const panDragRef = useRef<PanDragState | null>(null)
  const isDark = doc.settings.theme === 'dark'

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const w = Math.max(400, Math.floor(entry.contentRect.width))
      const h = Math.max(320, Math.floor(entry.contentRect.height))
      setSize({ width: w, height: h })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const layout = useMemo(
    () => buildSankeyLayout(doc, size.width, size.height),
    [doc, size.width, size.height]
  )

  const clampPopoverPos = (rawX: number, rawY: number) => {
    const popW = 264
    const popH = 300
    const x = Math.min(Math.max(12, rawX), Math.max(12, size.width - popW - 12))
    const y = Math.min(Math.max(12, rawY), Math.max(12, size.height - popH - 12))
    return { x, y }
  }

  const handleNodePointerDown = (e: React.PointerEvent<SVGRectElement>, ln: LayoutNode) => {
    e.stopPropagation()
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    dragRef.current = {
      nodeId: ln.id,
      startClientY: e.clientY,
      initialOffset: ln.node.yOffset ?? 0,
      moved: false
    }
  }

  const handleNodePointerMove = (e: React.PointerEvent<SVGRectElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dy = e.clientY - drag.startClientY
    if (!drag.moved && Math.abs(dy) > 4) {
      drag.moved = true
      setSelection(null)
    }
    if (drag.moved) {
      onUpdateNode(drag.nodeId, { yOffset: Math.round(drag.initialOffset + dy / zoom) })
    }
  }

  const handleNodePointerUp = (e: React.PointerEvent<SVGRectElement>, ln: LayoutNode) => {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag || drag.moved) return
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const pos = clampPopoverPos(e.clientX - rect.left + 12, e.clientY - rect.top - 20)
    setSelection({ type: 'node', id: ln.id, x: pos.x, y: pos.y })
  }

  const handleFlowClick = (e: React.MouseEvent<SVGPathElement>, link: LayoutLink) => {
    e.stopPropagation()
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const pos = clampPopoverPos(e.clientX - rect.left + 12, e.clientY - rect.top - 20)
    setSelection({ type: 'flow', id: link.id, x: pos.x, y: pos.y })
  }

  const adjustZoom = (nextZoom: number) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(nextZoom.toFixed(2))))
    setZoom(clamped)
  }

  const resetView = () => {
    setZoom(DEFAULT_ZOOM)
    setPan({ x: 0, y: 0 })
  }

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault()
    const factor = e.ctrlKey ? 0.01 : 0.0015
    const delta = -e.deltaY * factor
    setZoom((prev) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev * (1 + delta))))
  }

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    panDragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialPanX: pan.x,
      initialPanY: pan.y,
      moved: false
    }
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = panDragRef.current
    if (!p) return
    const dx = e.clientX - p.startClientX
    const dy = e.clientY - p.startClientY
    if (!p.moved && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
      p.moved = true
      setSelection(null)
    }
    if (p.moved) {
      setPan({ x: p.initialPanX + dx, y: p.initialPanY + dy })
    }
  }

  const handleCanvasPointerUp = () => {
    panDragRef.current = null
  }

  const activeHighlightNode =
    highlightedNodeId ?? (selection?.type === 'node' ? selection.id : null)
  const activeHighlightFlow =
    highlightedFlowId ?? (selection?.type === 'flow' ? selection.id : null)

  const selectedNode =
    selection?.type === 'node' ? doc.nodes.find((n) => n.id === selection.id) ?? null : null
  const selectedFlow =
    selection?.type === 'flow'
      ? layout.resolved.flows.find((f) => f.id === selection.id) ?? null
      : null
  const selectedFlowSource = selectedFlow
    ? doc.nodes.find((n) => n.id === selectedFlow.sourceId)
    : undefined
  const selectedFlowTarget = selectedFlow
    ? doc.nodes.find((n) => n.id === selectedFlow.targetId)
    : undefined

  const totalIncome = layout.resolved.summary.totalIncome
  const labelTextColor = isDark ? '#f4f4f5' : '#18181b'
  const subLabelColor = isDark ? '#a1a1aa' : '#52525b'
  const pillFill = isDark ? 'rgba(24, 24, 27, 0.86)' : 'rgba(255, 255, 255, 0.88)'

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full flex-1 cursor-grab select-none overflow-hidden active:cursor-grabbing ${
        isDark ? 'bg-zinc-950' : 'bg-white'
      }`}
      onWheel={handleWheel}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerLeave={handleCanvasPointerUp}
      onClick={() => setSelection(null)}
    >
      {layout.resolved.summary.totalDeficit > 0 && (
        <div className="pointer-events-none absolute right-4 top-4 z-20 flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-3.5 w-3.5" />
          Over budget by {formatCurrency(layout.resolved.summary.totalDeficit, doc.settings)}
        </div>
      )}

      {layout.links.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm opacity-50">
          Add an income source and category allocation in the sidebar to see your budget flow.
        </div>
      ) : (
        <svg
          ref={svgRef}
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          style={{
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, sans-serif'
          }}
        >
          <g
            transform={`translate(${size.width / 2 + pan.x}, ${size.height / 2 + pan.y}) scale(${zoom}) translate(${-size.width / 2}, ${-size.height / 2})`}
          >
          {/* Links */}
          <g fill="none">
            {layout.links.map((link) => {
              const isRelated =
                activeHighlightFlow === link.id ||
                activeHighlightNode === link.source.id ||
                activeHighlightNode === link.target.id
              const hasAnyHighlight = Boolean(activeHighlightFlow || activeHighlightNode)
              const opacity = hasAnyHighlight
                ? isRelated
                  ? Math.min(0.75, doc.settings.flowOpacity + 0.25)
                  : 0.16
                : doc.settings.flowOpacity

              return (
                <path
                  key={link.id}
                  d={link.path}
                  stroke={link.color}
                  strokeWidth={link.width}
                  strokeOpacity={opacity}
                  className="cursor-pointer transition-[stroke-opacity] duration-150"
                  onMouseEnter={() => onHoverFlow(link.id)}
                  onMouseLeave={() => onHoverFlow(null)}
                  onClick={(e) => handleFlowClick(e, link)}
                />
              )
            })}
          </g>

          {/* Nodes */}
          <g>
            {layout.nodes.map((ln) => {
              const isSelected = selection?.type === 'node' && selection.id === ln.id
              const isHovered = activeHighlightNode === ln.id
              const centerY = (ln.y0 + ln.y1) / 2
              const nodeH = Math.max(4, ln.y1 - ln.y0)
              const formattedVal = formatCurrency(ln.value, doc.settings)
              const pctText = doc.settings.showPercentages
                ? ` (${formatPercent(ln.value, totalIncome)})`
                : ''
              const valueLine = `${formattedVal}${pctText}`

              const isLeftSide = ln.node.kind === 'income' || !ln.hasInflows
              const isRightSide = !isLeftSide && !ln.hasOutflows
              const isMiddle = !isLeftSide && !isRightSide

              return (
                <g key={ln.id}>
                  <rect
                    x={ln.x0}
                    y={ln.y0}
                    width={Math.max(4, ln.x1 - ln.x0)}
                    height={nodeH}
                    rx={2}
                    fill={ln.node.color}
                    stroke={isSelected || isHovered ? (isDark ? '#ffffff' : '#09090b') : 'none'}
                    strokeWidth={isSelected || isHovered ? 1.5 : 0}
                    className="cursor-ns-resize"
                    onPointerDown={(e) => handleNodePointerDown(e, ln)}
                    onPointerMove={handleNodePointerMove}
                    onPointerUp={(e) => handleNodePointerUp(e, ln)}
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      onUpdateNode(ln.id, { yOffset: 0 })
                    }}
                    onMouseEnter={() => onHoverNode(ln.id)}
                    onMouseLeave={() => onHoverNode(null)}
                  />

                  {isLeftSide && (
                    <g
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation()
                        const rect = containerRef.current?.getBoundingClientRect()
                        if (!rect) return
                        const pos = clampPopoverPos(e.clientX - rect.left + 12, e.clientY - rect.top - 20)
                        setSelection({ type: 'node', id: ln.id, x: pos.x, y: pos.y })
                      }}
                    >
                      <text
                        x={ln.x0 - 10}
                        y={centerY - 4}
                        textAnchor="end"
                        fill={labelTextColor}
                        fontSize={14}
                        fontWeight={600}
                      >
                        {ln.node.name}
                      </text>
                      <text
                        x={ln.x0 - 10}
                        y={centerY + 13}
                        textAnchor="end"
                        fill={subLabelColor}
                        fontSize={13}
                        fontWeight={500}
                      >
                        {valueLine}
                      </text>
                    </g>
                  )}

                  {isRightSide && (
                    <g
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation()
                        const rect = containerRef.current?.getBoundingClientRect()
                        if (!rect) return
                        const pos = clampPopoverPos(e.clientX - rect.left - 270, e.clientY - rect.top - 20)
                        setSelection({ type: 'node', id: ln.id, x: pos.x, y: pos.y })
                      }}
                    >
                      <text
                        x={ln.x1 + 10}
                        y={centerY - 4}
                        textAnchor="start"
                        fill={labelTextColor}
                        fontSize={14}
                        fontWeight={600}
                      >
                        {ln.node.name}
                      </text>
                      <text
                        x={ln.x1 + 10}
                        y={centerY + 13}
                        textAnchor="start"
                        fill={subLabelColor}
                        fontSize={13}
                        fontWeight={500}
                      >
                        {valueLine}
                      </text>
                    </g>
                  )}

                  {isMiddle && (
                    <g
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation()
                        const rect = containerRef.current?.getBoundingClientRect()
                        if (!rect) return
                        const pos = clampPopoverPos(e.clientX - rect.left + 12, e.clientY - rect.top - 20)
                        setSelection({ type: 'node', id: ln.id, x: pos.x, y: pos.y })
                      }}
                    >
                      <rect
                        x={(ln.x0 + ln.x1) / 2 - 48}
                        y={centerY - 22}
                        width={96}
                        height={44}
                        rx={8}
                        fill={pillFill}
                      />
                      <text
                        x={(ln.x0 + ln.x1) / 2}
                        y={centerY - 4}
                        textAnchor="middle"
                        fill={labelTextColor}
                        fontSize={14}
                        fontWeight={700}
                      >
                        {ln.node.name}
                      </text>
                      <text
                        x={(ln.x0 + ln.x1) / 2}
                        y={centerY + 13}
                        textAnchor="middle"
                        fill={subLabelColor}
                        fontSize={13}
                        fontWeight={600}
                      >
                        {valueLine}
                      </text>
                    </g>
                  )}
                </g>
              )
            })}
          </g>
          </g>
        </svg>
      )}

      {/* Floating zoom controls */}
      <div
        className={`absolute bottom-4 right-4 z-20 flex items-center gap-0.5 rounded-xl border p-1 shadow-sm backdrop-blur-sm ${
          isDark
            ? 'border-zinc-700/80 bg-zinc-900/90 text-zinc-200'
            : 'border-zinc-200 bg-white/90 text-zinc-700'
        }`}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => adjustZoom(zoom - 0.15)}
          title="Zoom out"
          className={`rounded-lg p-1.5 transition-colors ${
            isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
          }`}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={resetView}
          title="Reset zoom & pan"
          className={`min-w-12 rounded-lg px-2 py-1 text-center text-xs font-medium tabular-nums transition-colors ${
            isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
          }`}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => adjustZoom(zoom + 0.15)}
          title="Zoom in"
          className={`rounded-lg p-1.5 transition-colors ${
            isDark ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {selectedNode && selection?.type === 'node' && (
        <NodePopover
          node={selectedNode}
          x={selection.x}
          y={selection.y}
          isDark={isDark}
          onClose={() => setSelection(null)}
          onUpdateNode={onUpdateNode}
          onAddChildFlow={onAddChildFlow}
          onDeleteNode={onDeleteNode}
        />
      )}

      {selectedFlow && selectedFlowSource && selectedFlowTarget && selection?.type === 'flow' && (
        <FlowPopover
          flow={selectedFlow}
          sourceName={selectedFlowSource.name}
          targetName={selectedFlowTarget.name}
          sourceKind={selectedFlowSource.kind}
          x={selection.x}
          y={selection.y}
          isDark={isDark}
          settings={doc.settings}
          onClose={() => setSelection(null)}
          onUpdateFlow={onUpdateFlow}
          onDeleteFlow={onDeleteFlow}
        />
      )}
    </div>
  )
}
