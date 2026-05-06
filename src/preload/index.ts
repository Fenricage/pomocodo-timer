import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  notify: (title: string, body: string): Promise<void> => ipcRenderer.invoke('notify', title, body),
  recordCompletedSession: (
    mode: 'work' | 'shortBreak' | 'longBreak'
  ): Promise<boolean> => ipcRenderer.invoke('stats:record', mode),
  getStatistics: (): Promise<{
    totals: { work: number; shortBreak: number; longBreak: number }
    recentDays: Array<{
      date: string
      work: number
      shortBreak: number
      longBreak: number
    }>
  }> => ipcRenderer.invoke('stats:get'),
  resetStatistics: (): Promise<boolean> => ipcRenderer.invoke('stats:reset')
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
