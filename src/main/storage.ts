import { app } from 'electron'
import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import { dirname, join } from 'path'
import { createDefaultStore } from '../shared/seed'
import { isValidBudgetStore, type BudgetStoreFile } from '../shared/types'

export function getStoreFilePath(): string {
  return join(app.getPath('userData'), 'budgets.json')
}

export async function loadBudgetStore(): Promise<BudgetStoreFile> {
  const filePath = getStoreFilePath()
  try {
    const raw = await readFile(filePath, 'utf-8')
    const parsed: unknown = JSON.parse(raw)
    if (isValidBudgetStore(parsed)) {
      const hasActive = parsed.budgets.some((b) => b.id === parsed.activeBudgetId)
      if (!hasActive) {
        return { ...parsed, activeBudgetId: parsed.budgets[0].id }
      }
      return parsed
    }
  } catch {
    // Missing or unreadable file falls back to default seed
  }
  const fallback = createDefaultStore()
  await saveBudgetStore(fallback).catch(() => {})
  return fallback
}

export async function saveBudgetStore(store: BudgetStoreFile): Promise<void> {
  const filePath = getStoreFilePath()
  const tmpPath = `${filePath}.tmp`
  await mkdir(dirname(filePath), { recursive: true })
  await writeFile(tmpPath, JSON.stringify(store, null, 2), 'utf-8')
  await rename(tmpPath, filePath)
}
