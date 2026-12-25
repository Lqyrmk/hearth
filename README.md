# hearth

English | [中文](./README.zh.md)

A personal todo app with a 52-week activity heatmap and a global capture window.

![hearth Today view](./docs/preview-main.png)

![hearth detail drawer with the month calendar](./docs/preview-drawer.png)

## Features

- **Today** groups open todos into **Overdue**, **Leftovers** and **Today**, so the urgent things are always at the top. Deadlines and planned days are shown as separate, colour-coded badges.
- **Global capture**: press `Ctrl+Shift+Space` in any app to add a todo without switching windows. Matching an open title shows an inline notice with **View existing** / **Create anyway**.
- **52-week heatmap**: every created todo and every completion adds a mark to its day. Completing an overdue todo asks whether it was finished today or backfilled to its planned day / deadline.
- **Fast actions**: right-click any row (or press `Shift+F10`) for details, complete, schedule for today and delete. Every action leaves a bottom feedback bar with **Undo**.
- **Detail drawer**: planned day, deadline, project and notes, with date-conflict hints and one-click fixes. Date fields use a built-in month calendar.
- **Themes**: six colour schemes — **Ember**, **Mist**, **Moss**, **Celadon**, **Rose** and **Mono** — each with light and dark variants. The theme button in the sidebar opens a palette panel where every card shows a mini app preview and five colour swatches; picking one applies it live across the app and the capture window. Light, dark or follow-system modes are in the same panel.
- **Stats**: full-year heatmap in Stats, coloured by the current theme.

## Install

Windows 10 / 11 x64: download the latest installer from [GitHub Releases](https://github.com/Lqyrmk/hearth/releases/latest) and run `hearth_<version>_x64-setup.exe` (NSIS, recommended) or `hearth_<version>_x64_en-US.msi`.

Data is stored locally in `%APPDATA%\app.hearth.desktop\hearth.db` and kept across upgrades. The installers are not code-signed yet, so Windows may show a SmartScreen warning.

## Keyboard

| Key | Action |
|---|---|
| `Ctrl+Shift+Space` | Global capture (any app) |
| `J` / `K` | Move selection |
| `Space` | Complete / uncomplete |
| `Enter` | Open details |
| `T` | Schedule for today |
| `Delete` | Delete |
| `Shift+F10` / `Menu` | Row action menu |
| `←` `→` `↑` `↓` / `PageUp` `PageDown` | Move / change month in the date picker |
| `Esc` | Close the picker, menu or details |

## Development

Built with Tauri 2 (Rust handles only the window, global hotkey and exit), React 19, TypeScript, Vite, Tailwind CSS v4, SQLite (`tauri-plugin-sql`) and Drizzle ORM. All business logic is TypeScript; project rules are in [AGENTS.md](./AGENTS.md).

```bash
pnpm install
pnpm tauri dev        # dev app with its own database
pnpm test             # domain unit tests
pnpm typecheck
pnpm build            # frontend bundle
pnpm tauri build      # Windows installers
```

- Dev runs as `app.hearth.desktop.dev`, with its data in `%APPDATA%\app.hearth.desktop.dev\hearth.db`, so it never touches the installed app's database. Do not run dev and the installed app at the same time — both register `Ctrl+Shift+Space`.
- If `pnpm tauri build` stalls downloading WiX / NSIS, set `HTTP_PROXY` / `HTTPS_PROXY` first (for example `http://127.0.0.1:7897`).
