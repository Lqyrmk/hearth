# hearth

[English](./README.md) | 中文

一个自用的 todo list。核心想法很简单：Markdown 也能记待办，但需要一个东西替你回答**"最近有没有在稳步推进"**——所以它有一个 52 周的活跃热力图：新建和完成各记一次。

完成一条已过「安排到」或「截止」的条目时，会先问是**逾期完成**（记作今天完成）还是**正常完成**（补记到安排日；安排日不在过去时用截止日）。选择哪一天，就按那一天计入热力图，并归到「已完成」列表的对应日期。「已完成」列表拿完成日期和截止日比较，标出**按时完成**或**逾期 N 天完成**；未完成列表则始终拿截止日和今天比较，提醒已逾期的条目。

新建待办时如果已有同名的未完成条目（忽略大小写、全半角和多余空白，已完成/已删除的不算），输入框上方会提示那条待办所在的项目和日期，让你选「查看已有的」或「仍然创建」。全局捕获窗口也会原地展开同样的提示；提示期间窗口不会因为失焦而消失。

在详情里给一条「安排到」和「截止」都为空的待办选安排日期时，会顺手把截止日也补成同一天（只补这一次，已有截止日不会被覆盖，之后两个日期各自独立修改）。如果安排日改到了截止日之后，详情里会温和地提示冲突，并让你一键「顺延截止到…」或「提前安排到…」，不会偷偷改数据，也不会拦住你。列表右端始终能看清日期：截止日用带颜色的「截止 · 今天 / 逾期 3 天」显示，安排日用更淡的「安排 · 今天 / 12/30」显示；两个都填时就两个都显示，一眼能分清。

「今天」页按紧急程度分成三组：**已逾期**（截止日已过，不管安排在哪天）、**遗留**（未逾期，但以前安排过还没做完）、**今天**（未逾期，安排在今天或今天截止）。每条待办只会出现一次，侧栏的逾期角标与「已逾期」组数量一致。

每个操作都会在底部给出一条不打断操作的反馈条：完成、取消完成、删除、快速新增、改期、一键解决日期冲突和移动项目都带「撤销」，撤销会还原原来的日期、项目、完成时间或条目本身；新建项目和写库失败只提示结果。鼠标悬停或键盘聚焦时暂停倒计时，同一待办的旧提示会被新提示替换，最多同时显示 3 条（错误提示停留更久）。在详情里编辑标题和备注仍然自动保存，不弹提示。

在任意列表行上点右键，会在指针处弹出一个小菜单：**打开详情**、**标记完成 / 未完成**、**排进今天**（仅未完成）和**删除**，每项右侧标着同样的键盘快捷键；选中一行后按 `Shift+F10` 或菜单键也能打开。菜单会自动收在窗口内，按 `Esc`、点外面或滚动都会关闭。菜单里的动作和别处走同一套逻辑，所以从菜单删除同样会弹出带「撤销」的提示条，逾期待办点完成也仍会先问补记日期。详情抽屉加宽到 440px、字号和控件整体加大，底部的**删除**改成带图标和文字的按钮放在左侧、与主操作相对，不再藏在一个很小的图标里。

- 桌面壳：[Tauri 2](https://tauri.app)（Rust 只负责窗口和全局热键）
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

开发模式使用独立的应用标识 `app.hearth.desktop.dev`（见 `src-tauri/tauri.dev.conf.json`，由 `scripts/tauri.mjs` 在 `dev` 时自动注入），数据库在 `%APPDATA%\app.hearth.desktop.dev\hearth.db`；安装版仍使用 `app.hearth.desktop`，两者数据互不影响。

```bash
pnpm test        # domain 层单元测试
pnpm typecheck   # tsc --noEmit
pnpm build       # 前端产物（不含壳）
pnpm tauri build # 出安装包
```

> 打包时如果卡在下载 WiX / NSIS，是因为 Tauri 打包器不读取 Windows 系统代理。先设置代理环境变量再执行：
>
> ```powershell
> $env:HTTP_PROXY='http://127.0.0.1:7897'
> $env:HTTPS_PROXY='http://127.0.0.1:7897'
> pnpm tauri build
> ```
>
> 只需要免安装单文件时可用 `pnpm tauri build --no-bundle`，它会跳过打包工具下载。

全局热键是进程级注册的，开发版和安装版不要同时运行，否则后启动的那个无法注册 `Ctrl+Shift+Space`。

## 改数据库结构

schema 在 `src/db/schema.ts`，是全库唯一真相。

```bash
# 1. 改 schema.ts
# 2. 生成迁移 SQL
pnpm db:generate
# 3. 应用启动时会自动执行 drizzle/*.sql（记在 _hearth_migrations 表里）
```

| 版本 | 应用标识 | 数据库 |
|---|---|---|
| 开发（`pnpm tauri dev`） | `app.hearth.desktop.dev` | `%APPDATA%\app.hearth.desktop.dev\hearth.db` |
| 安装版 / 单文件 exe | `app.hearth.desktop` | `%APPDATA%\app.hearth.desktop\hearth.db` |

两个数据库都可以用任何 SQLite 工具直接打开查看。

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
| `Shift+F10` / `菜单键` | 打开选中行的操作菜单 |
| `Esc` | 关闭菜单或详情 |
