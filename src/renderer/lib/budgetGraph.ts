import { sankey, sankeyLinkHorizontal, type SankeyGraph } from 'd3-sankey'
import type { BudgetDocument, BudgetFlow, BudgetNode } from '../../shared/types'

export interface ResolvedFlow extends BudgetFlow {
  resolvedAmount: number
}

export interface BudgetSummary {
  totalIncome: number
  totalAllocated: number
  unallocated: number
  totalDeficit: number
}

export interface ResolvedBudgetGraph {
  flows: ResolvedFlow[]
  inflowByNode: Map<string, number>
  outflowByNode: Map<string, number>
  deficitByNode: Map<string, number>
  summary: BudgetSummary
}

export interface LayoutNode {
  id: string
  node: BudgetNode
  x0: number
  y0: number
  x1: number
  y1: number
  value: number
  depth: number
  height: number
  hasInflows: boolean
  hasOutflows: boolean
}

export interface LayoutLink {
  id: string
  flow: ResolvedFlow
  source: LayoutNode
  target: LayoutNode
  width: number
  y0: number
  y1: number
  path: string
  color: string
}

export interface SankeyLayoutResult {
  nodes: LayoutNode[]
  links: LayoutLink[]
  resolved: ResolvedBudgetGraph
}

interface InternalNodeDatum {
  id: string
  node: BudgetNode
}

interface InternalLinkDatum {
  id: string
  source: string
  target: string
  value: number
  flow: ResolvedFlow
}

export function resolveBudgetFlows(nodes: BudgetNode[], flows: BudgetFlow[]): ResolvedBudgetGraph {
  const nodeMap = new Map<string, BudgetNode>()
  for (const n of nodes) {
    nodeMap.set(n.id, n)
  }

  const validFlows = flows.filter(
    (f) => f.sourceId !== f.targetId && nodeMap.has(f.sourceId) && nodeMap.has(f.targetId)
  )

  const resolvedAmounts = new Map<string, number>()
  for (const f of validFlows) {
    resolvedAmounts.set(f.id, f.isRemainder ? 0 : Math.max(0, f.amount))
  }

  const maxPasses = Math.max(1, nodes.length)
  for (let pass = 0; pass < maxPasses; pass++) {
    const inflowByNode = new Map<string, number>()
    for (const f of validFlows) {
      const amt = resolvedAmounts.get(f.id) ?? 0
      inflowByNode.set(f.targetId, (inflowByNode.get(f.targetId) ?? 0) + amt)
    }

    let changed = false
    for (const f of validFlows) {
      if (!f.isRemainder) continue
      const sourceInflow = inflowByNode.get(f.sourceId) ?? 0
      let fixedOutflows = 0
      for (const sibling of validFlows) {
        if (sibling.sourceId === f.sourceId && !sibling.isRemainder) {
          fixedOutflows += resolvedAmounts.get(sibling.id) ?? 0
        }
      }
      const nextRemainder = Math.max(0, sourceInflow - fixedOutflows)
      if (resolvedAmounts.get(f.id) !== nextRemainder) {
        resolvedAmounts.set(f.id, nextRemainder)
        changed = true
      }
    }
    if (!changed) break
  }

  const inflowByNode = new Map<string, number>()
  const outflowByNode = new Map<string, number>()
  const fixedOutflowByNode = new Map<string, number>()

  const resolvedFlows: ResolvedFlow[] = validFlows.map((f) => {
    const resolvedAmount = resolvedAmounts.get(f.id) ?? 0
    inflowByNode.set(f.targetId, (inflowByNode.get(f.targetId) ?? 0) + resolvedAmount)
    outflowByNode.set(f.sourceId, (outflowByNode.get(f.sourceId) ?? 0) + resolvedAmount)
    if (!f.isRemainder) {
      fixedOutflowByNode.set(f.sourceId, (fixedOutflowByNode.get(f.sourceId) ?? 0) + resolvedAmount)
    }
    return { ...f, resolvedAmount }
  })

  const deficitByNode = new Map<string, number>()
  let totalDeficit = 0
  for (const n of nodes) {
    if (n.kind === 'income') continue
    const inflow = inflowByNode.get(n.id) ?? 0
    const fixedOut = fixedOutflowByNode.get(n.id) ?? 0
    const deficit = Math.max(0, fixedOut - inflow)
    if (deficit > 0) {
      deficitByNode.set(n.id, deficit)
      totalDeficit += deficit
    }
  }

  const hub = nodes.find((n) => n.kind === 'hub')
  const totalIncome = hub
    ? (inflowByNode.get(hub.id) ?? 0)
    : resolvedFlows
        .filter((f) => nodeMap.get(f.sourceId)?.kind === 'income')
        .reduce((acc, f) => acc + f.resolvedAmount, 0)

  const totalAllocated = hub
    ? (outflowByNode.get(hub.id) ?? 0)
    : resolvedFlows
        .filter((f) => nodeMap.get(f.sourceId)?.kind !== 'income')
        .reduce((acc, f) => acc + f.resolvedAmount, 0)

  const unallocated = Math.max(0, totalIncome - totalAllocated)

  return {
    flows: resolvedFlows,
    inflowByNode,
    outflowByNode,
    deficitByNode,
    summary: {
      totalIncome,
      totalAllocated,
      unallocated,
      totalDeficit
    }
  }
}

