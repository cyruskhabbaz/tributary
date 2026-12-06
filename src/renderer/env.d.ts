/// <reference types="vite/client" />
import type { BudgetApi } from '../shared/ipc'

declare global {
  interface Window {
    budgetApi?: BudgetApi
  }
}
