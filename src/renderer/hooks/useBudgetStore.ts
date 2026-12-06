import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createDefaultStore, createSeedDocument, PRESET_COLORS } from '../../shared/seed'
import type {
  BudgetDocument,
  BudgetFlow,
  BudgetNode,
  BudgetSettings,
  BudgetStoreFile
} from '../../shared/types'
import { wouldCreateCycle } from '../lib/budgetGraph'

export type SaveStatus = 'loading' | 'saved' | 'saving' | 'error'

function createId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${prefix}-${rand}`
}

export function useBudgetStore() {
  const [store, setStore] = useState<BudgetStoreFile>(() => createDefaultStore())
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('loading')
  const [saveError, setSaveError] = useState<string | null>(null)
  const hydratedRef = useRef(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    async function hydrate() {
      try {
        if (window.budgetApi) {
          const loaded = await window.budgetApi.loadStore()
          if (!cancelled) {
            setStore(loaded)
          }
        }
      } catch (err) {
        if (!cancelled) {
          setSaveError(err instanceof Error ? err.message : 'Failed to load budgets')
        }
      } finally {
        if (!cancelled) {
          hydratedRef.current = true
          setSaveStatus('saved')
        }
      }
    }
    hydrate()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!hydratedRef.current) return
    if (!window.budgetApi) {
      setSaveStatus('saved')
      return
    }

    setSaveStatus('saving')
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
    }

    saveTimerRef.current = setTimeout(async () => {
      try {
        const res = await window.budgetApi!.saveStore(store)
        if (res.ok) {
          setSaveStatus('saved')
          setSaveError(null)
        } else {
          setSaveStatus('error')
          setSaveError(res.error)
        }
      } catch (err) {
        setSaveStatus('error')
        setSaveError(err instanceof Error ? err.message : 'Save failed')
      }
    }, 300)

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }
    }
  }, [store])

  const activeBudget = useMemo(() => {
    return store.budgets.find((b) => b.id === store.activeBudgetId) ?? store.budgets[0]
  }, [store])

  const mutateActiveBudget = useCallback((updater: (doc: BudgetDocument) => BudgetDocument) => {
    setStore((prev) => {
      const targetId = prev.budgets.some((b) => b.id === prev.activeBudgetId)
        ? prev.activeBudgetId
        : prev.budgets[0].id
      return {
        ...prev,
        budgets: prev.budgets.map((b) => {
          if (b.id !== targetId) return b
          const next = updater(b)
          return { ...next, updatedAt: new Date().toISOString() }
        })
      }
    })
  }, [])

  const selectBudget = useCallback((id: string) => {
    setStore((prev) => {
      if (!prev.budgets.some((b) => b.id === id)) return prev
      return { ...prev, activeBudgetId: id }
    })
  }, [])

  const createBudget = useCallback((name: string) => {
    const trimmed = name.trim() || 'New Budget'
    const doc = createSeedDocument(trimmed, createId('budget'))
    setStore((prev) => ({
      ...prev,
      activeBudgetId: doc.id,
      budgets: [...prev.budgets, doc]
    }))
  }, [])

  const duplicateBudget = useCallback((id: string) => {
    setStore((prev) => {
      const source = prev.budgets.find((b) => b.id === id)
      if (!source) return prev
      const copy: BudgetDocument = {
        ...structuredClone(source),
        id: createId('budget'),
        name: `${source.name} (Copy)`,
        updatedAt: new Date().toISOString()
      }
      return {
        ...prev,
        activeBudgetId: copy.id,
        budgets: [...prev.budgets, copy]
      }
    })
  }, [])

  const renameBudget = useCallback((id: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setStore((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b) =>
        b.id === id ? { ...b, name: trimmed, updatedAt: new Date().toISOString() } : b
      )
    }))
  }, [])

  const deleteBudget = useCallback((id: string) => {
    setStore((prev) => {
      if (prev.budgets.length <= 1) return prev
      const remaining = prev.budgets.filter((b) => b.id !== id)
      const nextActiveId = prev.activeBudgetId === id ? remaining[0].id : prev.activeBudgetId
      return {
        ...prev,
        activeBudgetId: nextActiveId,
        budgets: remaining
      }
    })
  }, [])

  const importBudget = useCallback((doc: BudgetDocument) => {
    setStore((prev) => {
      const collides = prev.budgets.some((b) => b.id === doc.id)
      const imported: BudgetDocument = {
        ...doc,
        id: collides ? createId('budget') : doc.id,
        updatedAt: new Date().toISOString()
      }
      return {
        ...prev,
        activeBudgetId: imported.id,
        budgets: [...prev.budgets, imported]
      }
    })
  }, [])

  const addIncome = useCallback(
    (name: string, amount: number, color?: string) => {
      mutateActiveBudget((doc) => {
        const hub = doc.nodes.find((n) => n.kind === 'hub')
        if (!hub) return doc
        const nodeId = createId('inc')
        const pickedColor = color ?? PRESET_COLORS[doc.nodes.length % PRESET_COLORS.length]
        const newNode: BudgetNode = {
          id: nodeId,
          name: name.trim() || 'Income',
          color: pickedColor,
          kind: 'income'
        }
        const newFlow: BudgetFlow = {
          id: createId('flow'),
          sourceId: nodeId,
          targetId: hub.id,
          amount: Math.max(0, Number.isFinite(amount) ? amount : 0)
        }
        return {
          ...doc,
          nodes: [...doc.nodes, newNode],
          flows: [...doc.flows, newFlow]
        }
      })
    },
    [mutateActiveBudget]
  )

  const addChildFlow = useCallback(
    (parentNodeId: string, name: string, amount: number, color?: string, isRemainder = false) => {
      mutateActiveBudget((doc) => {
        const parent = doc.nodes.find((n) => n.id === parentNodeId)
        if (!parent || parent.kind === 'income') return doc
        const nodeId = createId('cat')
        if (wouldCreateCycle(doc.flows, parentNodeId, nodeId)) return doc
        const pickedColor = color ?? PRESET_COLORS[doc.nodes.length % PRESET_COLORS.length]
        const newNode: BudgetNode = {
          id: nodeId,
          name: name.trim() || 'Category',
          color: pickedColor,
          kind: 'category'
        }
        const clearedFlows = isRemainder
          ? doc.flows.map((f) =>
              f.sourceId === parentNodeId && f.isRemainder ? { ...f, isRemainder: false } : f
            )
          : doc.flows
        const newFlow: BudgetFlow = {
          id: createId('flow'),
          sourceId: parentNodeId,
          targetId: nodeId,
          amount: isRemainder ? 0 : Math.max(0, Number.isFinite(amount) ? amount : 0),
          isRemainder: isRemainder || undefined
        }
        return {
          ...doc,
          nodes: [...doc.nodes, newNode],
          flows: [...clearedFlows, newFlow]
        }
      })
    },
    [mutateActiveBudget]
  )

  const updateNode = useCallback(
    (nodeId: string, patch: Partial<Pick<BudgetNode, 'name' | 'color' | 'yOffset'>>) => {
      mutateActiveBudget((doc) => ({
        ...doc,
        nodes: doc.nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n))
      }))
    },
    [mutateActiveBudget]
  )

  const updateFlow = useCallback(
    (flowId: string, patch: Partial<Pick<BudgetFlow, 'amount' | 'isRemainder' | 'color'>>) => {
      mutateActiveBudget((doc) => {
        const target = doc.flows.find((f) => f.id === flowId)
        if (!target) return doc

        return {
          ...doc,
          flows: doc.flows.map((f) => {
            if (f.id === flowId) {
              const next: BudgetFlow = { ...f, ...patch }
              if (patch.amount !== undefined) {
                next.amount = Math.max(0, Number.isFinite(patch.amount) ? patch.amount : 0)
              }
              if (patch.isRemainder === false) {
                delete next.isRemainder
              }
              if (patch.color === '') {
                delete next.color
              }
              return next
            }
            if (patch.isRemainder === true && f.sourceId === target.sourceId && f.isRemainder) {
              const { isRemainder: _removed, ...rest } = f
              return rest
            }
            return f
          })
        }
      })
    },
    [mutateActiveBudget]
  )

  const deleteNode = useCallback(
    (nodeId: string) => {
      mutateActiveBudget((doc) => {
        const target = doc.nodes.find((n) => n.id === nodeId)
        if (!target || target.kind === 'hub') return doc

        const remainingFlows = doc.flows.filter(
          (f) => f.sourceId !== nodeId && f.targetId !== nodeId
        )
        const connectedIds = new Set<string>()
        for (const f of remainingFlows) {
          connectedIds.add(f.sourceId)
          connectedIds.add(f.targetId)
        }
        const remainingNodes = doc.nodes.filter(
          (n) => n.id !== nodeId && (n.kind === 'hub' || connectedIds.has(n.id))
        )
        return {
          ...doc,
          nodes: remainingNodes,
          flows: remainingFlows
        }
      })
    },
    [mutateActiveBudget]
  )

  const deleteFlow = useCallback(
    (flowId: string) => {
      mutateActiveBudget((doc) => {
        const remainingFlows = doc.flows.filter((f) => f.id !== flowId)
        const connectedIds = new Set<string>()
        for (const f of remainingFlows) {
          connectedIds.add(f.sourceId)
          connectedIds.add(f.targetId)
        }
        const remainingNodes = doc.nodes.filter(
          (n) => n.kind === 'hub' || connectedIds.has(n.id)
        )
        return {
          ...doc,
          nodes: remainingNodes,
          flows: remainingFlows
        }
      })
    },
    [mutateActiveBudget]
  )

  const resetNodePositions = useCallback(() => {
    mutateActiveBudget((doc) => ({
      ...doc,
      nodes: doc.nodes.map(({ yOffset: _unused, ...rest }) => rest)
    }))
  }, [mutateActiveBudget])

  const updateSettings = useCallback(
    (patch: Partial<BudgetSettings>) => {
      mutateActiveBudget((doc) => ({
        ...doc,
        settings: { ...doc.settings, ...patch }
      }))
    },
    [mutateActiveBudget]
  )

  return {
    store,
    activeBudget,
    saveStatus,
    saveError,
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
  }
}