export function wouldCreateCycle(flows: BudgetFlow[], sourceId: string, targetId: string): boolean {
  if (sourceId === targetId) return true
  const adjacency = new Map<string, string[]>()
  for (const f of flows) {
    const list = adjacency.get(f.sourceId)
    if (list) {
      list.push(f.targetId)
    } else {
      adjacency.set(f.sourceId, [f.targetId])
    }
  }

  const visited = new Set<string>()
  const stack = [targetId]
  while (stack.length > 0) {
    const current = stack.pop()!
    if (current === sourceId) return true
    if (visited.has(current)) continue
    visited.add(current)
    const neighbors = adjacency.get(current)
    if (neighbors) {
      for (const next of neighbors) {
        stack.push(next)
      }
    }
  }
  return false
}

export function resolveFlowColor(flow: BudgetFlow, source: BudgetNode, target: BudgetNode): string {
  if (flow.color && flow.color.trim().length > 0) {
    return flow.color
  }
  if (source.kind === 'income') {
    return source.color
  }
  return target.color
}

export function buildSankeyLayout(
  doc: BudgetDocument,
  width: number,
  height: number
): SankeyLayoutResult {
  const resolved = resolveBudgetFlows(doc.nodes, doc.flows)
  const activeFlows = resolved.flows.filter((f) => f.resolvedAmount > 0)

  if (width <= 0 || height <= 0 || activeFlows.length === 0) {
    return { nodes: [], links: [], resolved }
  }

  const connectedNodeIds = new Set<string>()
  for (const f of activeFlows) {
    connectedNodeIds.add(f.sourceId)
    connectedNodeIds.add(f.targetId)
  }

  const activeNodes: InternalNodeDatum[] = doc.nodes
    .filter((n) => connectedNodeIds.has(n.id))
    .map((n) => ({ id: n.id, node: n }))

  const activeLinks: InternalLinkDatum[] = activeFlows.map((f) => ({
    id: f.id,
    source: f.sourceId,
    target: f.targetId,
    value: f.resolvedAmount,
    flow: f
  }))

  const marginX = Math.min(180, Math.max(120, Math.round(width * 0.16)))
  const marginY = 36

  const generator = sankey<InternalNodeDatum, InternalLinkDatum>()
    .nodeId((d) => d.id)
    .nodeWidth(doc.settings.nodeWidth)
    .nodePadding(doc.settings.nodePadding)
    .extent([
      [marginX, marginY],
      [Math.max(marginX + 100, width - marginX), Math.max(marginY + 100, height - marginY)]
    ])

  const graph: SankeyGraph<InternalNodeDatum, InternalLinkDatum> = generator({
    nodes: activeNodes.map((n) => ({ ...n })),
    links: activeLinks.map((l) => ({ ...l }))
  })

  const maxY = Math.max(marginY + 40, height - marginY)
  const deltaByNodeId = new Map<string, number>()

  const layoutNodes: LayoutNode[] = graph.nodes.map((gn) => {
    const rawY0 = gn.y0 ?? marginY
    const rawY1 = gn.y1 ?? rawY0 + 10
    const nodeHeight = Math.max(4, rawY1 - rawY0)
    const desiredY0 = rawY0 + (gn.node.yOffset ?? 0)
    const clampedY0 = Math.min(Math.max(marginY, desiredY0), Math.max(marginY, maxY - nodeHeight))
    const clampedY1 = clampedY0 + nodeHeight
    deltaByNodeId.set(gn.id, clampedY0 - rawY0)

    return {
      id: gn.id,
      node: gn.node,
      x0: gn.x0 ?? marginX,
      y0: clampedY0,
      x1: gn.x1 ?? marginX + doc.settings.nodeWidth,
      y1: clampedY1,
      value: gn.value ?? 0,
      depth: gn.depth ?? 0,
      height: gn.height ?? 0,
      hasInflows: (gn.targetLinks?.length ?? 0) > 0,
      hasOutflows: (gn.sourceLinks?.length ?? 0) > 0
    }
  })

  const layoutNodeById = new Map<string, LayoutNode>()
  for (const ln of layoutNodes) {
    layoutNodeById.set(ln.id, ln)
  }

  const linkPath = sankeyLinkHorizontal()

  const layoutLinks: LayoutLink[] = graph.links.map((gl) => {
    const srcNode = gl.source as InternalNodeDatum & { x1?: number }
    const tgtNode = gl.target as InternalNodeDatum & { x0?: number }
    const source = layoutNodeById.get(srcNode.id)!
    const target = layoutNodeById.get(tgtNode.id)!
    const y0 = (gl.y0 ?? source.y0) + (deltaByNodeId.get(source.id) ?? 0)
    const y1 = (gl.y1 ?? target.y0) + (deltaByNodeId.get(target.id) ?? 0)

    const path =
      linkPath({
        ...gl,
        source: { ...srcNode, x1: source.x1 },
        target: { ...tgtNode, x0: target.x0 },
        y0,
        y1
      } as never) ?? ''

    return {
      id: gl.id,
      flow: gl.flow,
      source,
      target,
      width: Math.max(1, gl.width ?? 1),
      y0,
      y1,
      path,
      color: resolveFlowColor(gl.flow, source.node, target.node)
    }
  })

  return {
    nodes: layoutNodes,
    links: layoutLinks,
    resolved
  }
}
