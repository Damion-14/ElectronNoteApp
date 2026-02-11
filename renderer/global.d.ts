interface VersionsApi {
  node: () => string
  chrome: () => string
  electron: () => string
  ping: () => Promise<string>
}

interface NoteRow {
  id: number
  title: string
  note: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

interface NotesApi {
  add: (input: { title: string; note: string }) => Promise<{ id: number }>
  update: (input: { id: number; title: string; note: string }) => Promise<{ ok: true }>
  delete: (id: number) => Promise<{ ok: true }>
  list: () => Promise<NoteRow[]>
}

interface WindowControlsApi {
  minimize: () => Promise<{ ok: true }>
  close: () => Promise<{ ok: true }>
  quit: () => Promise<{ ok: true }>
}

interface Window {
  versions: VersionsApi
  notes: NotesApi
  windowControls: WindowControlsApi
}
