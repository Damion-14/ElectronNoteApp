import { contextBridge, ipcRenderer } from 'electron'

type NoteInput = {
  title: string
  note: string
}

type NoteRow = {
  id: number
  title: string
  note: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

contextBridge.exposeInMainWorld('versions', {
  node: () => process.versions.node,
  chrome: () => process.versions.chrome,
  electron: () => process.versions.electron,
  ping: () => ipcRenderer.invoke('ping') as Promise<string>
})

contextBridge.exposeInMainWorld('notes', {
  add: (input: NoteInput) => ipcRenderer.invoke('notes:add', input) as Promise<{ id: number }>,
  update: (input: { id: number; title: string; note: string }) =>
    ipcRenderer.invoke('notes:update', input) as Promise<{ ok: true }>,
  delete: (id: number) => ipcRenderer.invoke('notes:delete', { id }) as Promise<{ ok: true }>,
  list: () => ipcRenderer.invoke('notes:list') as Promise<NoteRow[]>
})

contextBridge.exposeInMainWorld('windowControls', {
  minimize: () => ipcRenderer.invoke('window:minimize') as Promise<{ ok: true }>,
  close: () => ipcRenderer.invoke('window:close') as Promise<{ ok: true }>,
  quit: () => ipcRenderer.invoke('window:quit') as Promise<{ ok: true }>
})
