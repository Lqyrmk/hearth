<p align="center">
  <img src="./docs/icon.png" width="112" alt="hearth app icon" />
</p>

<h1 align="center">hearth</h1>

<p align="center">A personal todo app with a 52-week activity heatmap and a global capture window.</p>

<p align="center">English | <a href="./README.zh.md">中文</a></p>

![hearth Today view](./docs/preview-main.png)

![hearth detail drawer with the month calendar](./docs/preview-drawer.png)

## Install

Windows 10 / 11 x64: download the latest installer from [GitHub Releases](https://github.com/Lqyrmk/hearth/releases/latest) and run `hearth_<version>_x64-setup.exe` (NSIS, recommended) or `hearth_<version>_x64_en-US.msi`.

Data is stored locally in `%APPDATA%\app.hearth.desktop\hearth.db` and kept across upgrades. The installers are not code-signed yet, so Windows may show a SmartScreen warning.

## Features

- **Today** groups open todos into **Overdue**, **Leftovers** and **Today**, with deadlines and planned days shown as separate badges: deadlines read red when overdue, emphasised ink when due today and faint when later, while planned days stay muted.
- **Projects**: each project has its own bookmark colour, shown in the sidebar and beside its rows. Open a project and the bookmark moves next to the header, where the pencil renames, recolours or deletes it. Dates stay flush right, so rows without a project need no placeholder.
- **Global capture**: press `Ctrl+Shift+Space` in any app to add a todo. Matching an open title offers **View existing** or **Create anyway** inline.
- **52-week heatmap**: every created todo and every completion marks a day; completing an overdue todo asks whether to count today or backfill it.
- **Fast actions**: right-click a row (or press `Shift+F10`) to open details, complete, schedule for today or delete. Actions leave a bottom bar with **Undo**.
- **Detail drawer**: planned day, deadline, project and notes, with date-conflict hints and one-click fixes; date fields use a built-in month calendar.
- **Stats**: full-year activity heatmap coloured by the current theme.

## Projects

Create a project from the sidebar, pick one of six pastel bookmark colours or let hearth prefer a colour no other project uses, then rename, recolour or delete it from the pencil on a sidebar row or in the project header. Deleting a project keeps all of its todos and simply sets them back to no project.

![hearth six pastel bookmark colours in the sidebar across four theme variants](./docs/preview-colors.png)

![hearth project dialog in light and dark mode](./docs/preview-projects.png)

## Themes

Six colour schemes — **Ember** (default), **Mist**, **Moss**, **Celadon**, **Rose** and **Mono** — each with light and dark variants. The theme button at the bottom of the sidebar opens a palette panel where every card shows a mini app preview and five colour swatches; picking one applies it live across the app and the capture window. Light, dark and follow-system modes live in the same panel.

![hearth theme picker in light and dark mode, with six colour schemes](./docs/preview-themes.png)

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

Built with Tauri 2 (Rust handles only windows, the global hotkey and exit), React 19, TypeScript, Vite, Tailwind CSS v4, SQLite (`tauri-plugin-sql`) and Drizzle ORM. All business logic is TypeScript; project rules are in [AGENTS.md](./AGENTS.md).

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
