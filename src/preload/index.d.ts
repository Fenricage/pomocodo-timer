import { ElectronAPI } from '@electron-toolkit/preload'

interface AppAPI {
  notify: (title: string, body: string) => Promise<void>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: AppAPI
  }
}
