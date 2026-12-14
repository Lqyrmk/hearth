# hearth

[English](./README.en.md) | 中文

一个自用的 todo list。核心想法很简单：Markdown 也能记待办，但需要一个东西替你回答**"最近做了什么"**——所以它有一个 52 周热力图。

- 桌面壳：[Tauri 2](https://tauri.app)（Rust 只负责窗口和全局热键，不到 70 行）
- 界面：React 19 + TypeScript + Vite + Tailwind v4
- 数据：SQLite（由 `tauri-plugin-sql` 编进 exe，用户无需安装任何数据库）
- 查询：Drizzle ORM 的 `sqlite-proxy` driver
- 全局捕获：`Ctrl+Shift+Space`，任何应用里按下即可记一条

## 开发

```bash
pnpm install
pnpm tauri dev
```

首次会全量编译 Rust（几分钟），之后前端是热更新。

```bash
pnpm test        # domain 层单元测试
pnpm typecheck   # tsc --noEmit
pnpm build       # 前端产物（不含壳）
pnpm tauri build # 出安装包
```

## 改数据库结构

schema 在 `src/db/schema.ts`，是全库唯一真相。

```bash
# 1. 改 schema.ts
# 2. 生成迁移 SQL
pnpm db:generate
# 3. 应用启动时会自动执行 drizzle/*.sql（记在 _hearth_migrations 表里）
```

数据库文件在 `%APPDATA%\app.hearth.desktop\hearth.db`，可以用任何 SQLite 工具直接打开查看。

## 目录

```
src/
├─ domain/    纯函数，零 IO，Vitest 全打这里
├─ data/      TodoRepository，所有 SQL 只出现在 repo.ts
├─ db/        schema、连接、迁移执行
├─ components/ 展示组件
├─ views/     五个视图
├─ hooks/     键盘导航、撤销
├─ stores/    UI 状态（Zustand）
└─ capture/   全局捕获窗口的极简入口
```

UI 只认 `repo.xxx()`，不直接拼 SQL。哪天想把数据层挪到别处，只换 `src/data/repo.ts`。

## 图标

应用图标源文件是 `src-tauri/app-icon.png`（1024×1024）。改完后重新生成各平台尺寸：

```bash
pnpm tauri icon src-tauri/app-icon.png
```

桌面端只需要 `src-tauri/icons/` 顶层的图标文件，命令顺带生成的 `icons/android`、`icons/ios` 可以删掉。

## 键盘

| 键 | 动作 |
|---|---|
| `Ctrl+Shift+Space` | 全局捕获（任何应用里） |
| `J` / `K` | 上下移动光标 |
| `Space` | 完成 / 取消完成（可撤销） |
| `Enter` | 打开详情 |
| `T` | 排进今天 |
| `Delete` | 删除（可撤销） |
| `Esc` | 关闭详情 |
