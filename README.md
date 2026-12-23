# hearth

English | [中文](./README.zh.md)

A personal todo list. The idea is simple: Markdown works for notes, but you still need something that answers **"have I been making progress lately?"** — so hearth comes with a 52-week activity heatmap: every todo created or completed adds one mark to that day.

When you complete a todo whose planned day or deadline is already in the past, hearth asks whether it was **completed late** (recorded as completed today) or **completed on time** (backfilled to the planned day, or to the deadline when the planned day is not in the past). Whichever day you pick is both the day counted in the heatmap and the day the todo is filed under in the Done list. Done rows compare the completion date with the deadline and show **completed on time** or **completed N days late**; open lists keep comparing the deadline with today to remind you what is overdue.

When a new todo's title matches an open todo (ignoring case, full/half width and extra whitespace; done and deleted todos do not count), an inline notice above the input shows where that todo lives and when it is due, offering **View existing** or **Create anyway**. The global capture window expands in place to show the same choice and stays visible while the notice is open, even if it loses focus.

When a todo has neither a planned day nor a deadline, picking a planned day in the detail drawer also fills the deadline with the same day — once. Existing deadlines are never overwritten, and later edits to either date stay independent. If the planned day ends up after the deadline, the drawer shows a gentle notice without blocking the save, offering one-click fixes: move the deadline to the planned day, or move the planned day to the deadline. Nothing changes unless you click one. The right edge of an open row always shows its dates, clearly labelled and styled apart: the deadline gets a coloured "due · today / N days overdue" badge, while the planned day gets a quieter "planned · today / 12/30" badge. When both are set, both are shown.

The Today view splits todos into three groups by urgency: **overdue** (the deadline has passed, wherever it was planned), **leftovers** (not overdue, but planned for an earlier day and still open) and **today** (not overdue, planned for today or due today). Each todo appears once, and the sidebar overdue count always matches the overdue group.

Every action leaves a non-blocking feedback bar at the bottom. Completing, uncompleting, deleting, quick-adding, rescheduling, resolving a date conflict and moving a todo to another project all offer **Undo**; creating a project and failed writes only report the result. Undo restores the previous dates, project, completion timestamp or item itself. Hovering or focusing a bar pauses its countdown, a newer action on the same todo replaces its older bar, and at most three bars are shown at once (errors stay a little longer). Editing a title or notes in the detail drawer still autosaves without a toast.

Right-clicking any list row opens a small action menu at the pointer — **open details**, **complete / uncomplete**, **schedule for today** (open todos only) and **delete** — with the matching keyboard shortcut shown beside each item; selecting a row and pressing `Shift+F10` or the Menu key opens the same menu. The menu keeps itself inside the window and closes on `Esc`, an outside click or scrolling. Its actions go through the same layer as the rest of the app, so deleting from the menu gets the same Undo bar, and completing an overdue todo still asks how to count it. The detail drawer is 440px wide with larger controls, and its **Delete** action is a labelled button at the bottom left opposite the primary action, so it no longer hides as a tiny icon.

The **planned** and **deadline** fields open a hand-drawn month calendar rather than the browser's native date control. It starts each week on Monday, shows 5–6 rows for the month, keeps adjacent-month days clickable, marks today with a small ember dot and fills the chosen day in ember; quick presets (Today / Tomorrow / In 3 days / Next week) and **Clear** sit in the footer. Arrow keys move by day or week, `Home` / `End` jump to the ends of the week, `PageUp` / `PageDown` change month, `Enter` picks the focused day, and `Esc` closes only the calendar while the drawer stays open. The popover floats above the drawer so scrolling never clips it, and flips above the field when there is no room below.

- Shell: [Tauri 2](https://tauri.app) (Rust only handles windows and the global hotkey)
- UI: React 19 + TypeScript + Vite + Tailwind v4
- Data: SQLite (embedded through `tauri-plugin-sql`; no database to install)
- Queries: Drizzle ORM with the `sqlite-proxy` driver
- Global capture: `Ctrl+Shift+Space` from any application

## Development

```bash
pnpm install
pnpm tauri dev
```

The first run compiles Rust from scratch (a few minutes); after that the frontend hot-reloads.

Development runs under its own app identifier `app.hearth.desktop.dev` (`src-tauri/tauri.dev.conf.json`, injected automatically for `dev` by `scripts/tauri.mjs`), so its database lives at `%APPDATA%\app.hearth.desktop.dev\hearth.db`. The installed app keeps `app.hearth.desktop` and its own data; the two never mix.

```bash
pnpm test        # domain unit tests
pnpm typecheck   # tsc --noEmit
pnpm build       # frontend bundle (without the shell)
pnpm tauri build # installer
```

> If the build hangs while downloading WiX / NSIS, it is because the Tauri bundler ignores the Windows system proxy. Set proxy environment variables first:
>
> ```powershell
> $env:HTTP_PROXY='http://127.0.0.1:7897'
> $env:HTTPS_PROXY='http://127.0.0.1:7897'
> pnpm tauri build
> ```
>
> Use `pnpm tauri build --no-bundle` to produce only the standalone executable and skip the installer tool download.

The global hotkey is registered per process: do not run the dev build and the installed app at the same time, or the one started later cannot register `Ctrl+Shift+Space`.

## Changing the database schema

`src/db/schema.ts` is the single source of truth.

```bash
# 1. edit schema.ts
# 2. generate migration SQL
pnpm db:generate
# 3. drizzle/*.sql is applied automatically at startup (tracked in _hearth_migrations)
```

| Variant | App identifier | Database |
|---|---|---|
| Dev (`pnpm tauri dev`) | `app.hearth.desktop.dev` | `%APPDATA%\app.hearth.desktop.dev\hearth.db` |
| Installed app / standalone exe | `app.hearth.desktop` | `%APPDATA%\app.hearth.desktop\hearth.db` |

Both database files can be opened with any SQLite tool.

## Project layout

```
src/
├─ domain/      pure functions, zero IO, covered by Vitest
├─ data/        TodoRepository; all SQL lives in repo.ts
├─ db/          schema, connection, migration runner
├─ components/  presentational components
├─ views/       five views
├─ hooks/       keyboard navigation and undo
├─ stores/      UI state (Zustand)
└─ capture/     minimal entry for the global capture window
```

The UI only talks to `repo.xxx()` and never builds SQL. To move the data layer elsewhere one day, replace `src/data/repo.ts`.

## Icons

The icon source is `src-tauri/app-icon.png` (1024×1024). Regenerate all platform sizes with:

```bash
pnpm tauri icon src-tauri/app-icon.png
```

Desktop builds only need the top-level files in `src-tauri/icons/`; the `icons/android` and `icons/ios` folders generated by the command can be deleted.

## Keyboard

| Key | Action |
|---|---|
| `Ctrl+Shift+Space` | Global capture (from any app) |
| `J` / `K` | Move selection down / up |
| `Space` | Complete / uncomplete (with undo) |
| `Enter` | Open details |
| `T` | Schedule for today |
| `Delete` | Delete (with undo) |
| `Shift+F10` / `Menu` | Open the action menu for the selected row |
| `←` `→` `↑` `↓` / `PageUp` `PageDown` | Move by day or week / change month inside the date picker |
| `Esc` | Close the date picker, menu or details |
