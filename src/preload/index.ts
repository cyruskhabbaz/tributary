import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type BudgetApi } from '../shared/ipc'
import type { BudgetDocument, BudgetStoreFile } from '../shared/types'

const budgetApi: BudgetApi = {
  loadStore: () => ipcRenderer.invoke(IPC_CHANNELS.LOAD_STORE),
  saveStore: (store: BudgetStoreFile) => ipcRenderer.invoke(IPC_CHANNELS.SAVE_STORE, store),
  exportSvg: (svgMarkup: string, defaultName: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.EXPORT_SVG, svgMarkup, defaultName),
  exportPng: (dataUrl: string, defaultName: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.EXPORT_PNG, dataUrl, defaultName),
  exportJson: (doc: BudgetDocument, defaultName: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.EXPORT_JSON, doc, defaultName),
  importJson: () => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_JSON)
}

contextBridge.exposeInMainWorld('budgetApi', budgetApi)
