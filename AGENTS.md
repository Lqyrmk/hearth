# AGENTS.md

Project notes for AI coding agents (and future maintainers). Read this before changing code.

## What this project is

hearth is a personal desktop todo app built with Tauri 2, React 19, TypeScript and SQLite. Its two distinguishing features are a 52-week activity heatmap and a global capture window (`Ctrl+Shift+Space`) that works from any application.

## Architecture rules

- **All business logic lives in TypeScript.** Rust (`src-tauri/`) is limited to window management, the global hotkey and process exit behavior. Do not move business logic into Rust.
- **`src/data/repo.ts` is the only data gateway.** Components and hooks never write SQL directly; add new reads and writes to the `Repo` interface and the `repo` object first.
- **`src/domain/` is pure functions only**: no IO, no Tauri APIs, no Drizzle. Inputs and outputs are plain objects so they can be unit-tested with Vitest.
- **Dates are stored as `YYYY-MM-DD` strings only.** `due_at` is the deadline; `scheduled_for` is the day the user plans to work on it. They mean different things — do not merge them.
- **The heatmap counts daily activity as `created` + `completed`**: creations are grouped by the local calendar date of `created_at`, completions come from `completed_on` (the local date counted toward the heatmap). Each counts once, so a todo created and completed on the same day contributes 2. Do not derive completion dates from `date(completed_at)`, and do not group `created_at` by its UTC date.
- **Overdue completion asks where to count it (`CompletionDialog`)**: when an open todo's `scheduled_for` or `due_at` is before today, completing it must prompt. "逾期完成" writes `completed_on = today` and `completed_at = click time`; "正常完成" backfills both to the chosen past day — `completed_on` to `scheduled_for` when that is before today, otherwise `due_at`, and `completed_at` to that same local date keeping the click's local time of day (`completionTimestampFor`). Done grouping and ordering therefore follow the chosen completion day, not the day the checkbox was clicked. All completion entry points (row checkbox, detail drawer, `Space` shortcut) must go through `useRequestCompletion`; uncompleting clears both `completed_at` and `completed_on`.
- **Deadline badges mean different things for open and done todos**: open rows compare `due_at` with today (`dueTone` + `formatDue`: overdue reminder / today / upcoming). Done rows compare `completed_on` with `due_at` (`completionBadge`: ≤ due date → "按时完成", later → "逾期 N 天完成", no due date → no badge) — never compare a done todo's deadline with today, and fill `Todo.completedOn` from `todos.completed_on`.
- **Scheduling fills a missing deadline once, for visibility's sake**: in `DetailDrawer`, when both `scheduled_for` and `due_at` are empty, picking a scheduled day also sets `due_at` to that day via `scheduleChange`. Existing deadlines are never overwritten and later schedule edits stay independent (clearing `scheduled_for` leaves `due_at` alone). Quick-add in Today and the `T` shortcut schedule only and never fill `due_at`. Open rows show both dates when both exist, always labelled and styled apart: the deadline badge (`formatDueBadge`: "截止 · 今天 / 逾期 N 天") uses an ink ladder built from existing tokens only — overdue `bg-danger/10 text-danger`, due today `bg-line font-medium text-ink`, upcoming `bg-line/25 text-ink-faint` — while the planned-day badge (`formatScheduledBadge`: "安排 · 今天 / 明天 / 12/30") stays muted at `bg-line/30 text-ink-soft`. Never paint deadline state with the theme accent (`ember` is reserved for interactive and brand elements). Either badge alone still shows; done rows, completion prompts and badges still use `due_at` only.
- **Project markers are inline tags, not a table column**: in views that pass `lists` to `TodoRows` (All and Later), the row's trailing metadata is one right-aligned cluster: the project tag first, then date badges last, so every row's rightmost edge and every date badge's right edge line up against the content edge. A project shows `IconBookmark` in the colour stored on `lists.color` (`tag-1..tag-6`, mapped to `text-tag-N` by `projectTagClass`) followed by the name in `text-ink-soft` (capped with `max-w-24` and truncated); sidebar project items wear the same ribbon. When All is filtered to a project, the header eyebrow becomes `Project` and shows the same bookmark + name + an edit pencil at the far right, and `TodoRows` gets no `lists`, so rows inside a project end with date badges only — never repeat the project tag there. Never reserve a fixed-width rail, hairline or placeholder for rows without a project: rows without a project simply end with date badges. Never show an "未分类" label anywhere; the detail drawer's project picker and duplicate hints call an unassigned todo 「无项目」. The six `--tag-*` tokens are shared across themes with only light/dark values in `index.css` — never hardcode project colours in components or make the tokens per-theme. `--on-tag` is the fixed dark ink for the check mark sitting on a pastel swatch.
- **Projects are editable, colour-coded and deletable from one dialog**: creating defaults to 「随机」 via `pickProjectColor` (`src/domain/projectColor.ts`), which prefers colours no other project uses and only falls back to all six when every colour is taken; editing picks one of the six concrete swatches; the chosen token is persisted on `lists.color` (migration `0001` backfilled existing lists in sidebar order so they kept their colours). `ProjectDialog` (driven by `ui.projectEditor`, which also makes global list keys stand down) is the single create/edit/delete UI: sidebar project rows keep the open-todo count visible in the same right-aligned column as the top nav counts and reveal an edit pencil in its own fixed 22px slot just left of the count on hover/focus (never overlapping the count, so it stays clickable), and the project-filtered header has a pencil on the right. Deleting a project never deletes todos: `repo.deleteList` unassigns open, done and soft-deleted todos and deletes only the list, leaving completion history and heatmap untouched. The confirm step asks once and keeps its copy plain: title 「删除项目「X」？」, body 「项目里的 N 条待办都会保留。」 (or 「这个项目里没有待办。」 when empty), buttons 「取消 / 删除项目」 — do not add a keep-vs-delete choice or mention 「未分类」. Use `repo.listUsage()` for exact open + done counts (the done list query is capped). If the deleted project was the active filter, clear `listFilter`; toast 「已删除项目「X」，N 条待办已保留」 (without the count when empty).
- **Date conflicts are nudged, never silently rewritten or blocked**: when `scheduled_for > due_at`, `DetailDrawer` keeps the data as entered and shows a gentle notice using `scheduleConflict`, offering one-click fixes through `resolveScheduleConflict`: "顺延截止到 …" sets `due_at = scheduled_for`, "提前安排到 …" sets `scheduled_for = due_at`. Only the clicked button writes.
- **Today groups by urgency with no overlap**: `buildToday` returns `overdue` (`due_at < today`, regardless of schedule), `leftovers` (not overdue and `scheduled_for < today`) and `today` (not overdue and `scheduled_for === today || due_at === today`). Every live open todo appears at most once. `overdueCount` must equal `view.overdue.length`, so the sidebar badge and the "已逾期" group never disagree. There is no separate "到期" group.
- **Duplicate open titles ask before creating**: `src/domain/duplicates.ts` is the single source for title normalization (`NFKC`, trim, collapse whitespace, lowercase; exact match only) and open-duplicate lookup. Done and deleted todos never count. Both `QuickAdd` and `CaptureApp` must check with fresh data via `useDuplicateCheck` before writing, show `DuplicatePrompt` without inserting anything, focus "查看已有的" by default, and keep the typed text until the user chooses "仍然创建" or cancels with `Esc`. Never put duplicate checks inside `repo.create`.
- **Soft deletes**: deleting sets `deleted_at`; every read must filter `deleted_at IS NULL`. Every write must refresh `updated_at`.

