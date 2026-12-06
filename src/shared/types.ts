export type BudgetNodeKind = 'income' | 'hub' | 'category'

export interface BudgetNode {
  id: string
  name: string
  color: string
  kind: BudgetNodeKind
  yOffset?: number
}

export interface BudgetFlow {
  id: string
  sourceId: string
  targetId: string
  amount: number
  isRemainder?: boolean
  color?: string
}

export interface BudgetSettings {
  currency: string
  locale: string
  showPercentages: boolean
  nodeWidth: number
  nodePadding: number
  flowOpacity: number
  theme: 'light' | 'dark'
}

export interface BudgetDocument {
  id: string
  name: string
  updatedAt: string
  nodes: BudgetNode[]
  flows: BudgetFlow[]
  settings: BudgetSettings
}

export interface BudgetStoreFile {
  version: 1
  activeBudgetId: string
  budgets: BudgetDocument[]
}

const VALID_KINDS: Record<BudgetNodeKind, true> = {
  income: true,
  hub: true,
  category: true
}

export function isValidBudgetNode(value: unknown): value is BudgetNode {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const node = value as Record<string, unknown>
  return (
    typeof node.id === 'string' &&
    node.id.length > 0 &&
    typeof node.name === 'string' &&
    typeof node.color === 'string' &&
    typeof node.kind === 'string' &&
    node.kind in VALID_KINDS &&
    (node.yOffset === undefined || (typeof node.yOffset === 'number' && Number.isFinite(node.yOffset)))
  )
}
export function isValidBudgetFlow(value: unknown): value is BudgetFlow {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const flow = value as Record<string, unknown>
  return (
    typeof flow.id === 'string' &&
    flow.id.length > 0 &&
    typeof flow.sourceId === 'string' &&
    flow.sourceId.length > 0 &&
    typeof flow.targetId === 'string' &&
    flow.targetId.length > 0 &&
    typeof flow.amount === 'number' &&
    Number.isFinite(flow.amount) &&
    flow.amount >= 0 &&
    (flow.isRemainder === undefined || typeof flow.isRemainder === 'boolean') &&
    (flow.color === undefined || typeof flow.color === 'string')
  )
}

export function isValidBudgetSettings(value: unknown): value is BudgetSettings {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const s = value as Record<string, unknown>
  return (
    typeof s.currency === 'string' &&
    typeof s.locale === 'string' &&
    typeof s.showPercentages === 'boolean' &&
    typeof s.nodeWidth === 'number' &&
    Number.isFinite(s.nodeWidth) &&
    s.nodeWidth > 0 &&
    typeof s.nodePadding === 'number' &&
    Number.isFinite(s.nodePadding) &&
    s.nodePadding >= 0 &&
    typeof s.flowOpacity === 'number' &&
    Number.isFinite(s.flowOpacity) &&
    s.flowOpacity > 0 &&
    s.flowOpacity <= 1 &&
    (s.theme === 'light' || s.theme === 'dark')
  )
}
export function isValidBudgetDocument(value: unknown): value is BudgetDocument {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const doc = value as Record<string, unknown>
  return (
    typeof doc.id === 'string' &&
    doc.id.length > 0 &&
    typeof doc.name === 'string' &&
    typeof doc.updatedAt === 'string' &&
    Array.isArray(doc.nodes) &&
    doc.nodes.every(isValidBudgetNode) &&
    Array.isArray(doc.flows) &&
    doc.flows.every(isValidBudgetFlow) &&
    isValidBudgetSettings(doc.settings)
  )
}

export function isValidBudgetStore(value: unknown): value is BudgetStoreFile {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const store = value as Record<string, unknown>
  if (store.version !== 1) return false
  if (typeof store.activeBudgetId !== 'string' || store.activeBudgetId.length === 0) return false
  if (!Array.isArray(store.budgets) || store.budgets.length === 0) return false
  if (!store.budgets.every(isValidBudgetDocument)) return false
  return true
}
