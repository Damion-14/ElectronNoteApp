import { app, BrowserWindow, Menu, ipcMain } from 'electron/main'
import fs from 'node:fs'
import path from 'node:path'

type SqliteRunResult = {
  lastID: number
  changes: number
}

type SqliteDatabase = {
  run: (
    sql: string,
    params: unknown[],
    callback: (this: SqliteRunResult, err: Error | null) => void
  ) => void
  all: (sql: string, params: unknown[], callback: (err: Error | null, rows: unknown[]) => void) => void
  close: () => void
}

type SqliteModule = {
  Database: new (filename: string) => SqliteDatabase
}

const sqlite3 = require('sqlite3') as SqliteModule

type NoteRow = {
  id: number
  title: string
  note: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

let db: SqliteDatabase | null = null

const getDatabase = (): SqliteDatabase => {
  if (db) {
    return db
  }

  const dbDirectory = app.getPath('userData')
  fs.mkdirSync(dbDirectory, { recursive: true })

  db = new sqlite3.Database(path.join(dbDirectory, 'app.db'))
  return db
}

const runQuery = (sql: string, params: unknown[] = []): Promise<{ lastID: number; changes: number }> =>
  new Promise((resolve, reject) => {
    getDatabase().run(sql, params, function (this: SqliteRunResult, err: Error | null) {
      if (err) {
        reject(err)
        return
      }

      resolve({ lastID: this.lastID, changes: this.changes })
    })
  })

const allQuery = <T>(sql: string, params: unknown[] = []): Promise<T[]> =>
  new Promise((resolve, reject) => {
    getDatabase().all(sql, params, (err: Error | null, rows: unknown[]) => {
      if (err) {
        reject(err)
        return
      }

      resolve(rows as T[])
    })
  })

const initializeDatabase = async (): Promise<void> => {
  await runQuery(`
    CREATE TABLE IF NOT EXISTS notes (
      title TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    )
  `)
}

const registerIpcHandlers = (): void => {
  ipcMain.handle('ping', () => 'pong')
  ipcMain.handle('window:minimize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)

    if (!win) {
      throw new Error('window not found')
    }

    win.minimize()
    return { ok: true }
  })

  ipcMain.handle('window:close', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)

    if (!win) {
      throw new Error('window not found')
    }

    win.close()
    return { ok: true }
  })

  ipcMain.handle('window:quit', () => {
    app.quit()
    return { ok: true }
  })

  ipcMain.handle('notes:add', async (_event, input: { title: string; note: string }) => {
    const title = input.title.trim() || 'Untitled'
    const note = input.note.trim()

    const now = new Date().toISOString()
    const result = await runQuery(
      `
        INSERT INTO notes (title, note, created_at, updated_at, deleted_at)
        VALUES (?, ?, ?, ?, NULL)
      `,
      [title, note, now, now]
    )

    return { id: result.lastID }
  })

  ipcMain.handle('notes:update', async (_event, input: { id: number; title: string; note: string }) => {
    if (!Number.isInteger(input.id)) {
      throw new Error('invalid note id')
    }

    const title = input.title.trim() || 'Untitled'
    const note = input.note.trim()
    const now = new Date().toISOString()

    const result = await runQuery(
      `
        UPDATE notes
        SET title = ?, note = ?, updated_at = ?
        WHERE rowid = ? AND deleted_at IS NULL
      `,
      [title, note, now, input.id]
    )

    if (result.changes === 0) {
      throw new Error('note not found')
    }

    return { ok: true }
  })

  ipcMain.handle('notes:delete', async (_event, input: { id: number }) => {
    if (!Number.isInteger(input.id)) {
      throw new Error('invalid note id')
    }

    const now = new Date().toISOString()

    const result = await runQuery(
      `
        UPDATE notes
        SET deleted_at = ?, updated_at = ?
        WHERE rowid = ? AND deleted_at IS NULL
      `,
      [now, now, input.id]
    )

    if (result.changes === 0) {
      throw new Error('note not found')
    }

    return { ok: true }
  })

  ipcMain.handle('notes:list', async () => {
    const rows = await allQuery<NoteRow>(
      `
        SELECT rowid AS id, title, note, created_at, updated_at, deleted_at
        FROM notes
        WHERE deleted_at IS NULL
        ORDER BY datetime(updated_at) DESC, rowid DESC
      `
    )

    return rows
  })
}

const createWindow = (): void => {
  const win = new BrowserWindow({
    width: 980,
    height: 700,
    minWidth: 780,
    minHeight: 560,
    frame: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  })
  win.removeMenu()

  if (app.isPackaged) {
    void win.loadFile(path.join(__dirname, '../renderer/index.html'))
    return
  }

  void win.loadURL('http://localhost:5173')
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null)
  await initializeDatabase()
  registerIpcHandlers()
  createWindow()
})

app.on('before-quit', () => {
  db?.close()
  db = null
})
