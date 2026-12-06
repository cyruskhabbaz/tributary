import type { BudgetSettings } from '../../shared/types'

export function formatCurrency(value: number, settings: Pick<BudgetSettings, 'currency' | 'locale'>): string {
  try {
    return new Intl.NumberFormat(settings.locale || 'en-US', {
      style: 'currency',
      currency: settings.currency || 'USD',
      maximumFractionDigits: value % 1 === 0 ? 0 : 2
    }).format(value)
  } catch {
    const rounded = value % 1 === 0 ? value.toFixed(0) : value.toFixed(2)
    return `$${rounded}`
  }
}

export function formatPercent(value: number, total: number): string {
  if (total <= 0) return '0%'
  const pct = (value / total) * 100
  return `${pct >= 10 || pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`
}
