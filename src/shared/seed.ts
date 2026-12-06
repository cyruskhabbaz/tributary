import type { BudgetDocument, BudgetSettings, BudgetStoreFile } from './types'

export const DEFAULT_SETTINGS: BudgetSettings = {
  currency: 'USD',
  locale: 'en-US',
  showPercentages: false,
  nodeWidth: 16,
  nodePadding: 20,
  flowOpacity: 0.42,
  theme: 'light'
}

export const PRESET_COLORS = [
  '#d673b8',
  '#7f7f7f',
  '#1b4965',
  '#b5bd3a',
  '#52b6c7',
  '#3b73b9',
  '#f28529',
  '#8a4f9e',
  '#389826',
  '#e11d48',
  '#0d9488',
  '#6366f1'
]

export function createSeedDocument(name = 'Monthly Budget', id = 'budget-default'): BudgetDocument {
  return {
    id,
    name,
    updatedAt: new Date().toISOString(),
    settings: { ...DEFAULT_SETTINGS },
    nodes: [
      { id: 'wages', name: 'Wages', color: '#d673b8', kind: 'income' },
      { id: 'other-income', name: 'Other', color: '#7f7f7f', kind: 'income' },
      { id: 'budget', name: 'Budget', color: '#1b4965', kind: 'hub' },
      { id: 'taxes', name: 'Taxes', color: '#b5bd3a', kind: 'category' },
      { id: 'housing', name: 'Housing', color: '#52b6c7', kind: 'category' },
      { id: 'food', name: 'Food', color: '#3b73b9', kind: 'category' },
      { id: 'transportation', name: 'Transportation', color: '#f28529', kind: 'category' },
      { id: 'other-necessities', name: 'Other Necessities', color: '#8c8c8c', kind: 'category' },
      { id: 'savings', name: 'Savings', color: '#389826', kind: 'category' }
    ],
    flows: [
      { id: 'f-wages', sourceId: 'wages', targetId: 'budget', amount: 1500 },
      { id: 'f-other-income', sourceId: 'other-income', targetId: 'budget', amount: 250 },
      { id: 'f-taxes', sourceId: 'budget', targetId: 'taxes', amount: 450 },
      { id: 'f-housing', sourceId: 'budget', targetId: 'housing', amount: 420 },
      { id: 'f-food', sourceId: 'budget', targetId: 'food', amount: 400 },
      { id: 'f-transportation', sourceId: 'budget', targetId: 'transportation', amount: 255 },
      {
        id: 'f-other-necessities',
        sourceId: 'budget',
        targetId: 'other-necessities',
        amount: 160,
        color: '#8a4f9e'
      },
      {
        id: 'f-savings',
        sourceId: 'budget',
        targetId: 'savings',
        amount: 0,
        isRemainder: true
      }
    ]
  }
}

export function createDefaultStore(): BudgetStoreFile {
  const doc = createSeedDocument()
  return {
    version: 1,
    activeBudgetId: doc.id,
    budgets: [doc]
  }
}
