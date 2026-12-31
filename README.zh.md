<p align="center">
  <img src="./docs/icon.png" width="112" alt="hearth 应用图标" />
</p>

<h1 align="center">hearth</h1>

<p align="center">一个自用的桌面待办应用，带 52 周活跃热力图和全局快速捕获窗口。</p>

<p align="center"><a href="./README.md">English</a> | 中文</p>

![hearth 今天页](./docs/preview-main.png)

![hearth 详情抽屉与月历](./docs/preview-drawer.png)

## 安装

Windows 10 / 11 x64：从 [GitHub Releases](https://github.com/Lqyrmk/hearth/releases/latest) 下载最新安装包，运行 `hearth_<version>_x64-setup.exe`（NSIS，推荐）或 `hearth_<version>_x64_en-US.msi`。

数据保存在本机 `%APPDATA%\app.hearth.desktop\hearth.db`，原地升级不会丢失。安装包尚未代码签名，Windows 可能显示 SmartScreen 提示。

## 功能

- **今天**：未完成待办按 **已逾期**、**遗留**、**今天** 三组展示，截止日和安排日的标签分开显示：截止日逾期是红色、今天截止是加深的墨色标签、以后是淡墨标签，安排日保持低调灰色。
- **项目**：每个项目有自己的书签颜色，侧栏和行尾显示同色书签。点进项目后书签移到标题旁，标题右侧的铅笔可以改名、换色或删除项目。日期标签始终右对齐，没有项目的行不需要占位。
- **全局捕获**：在任意应用里按 `Ctrl+Shift+Space` 就能记一条待办；和未完成条目重名时原地提示「查看已有的」或「仍然创建」。
- **52 周热力图**：新建和完成各记一次；完成逾期条目时会先问按今天算还是按安排日 / 截止日补记。
- **快捷操作**：在列表行上点右键（或按 `Shift+F10`）即可打开详情、完成 / 取消完成、排进今天或删除；每个操作都会在底部弹出带「撤销」的反馈条。
- **详情抽屉**：安排到、截止、项目和备注，安排日晚于截止日时会提示并支持一键对齐；日期字段使用自绘月历。
- **统计**：统计页有完整全年热力图，颜色跟随当前主题。

## 项目

在侧栏新建项目，从六枚粉彩书签里挑一个颜色，或者让 hearth 优先挑一枚还没被其他项目占用的颜色；在侧栏项目行或项目标题栏点铅笔，就能改名、换色或删除项目。删除项目会保留里面所有待办，只是把它们改回「无项目」。

![hearth 六枚粉彩书签：雾蓝浅色、雾蓝深色、石墨深色与暖纸浅色](./docs/preview-colors.png)

![hearth 项目弹窗：浅色编辑与深色新建](./docs/preview-projects.png)

## 主题

6 套配色方案——**暖纸 Ember**（默认）、**雾蓝 Mist**、**苔绿 Moss**、**青瓷 Celadon**、**蔷薇 Rose**、**石墨 Mono**，每套都有浅色 / 深色两版。点侧栏左下角的主题按钮打开配色面板，每张卡片带迷你应用预览和 5 个代表色点；点选后全应用立即换色并同步到全局捕获窗口，浅色 / 深色 / 跟随系统也在同一个面板里切换。

![hearth 主题面板：浅色与深色下的 6 套配色](./docs/preview-themes.png)

## 键盘

| 按键 | 动作 |
|---|---|
| `Ctrl+Shift+Space` | 全局捕获（任何应用里） |
| `J` / `K` | 上下移动光标 |
| `Space` | 完成 / 取消完成 |
| `Enter` | 打开详情 |
| `T` | 排进今天 |
| `Delete` | 删除 |
| `Shift+F10` / `菜单键` | 打开行的操作菜单 |
| `←` `→` `↑` `↓` / `PageUp` `PageDown` | 日期弹层里按天 / 按周移动、翻月 |
| `Esc` | 关闭日期弹层、菜单或详情 |

## 开发

技术栈：Tauri 2（Rust 只负责窗口、全局热键和退出）、React 19、TypeScript、Vite、Tailwind CSS v4、SQLite（`tauri-plugin-sql`）和 Drizzle ORM。业务逻辑都在 TypeScript 里，项目约定见 [AGENTS.md](./AGENTS.md)。

```bash
pnpm install
pnpm tauri dev        # 开发版，使用独立数据库
pnpm test             # 领域层单元测试
pnpm typecheck
pnpm build            # 前端产物
pnpm tauri build      # Windows 安装包
```

- 开发版使用 `app.hearth.desktop.dev`，数据库在 `%APPDATA%\app.hearth.desktop.dev\hearth.db`，不会碰到安装版数据。不要同时运行开发版和安装版（两者都要注册 `Ctrl+Shift+Space`）。
- `pnpm tauri build` 卡在下载 WiX / NSIS 时，先设置 `HTTP_PROXY` / `HTTPS_PROXY`（例如 `http://127.0.0.1:7897`）。
