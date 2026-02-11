# Electron + React + TypeScript

This project is a desktop app built with Electron (main process), React (renderer UI), TypeScript, Vite, and Tailwind CSS.

## Prerequisites

- Node.js 20+ (recommended)
- npm

## Getting Started

Install dependencies:

```bash
npm install
```

Start development mode:

```bash
npm start
```

`npm start` runs three processes in parallel:
- `dev:renderer`: starts the Vite dev server at `http://localhost:5173`
- `dev:electron:build`: compiles Electron TypeScript files in watch mode
- `dev:electron:run`: waits for Vite + compiled Electron output, then launches Electron

Useful commands:

```bash
npm run typecheck
npm run build
```

## How Rendering Works

The screen is rendered through this flow:

1. Electron boots from `dist/electron/main.js` (compiled from `src/main.ts`).
2. `src/main.ts` creates a `BrowserWindow`.
3. In development, the window loads `http://localhost:5173` (Vite).
4. Vite serves `renderer/index.html`, which contains `<div id="root"></div>` and loads `renderer/main.tsx`.
5. `renderer/main.tsx` mounts `renderer/App.tsx` into `#root` with React.
6. Tailwind styles are enabled by importing `renderer/styles.css` (which imports `tailwindcss`).

## Electron Preload and IPC

- `src/preload.ts` exposes a safe API on `window.versions` using `contextBridge`.
- `src/main.ts` registers `ipcMain.handle('ping', () => 'pong')`.
- `renderer/App.tsx` calls `window.versions.ping()` and displays the response.

This keeps Node/Electron APIs out of the renderer while still allowing controlled communication.

## Project Structure

```text
src/
  main.ts       # Electron main process
  preload.ts    # Secure renderer bridge
renderer/
  index.html    # Renderer HTML shell
  main.tsx      # React entry
  App.tsx       # UI
  styles.css    # Tailwind import
```
