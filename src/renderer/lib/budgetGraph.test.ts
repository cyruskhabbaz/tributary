import { describe, expect, it } from 'vitest'
import { createSeedDocument } from '../../shared/seed'
import { buildSankeyLayout, resolveBudgetFlows, wouldCreateCycle } from './budgetGraph'

describe('resolveBudgetFlows', () => {
  it('computes remainder savings = 65 on the default seed budget', () => {
    const doc = createSeedDocument()
    const resolved = resolveBudgetFlows(doc.nodes, doc.flows)

    expect(resolved.summary.totalIncome).toBe(1750)
    expect(resolved.summary.totalAllocated).toBe(1750)
    expect(resolved.summary.unallocated).toBe(0)
    expect(resolved.summary.totalDeficit).toBe(0)

    const savings = resolved.flows.find((f) => f.id === 'f-savings')
    expect(savings?.resolvedAmount).toBe(65)
  })

  it('detects deficit and clamps remainder to 0 when fixed outflows exceed income', () => {
    const doc = createSeedDocument()
    const food = doc.flows.find((f) => f.id === 'f-food')!
    food.amount = 500 // +100 -> fixed outflows = 1785 > 1750

    const resolved = resolveBudgetFlows(doc.nodes, doc.flows)
    const savings = resolved.flows.find((f) => f.id === 'f-savings')

    expect(savings?.resolvedAmount).toBe(0)
    expect(resolved.deficitByNode.get('budget')).toBe(35)
    expect(resolved.summary.totalDeficit).toBe(35)
  })

  it('propagates remainder across multi-level subcategory flows', () => {
    const doc = createSeedDocument()
    doc.nodes.push(
      { id: 'rent', name: 'Rent', color: '#0ea5e9', kind: 'category' },
      { id: 'utilities', name: 'Utilities', color: '#38bdf8', kind: 'category' }
    )
    doc.flows.push(
      { id: 'f-rent', sourceId: 'housing', targetId: 'rent', amount: 300 },
      { id: 'f-utilities', sourceId: 'housing', targetId: 'utilities', amount: 0, isRemainder: true }
    )

    const resolved = resolveBudgetFlows(doc.nodes, doc.flows)
    const utilities = resolved.flows.find((f) => f.id === 'f-utilities')
    expect(utilities?.resolvedAmount).toBe(120)
  })
})

describe('wouldCreateCycle', () => {
  it('detects self-loops and transitive cycles', () => {
    const doc = createSeedDocument()
    expect(wouldCreateCycle(doc.flows, 'budget', 'budget')).toBe(true)
    expect(wouldCreateCycle(doc.flows, 'housing', 'wages')).toBe(true)
    expect(wouldCreateCycle(doc.flows, 'housing', 'budget')).toBe(true)
    expect(wouldCreateCycle(doc.flows, 'housing', 'food')).toBe(false)
  })
})

describe('buildSankeyLayout', () => {
  it('generates valid node coordinates and link paths for the seed budget', () => {
    const doc = createSeedDocument()
    const layout = buildSankeyLayout(doc, 1000, 640)

    expect(layout.nodes).toHaveLength(9)
    expect(layout.links).toHaveLength(8)

    for (const node of layout.nodes) {
      expect(node.x1).toBeGreaterThan(node.x0)
      expect(node.y1).toBeGreaterThan(node.y0)
    }

    for (const link of layout.links) {
      expect(link.path.startsWith('M')).toBe(true)
      expect(link.width).toBeGreaterThan(0)
    }

    const otherNecLink = layout.links.find((l) => l.id === 'f-other-necessities')
    expect(otherNecLink?.color).toBe('#8a4f9e')

    const wagesLink = layout.links.find((l) => l.id === 'f-wages')
    expect(wagesLink?.color).toBe('#d673b8')
  })
})
