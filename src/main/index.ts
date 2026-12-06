import { app, BrowserWindow, dialog, ipcMain, nativeImage } from 'electron'
import { readFile, writeFile } from 'fs/promises'
import { join } from 'path'
import { IPC_CHANNELS, type ExportResult, type ImportJsonResult } from '../shared/ipc'
import { isValidBudgetDocument, isValidBudgetStore, type BudgetDocument } from '../shared/types'
import { loadBudgetStore, saveBudgetStore } from './storage'

const ICON_PATH = join(__dirname, '../../resources/icon.png')

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    show: false,
    icon: ICON_PATH,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: process.platform === 'darwin' ? { x: 14, y: 14 } : undefined,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  win.on('ready-to-show', () => {
    win.show()
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

function registerIpcHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.LOAD_STORE, async () => {
    return loadBudgetStore()
  })

  ipcMain.handle(IPC_CHANNELS.SAVE_STORE, async (_event, store: unknown) => {
    if (!isValidBudgetStore(store)) {
      return { ok: false, error: 'Invalid budget store payload' }
    }
    try {
      await saveBudgetStore(store)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to save budget store' }
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.EXPORT_SVG,
    async (event, svgMarkup: string, defaultName: string): Promise<ExportResult> => {
      const win = BrowserWindow.fromWebContents(event.sender) ?? undefined
      const result = await dialog.showSaveDialog(win as BrowserWindow, {
        title: 'Export Sankey as SVG',
        defaultPath: `${defaultName}.svg`,
        filters: [{ name: 'SVG Image', extensions: ['svg'] }]
      })
      if (result.canceled || !result.filePath) {
        return { saved: false }
      }
      await writeFile(result.filePath, svgMarkup, 'utf-8')
      return { saved: true, path: result.filePath }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.EXPORT_PNG,
    async (event, dataUrl: string, defaultName: string): Promise<ExportResult> => {
      const win = BrowserWindow.fromWebContents(event.sender) ?? undefined
      const result = await dialog.showSaveDialog(win as BrowserWindow, {
        title: 'Export Sankey as PNG',
        defaultPath: `${defaultName}.png`,
        filters: [{ name: 'PNG Image', extensions: ['png'] }]
      })
      if (result.canceled || !result.filePath) {
        return { saved: false }
      }
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, '')
      await writeFile(result.filePath, Buffer.from(base64, 'base64'))
      return { saved: true, path: result.filePath }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.EXPORT_JSON,
    async (event, doc: BudgetDocument, defaultName: string): Promise<ExportResult> => {
      const win = BrowserWindow.fromWebContents(event.sender) ?? undefined
      const result = await dialog.showSaveDialog(win as BrowserWindow, {
        title: 'Export Budget as JSON',
        defaultPath: `${defaultName}.json`,
        filters: [{ name: 'JSON File', extensions: ['json'] }]
      })
      if (result.canceled || !result.filePath) {
        return { saved: false }
      }
      await writeFile(result.filePath, JSON.stringify(doc, null, 2), 'utf-8')
      return { saved: true, path: result.filePath }
    }
  )

  ipcMain.handle(IPC_CHANNELS.IMPORT_JSON, async (event): Promise<ImportJsonResult> => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? undefined
    const result = await dialog.showOpenDialog(win as BrowserWindow, {
      title: 'Import Budget JSON',
      properties: ['openFile'],
      filters: [{ name: 'JSON File', extensions: ['json'] }]
    })
    if (result.canceled || result.filePaths.length === 0) {
      return { ok: false, canceled: true }
    }
    try {
      const raw = await readFile(result.filePaths[0], 'utf-8')
      const parsed: unknown = JSON.parse(raw)
      if (!isValidBudgetDocument(parsed)) {
        return { ok: false, error: 'Selected JSON file is not a valid budget document.' }
      }
      return { ok: true, doc: parsed }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to read JSON file.' }
    }
  })
}

app.setName('Tributary')

app.whenReady().then(() => {
  if (process.platform === 'darwin' && app.dock) {
    const icon = nativeImage.createFromPath(ICON_PATH)
    if (!icon.isEmpty()) {
      app.dock.setIcon(icon)
    }
  }
  registerIpcHandlers()
  createMainWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
