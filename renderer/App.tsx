import { useEffect, useRef, useState } from 'react'

function App() {
  const [notes, setNotes] = useState<NoteRow[]>([])
  const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null)
  const [contextMenu, setContextMenu] = useState<{ noteId: number; x: number; y: number } | null>(null)
  const [title, setTitle] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [isCreating, setIsCreating] = useState<boolean>(false)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [isDeleting, setIsDeleting] = useState<boolean>(false)
  const [statusMessage, setStatusMessage] = useState<string>('')
  const [isFileMenuOpen, setIsFileMenuOpen] = useState<boolean>(false)
  const fileMenuRef = useRef<HTMLDivElement | null>(null)
  const selectedNote = notes.find((item) => item.id === selectedNoteId) ?? null

  const loadNotes = async (preferredSelectionId?: number): Promise<void> => {
    const rows = await window.notes.list()
    setNotes(rows)

    const targetId = preferredSelectionId ?? selectedNoteId
    const selected = rows.find((item) => item.id === targetId) ?? rows[0] ?? null

    if (!selected) {
      setSelectedNoteId(null)
      setTitle('')
      setNote('')
      return
    }

    setSelectedNoteId(selected.id)
    setTitle(selected.title)
    setNote(selected.note)
  }

  const selectNote = (selected: NoteRow): void => {
    setSelectedNoteId(selected.id)
    setTitle(selected.title)
    setNote(selected.note)
    setStatusMessage('')
    setContextMenu(null)
    setIsFileMenuOpen(false)
  }

  const handleCreateNote = async (): Promise<void> => {
    setStatusMessage('')
    setContextMenu(null)
    setIsFileMenuOpen(false)
    setIsCreating(true)

    try {
      const created = await window.notes.add({ title: 'Untitled', note: '' })
      await loadNotes(created.id)
      setStatusMessage('New note created.')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Failed to create note.')
    } finally {
      setIsCreating(false)
    }
  }

  useEffect(() => {
    void loadNotes()
  }, [])

  useEffect(() => {
    if (!contextMenu) {
      return
    }

    const closeContextMenu = (): void => {
      setContextMenu(null)
    }

    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setContextMenu(null)
      }
    }

    window.addEventListener('click', closeContextMenu)
    window.addEventListener('blur', closeContextMenu)
    window.addEventListener('keydown', closeOnEscape)

    return () => {
      window.removeEventListener('click', closeContextMenu)
      window.removeEventListener('blur', closeContextMenu)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [contextMenu])

  useEffect(() => {
    if (!isFileMenuOpen) {
      return
    }

    const closeOnOutsideClick = (event: MouseEvent): void => {
      if (!fileMenuRef.current) {
        return
      }

      if (fileMenuRef.current.contains(event.target as Node)) {
        return
      }

      setIsFileMenuOpen(false)
    }

    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setIsFileMenuOpen(false)
      }
    }

    window.addEventListener('mousedown', closeOnOutsideClick)
    window.addEventListener('keydown', closeOnEscape)

    return () => {
      window.removeEventListener('mousedown', closeOnOutsideClick)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [isFileMenuOpen])

  const handleSave = async (): Promise<void> => {
    if (!selectedNoteId) {
      setStatusMessage('Select or create a note first.')
      return
    }

    setStatusMessage('')
    setContextMenu(null)
    setIsFileMenuOpen(false)
    setIsSaving(true)

    try {
      await window.notes.update({
        id: selectedNoteId,
        title,
        note
      })
      await loadNotes(selectedNoteId)
      setStatusMessage('Note saved.')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Failed to save note.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteNote = async (noteId: number): Promise<void> => {
    setStatusMessage('')
    setContextMenu(null)
    setIsFileMenuOpen(false)
    setIsDeleting(true)

    try {
      await window.notes.delete(noteId)

      const fallbackSelectionId = selectedNoteId === noteId ? undefined : selectedNoteId ?? undefined
      await loadNotes(fallbackSelectionId)
      setStatusMessage('Note deleted.')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Failed to delete note.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <main className="app-shell">
      <div className="app-backdrop" />
      <div className="bg-shape bg-shape-one" />
      <div className="bg-shape bg-shape-two" />
      <header className="window-topbar">
        <div className="window-drag-region">
          <div className="window-left-controls">
            <div
              className="file-menu-wrap"
              ref={fileMenuRef}
            >
              <button
                type="button"
                className={`file-menu-trigger ${isFileMenuOpen ? 'is-open' : ''}`}
                onClick={() => setIsFileMenuOpen((value) => !value)}
              >
                File
              </button>
              {isFileMenuOpen && (
                <div className="file-menu-dropdown">
                  <button
                    type="button"
                    className="file-menu-item"
                    disabled={isCreating}
                    onClick={() => void handleCreateNote()}
                  >
                    New Note
                  </button>
                  <button
                    type="button"
                    className="file-menu-item"
                    disabled={!selectedNoteId || isSaving}
                    onClick={() => void handleSave()}
                  >
                    Save Note
                  </button>
                  <button
                    type="button"
                    className="file-menu-item"
                    onClick={() => void window.windowControls.quit()}
                  >
                    Exit App
                  </button>
                </div>
              )}
            </div>
            <p className="window-app-name">Friendly Notes</p>
          </div>
        </div>
        <div className="window-buttons">
          <button
            type="button"
            className="window-btn"
            onClick={() => void window.windowControls.minimize()}
            aria-label="Minimize window"
          >
            -
          </button>
          <button
            type="button"
            className="window-btn danger"
            onClick={() => void window.windowControls.close()}
            aria-label="Close window"
          >
            x
          </button>
        </div>
      </header>
      <div className="notes-layout">
        <section className="editor-panel">
          <header className="editor-header">
            <div className="title-block">
              <h1 className="editor-title">Friendly Notes</h1>
              <p className="editor-subtitle">Capture ideas quickly and keep everything organized in one calm workspace.</p>
            </div>
            <div className="meta-pills">
              <span className="meta-pill">{notes.length} {notes.length === 1 ? 'note' : 'notes'}</span>
              <span className="meta-pill">{selectedNote ? 'Editing note' : 'No note selected'}</span>
            </div>
          </header>

          {!selectedNoteId ? (
            <div className="editor-empty">
              <h2 className="editor-empty-title">Start your next note</h2>
              <p className="editor-empty-copy">Create a note from the sidebar or use the button below to begin.</p>
              <button
                type="button"
                disabled={isCreating}
                onClick={() => void handleCreateNote()}
                className="new-note-btn"
              >
                {isCreating ? 'Creating...' : 'Create First Note'}
              </button>
            </div>
          ) : (
            <form
              className="editor-form"
              onSubmit={(event) => {
                event.preventDefault()
                void handleSave()
              }}
            >
              <label className="field-group">
                <span className="field-label">Title</span>
                <input
                  className="note-title-input"
                  placeholder="Give your note a title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <label className="field-group">
                <span className="field-label">Body</span>
                <textarea
                  className="note-body-input"
                  placeholder="Write your note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </label>
              <div className="editor-actions">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="save-btn"
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
                <p className="editor-updated-at">
                  Last updated: {selectedNote ? new Date(selectedNote.updated_at).toLocaleString() : '-'}
                </p>
              </div>
            </form>
          )}

          {statusMessage && <p className="status-message">{statusMessage}</p>}
        </section>

        <aside className="sidebar-panel">
          <div className="sidebar-header">
            <h2>Your Notes</h2>
            <button
              type="button"
              disabled={isCreating}
              onClick={() => void handleCreateNote()}
              className="new-note-btn"
            >
              {isCreating ? 'Creating...' : 'New Note'}
            </button>
          </div>

          <p className="sidebar-hint">Right-click any note to open quick actions.</p>

          <ul className="note-list">
            {notes.length === 0 && (
              <li className="empty-list-state">
                <p>No notes yet.</p>
                <p>Create one to get started.</p>
              </li>
            )}
            {notes.map((item) => {
              const isSelected = item.id === selectedNoteId

              return (
                <li
                  key={item.id}
                  onClick={() => selectNote(item)}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    const menuWidth = 160
                    const menuHeight = 44
                    const x = Math.min(event.clientX, window.innerWidth - menuWidth - 8)
                    const y = Math.min(event.clientY, window.innerHeight - menuHeight - 8)

                    selectNote(item)
                    setContextMenu({ noteId: item.id, x, y })
                  }}
                  className={`note-item ${isSelected ? 'selected' : ''} ${isDeleting ? 'is-busy' : ''}`}
                >
                  <div className="note-item-top">
                    <p className="note-item-title">{item.title || 'Untitled'}</p>
                    <span className="note-item-dot" />
                  </div>
                  <p className="note-item-preview">{item.note || '(empty note)'}</p>
                  <p className="note-item-date">{new Date(item.updated_at).toLocaleString()}</p>
                </li>
              )
            })}
          </ul>
        </aside>

        {contextMenu && (
          <div
            className="context-menu"
            style={{ left: contextMenu.x, top: contextMenu.y }}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="context-menu-item danger"
              onClick={() => void handleDeleteNote(contextMenu.noteId)}
            >
              Delete Note
            </button>
          </div>
        )}
      </div>
    </main>
  )
}

export default App