## Common commands

| Command | Purpose |
|---|---|
| `pnpm tauri dev` | Run the desktop app (Vite + Rust); automatically uses `src-tauri/tauri.dev.conf.json` via `scripts/tauri.mjs` |
| `pnpm test` | Run domain unit tests (Vitest) |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm build` | Type-check and build the frontend bundle |
| `pnpm db:generate` | Generate a migration after editing `src/db/schema.ts` |
| `pnpm tauri icon src-tauri/app-icon.svg` | Regenerate app icons from the 1024×1024 vector source |

Before committing, run at least `pnpm test` and `pnpm typecheck`. If you touched migrations, the database or Rust code, also launch `pnpm tauri dev` and verify the behavior manually.

## Repository layout

```
src/
├─ domain/      pure functions and domain types (today.ts defines the Today/All/Later/Done view rules)
├─ data/        repo.ts (the only data gateway), queries.ts (React Query hooks), seed.ts
├─ db/          schema.ts, client.ts (Drizzle + sqlite-proxy), migrate.ts
├─ components/  presentational components
├─ views/       five views: Today / All / Later / Done / Stats
├─ capture/     minimal entry point for the global capture window
├─ hooks/       global keyboard navigation and undo helpers
├─ stores/      Zustand UI state
├─ lib/         theme and className helpers
└─ styles/      Tailwind v4 design tokens (.dark class switches the theme)
src-tauri/      window, hotkey and Tauri configuration
drizzle/        migration SQL generated by drizzle-kit
```

## Changing the database schema

1. Edit only `src/db/schema.ts`.
2. Run `pnpm db:generate` to create `drizzle/NNNN_*.sql`.
3. `src/db/migrate.ts` applies migrations automatically at startup. Never edit migrations that have already been committed.

Migrations and seeding must stay **safe under concurrency** (the main and capture windows may start at the same time on first launch): ignore `already exists` errors when creating tables and indexes and `duplicate column name` when adding columns, keep statement-level backfills idempotent, use `INSERT OR IGNORE` for migration records, and seed lists with fixed ids only when the whole database is empty (so deleted default lists do not come back).

## Pitfalls

- **sqlite-proxy row format**: `@tauri-apps/plugin-sql` returns arrays of row objects, while Drizzle's sqlite-proxy reads columns by position. The `Object.values(row)` conversion in `src/db/client.ts` must stay.
- **SQL placeholders** use sqlx style (`$1, $2`). `plugin:sql` needs `sql:allow-execute` for writes (see `src-tauri/capabilities/default.json`).
- **Hotkey registration failure must not panic**: another app may already own `Ctrl+Shift+Space`; log the error and keep the main window fully usable.
- **Closing the main window must exit the process** (`app.exit(0)`). The hidden capture window does not trigger Tauri's "all windows closed" exit path, so the process would otherwise stay alive invisibly.
- **Transparent capture window**: both `<html>` and `<body>` in `capture.html` carry `class="capture"` and stay transparent; `tauri.conf.json` sets `transparent: true` and `shadow: false`. Rust hides the window when it loses focus, **except** while the frontend has emitted `hearth:capture-busy` with `true` (the duplicate-title prompt is open); `CaptureApp` then resizes the window to fit the prompt and restores the 104px height before hiding. Keep `CAPTURE_WIDTH` / `CAPTURE_HEIGHT` in `CaptureApp.tsx` in sync with `tauri.conf.json`.
- **Both windows share one database file** (`sqlite:hearth.db`), resolved per app identifier. Dev (`pnpm tauri dev`) runs as `app.hearth.desktop.dev` through `src-tauri/tauri.dev.conf.json` + `scripts/tauri.mjs`, while `pnpm tauri build` stays on `app.hearth.desktop`, so dev and installed data are isolated. Do not remove either file or inject the dev config on `build`. WAL mode, `busy_timeout=5000` and `foreign_keys=ON` are set in `client.ts`; do not remove them.
- **Tauri bundler ignores the Windows system proxy**: if `tauri build` stalls downloading WiX/NSIS, set `HTTP_PROXY`/`HTTPS_PROXY` for the command (e.g. `http://127.0.0.1:7897`), or use `--no-bundle` for the standalone exe only. The global hotkey is per process, so don't run dev and the installed app simultaneously.
- **Action feedback goes through `useTodoActions`**: it is instantiated once in `TodoActionsProvider` (mounted in `main.tsx`) because list groups unmount when emptied — per-call mutation callbacks registered in a component that unmounts after an optimistic update are silently dropped. Add new actions there, give undoable toasts a stable `key` per todo, and use `repo.restoreCompletion` when undoing an uncomplete so the original `completed_on` / `completed_at` are preserved. Toasts are capped at three; hovering or focusing pauses their timer. Title/notes autosave in the drawer intentionally has no toast.
- **Row context menu shares the action layer**: `TodoContextMenu` is driven by `ui.contextMenu` (`openContextMenu` stores the row and viewport point; view, filter, selection and detail changes close it). Right-click on a row and `Shift+F10` / the Menu key both open it; global list keys stand down while it is open, and the first item receives focus after the menu is measured and visible. Every menu item must call `useTodoActions` / `useRequestCompletion` (never `repo` directly) so delete, complete and schedule keep their undo toast and overdue completion prompt. Place it with `clampMenuPosition` (`src/domain/contextMenu.ts`) so it never leaves the window.
- **The detail drawer is deliberately roomy**: it is `440px` wide with larger inputs, and the delete affordance in its footer is a labelled button (icon + "删除") opposite the primary action, not an icon-only button. Keep it visible and easy to hit when editing the drawer.
- **The date picker is hand-drawn, not native**: `DateField` renders a portaled month calendar (`src/components/DateField.tsx`) on top of pure helpers in `src/domain/calendar.ts` (Monday-first 5–6 row grid, month math, keyboard movement) and `src/domain/popover.ts` (`placePopover` flips above when needed). Never reintroduce `<input type="date">`: its native Chromium control clashes with the theme and breaks dark mode consistency. Keep the popover outside the drawer scroll container (portal + fixed), close on outside click / scroll / resize / focus leaving, and handle `Esc` in the capture phase with stopPropagation so only the calendar closes while the drawer stays open. Choosing a day must keep going through `onChange` only, leaving schedule-deadline filling, conflict checks and undo in the action layer.
- **Themes are CSS variable blocks plus a `data-theme` attribute**: palettes live in `src/styles/index.css` as light `[data-theme="id"]` blocks and dark `[data-theme="id"].dark, .dark [data-theme="id"]` blocks. `ThemePicker` preview cards rely on nested `data-theme` scopes to reuse the real tokens (including inside a dark page), so never hardcode palette colours in components and keep light blocks before dark blocks. Adding a theme means a `THEME_PRESETS` entry in `src/lib/themes.ts`, matching light/dark token blocks, and adding its id to the inline first-paint whitelist in both `index.html` and `capture.html`. Text/icons on accent fills and strong heatmap cells use `text-on-ember` / `--on-ember` — never hardcode white on an accent background. `useTheme` stores mode in `hearth.theme` and palette in `hearth.preset`, and broadcasts `hearth:theme`; `capture/main.tsx` listens so the hidden capture window follows live. Open the theme panel with opacity/pointer-events while measuring, not `visibility: hidden`, or the initial focus on the selected card is ignored.
- **TypeScript has `noUncheckedIndexedAccess` enabled**: handle `undefined` before using indexed array or record access.
- **Tailwind v4** has no `tailwind.config.js`. Tokens live in `@theme inline` and `:root`/`.dark` in `src/styles/index.css`. Use semantic colors (`bg-surface`, `text-ink`, `text-ember`, `border-line`, …) instead of hard-coded values.
- The first-frame theme is chosen by inline scripts in `index.html` and `capture.html` before React mounts, to avoid a flash.

