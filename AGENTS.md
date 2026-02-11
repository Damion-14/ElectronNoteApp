# Repository Guidelines

## Project Structure & Module Organization
This repository is a minimal Electron app with all runtime code in `src/`.
`src/main.js` is the main process entry and owns window creation and IPC handlers.
`src/preload.js` defines the secure renderer bridge with `contextBridge`.
`src/renderer.js` runs renderer-side startup logic.
`src/index.html` is the renderer HTML shell.
Keep new application code under `src/` and avoid placing runtime logic in the repository root.

## Build, Test, and Development Commands
Use npm scripts from the repository root:
- `npm install`: install dependencies from `package-lock.json`.
- `npm start`: launch the app with `electron .` for local development.
- `npm test`: currently a placeholder script that exits with an error; replace it when a real test runner is added.
Example workflow: run `npm start`, then verify startup behavior after editing `src/main.js` or `src/preload.js`.

## Coding Style & Naming Conventions
Use JavaScript with CommonJS modules (`require`/`module.exports`) to match the current codebase.
Follow existing style conventions:
- 2-space indentation.
- Single quotes for strings.
- No semicolons unless required for correctness.
- `camelCase` for variables/functions (example: `createWindow`).
- Clear file roles by process (`main`, `preload`, `renderer`).
For new IPC channels, use explicit names (for example, `app:ping`, `settings:get`) to keep boundaries readable.

## Testing Guidelines
No automated test framework is configured yet.
Until one is added, use manual smoke testing:
1. Run `npm start`.
2. Confirm the Electron window opens without console errors.
3. Confirm preload-exposed APIs respond correctly (for example, `ping` returns `pong`).
When adding automation, place tests as `*.test.js` near source files or under `src/__tests__/`, and update `npm test` accordingly.

## Commit & Pull Request Guidelines
The repository currently has no commit history, so no established commit convention exists yet.
Adopt concise, imperative commit messages with optional scope, such as `feat(preload): expose app version`.
Each pull request should include:
1. A short summary of what changed and why.
2. Manual test steps and observed results.
3. Screenshot or GIF evidence for UI-visible changes.
4. Linked issue/task reference when applicable.
