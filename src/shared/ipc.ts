import type { BudgetDocument, BudgetStoreFile } from './types'

export interface SaveResult {
  ok: true
}

export interface SaveErrorResult {
  ok: false
  error: string
}

export interface ExportResult {
  saved: boolean
  path?: string
}

export type ImportJsonResult =
  | { ok: true; doc: BudgetDocument }
  | { ok: false; canceled?: boolean; error?: string }

export interface BudgetApi {
  loadStore(): Promise<BudgetStoreFile>
  saveStore(store: BudgetStoreFile): Promise<SaveResult | SaveErrorResult>
  exportSvg(svgMarkup: string, defaultName: string): Promise<ExportResult>
  exportPng(dataUrl: string, defaultName: string): Promise<ExportResult>
  exportJson(doc: BudgetDocument, defaultName: string): Promise<ExportResult>
  importJson(): Promise<ImportJsonResult>
}

export const IPC_CHANNELS = {
  LOAD_STORE: 'budget:loadStore',
  SAVE_STORE: 'budget:saveStore',
  EXPORT_SVG: 'budget:exportSvg',
  EXPORT_PNG: 'budget:exportPng',
  EXPORT_JSON: 'budget:exportJson',
  IMPORT_JSON: 'budget:importJson'
} as const