## v1 scope

Reserved fields that are intentionally **not implemented**: Inbox (only `lists.is_inbox`), subtasks (only `todos.parent_id`), tag UI, reminders, multi-device sync and nested projects (lists are flat).

The detail drawer is a structured form. It does not render Markdown; notes are plain text.

## Documentation and working agreements

- `README.md` (English, the GitHub homepage) and `README.zh.md` (Chinese) are mirrors — update both together, and keep them short: a one-line intro, preview images, install, concise features, themes, keyboard and development. Preview images live in `docs/preview-main.png`, `docs/preview-drawer.png`, `docs/preview-colors.png`, `docs/preview-projects.png` and `docs/preview-themes.png`, and the hero icon is `docs/icon.png` (a copy of `src-tauri/icons/icon.png`); refresh them when the icon, Today view, detail drawer, bookmark colours, project dialog or theme panel changes visually.
- This file is the single source of agent rules. `CLAUDE.md` only imports it; do not duplicate rules there.
- Commit messages follow Conventional Commits in English (e.g. `feat(ui): ...`, `fix(db): ...`). One commit does one thing.
- **Never run `git commit` or `git push` without the maintainer's explicit approval.**
- Add tests for new logic or fixes (pure logic goes in `src/domain/*.test.ts`), and keep `pnpm test` and `pnpm typecheck` green.
