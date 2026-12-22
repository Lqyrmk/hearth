//! hearth —— Tauri 外壳。
//!
//! 这层只做三件事：注册插件、绑定全局热键、管理捕获窗口。
//! 所有业务逻辑与数据访问都在前端 TypeScript 里（见 src/）。

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::{Listener, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

/// 全局捕获快捷键。Ctrl+Shift+Space 在任何应用中都可用。
const CAPTURE_SHORTCUT: &str = "ctrl+shift+space";

fn show_capture(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("capture") {
        // 先居中再显示，避免窗口出现在上次残留的位置
        let _ = window.center();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        show_capture(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            // 快捷键注册失败不应阻止应用启动：它可能被别的程序占用，
            // 而主界面的鼠标操作完全不依赖它。
            if let Err(error) = app.global_shortcut().register(CAPTURE_SHORTCUT) {
                eprintln!("hearth: 无法注册 {CAPTURE_SHORTCUT}：{error}");
            }

            // 捕获窗口失去焦点即隐藏：它不应该一直挂在屏幕上。
            // 但前端正在显示同名确认提示时会发来 hearth:capture-busy=true，
            // 这时要等用户选完（或取消）再由前端隐藏，不能因为失焦就吞掉提示。
            let capture_busy = Arc::new(AtomicBool::new(false));

            let busy_for_events = capture_busy.clone();
            app.listen("hearth:capture-busy", move |event| {
                if let Ok(busy) = serde_json::from_str::<bool>(event.payload()) {
                    busy_for_events.store(busy, Ordering::Relaxed);
                }
            });

            if let Some(capture) = app.get_webview_window("capture") {
                let handle = capture.clone();
                let busy = capture_busy.clone();
                capture.on_window_event(move |event| {
                    if let tauri::WindowEvent::Focused(false) = event {
                        if !busy.load(Ordering::Relaxed) {
                            let _ = handle.hide();
                        }
                    }
                });
            }

            // 关闭主窗口时退出整个进程：隐藏的捕获窗口本身不会触发 Tauri
            // 的「所有窗口已关闭」退出逻辑，否则任务管理器会留下一个隐形进程。
            if let Some(main) = app.get_webview_window("main") {
                let handle = app.handle().clone();
                main.on_window_event(move |event| {
                    if let tauri::WindowEvent::CloseRequested { .. } = event {
                        handle.exit(0);
                    }
                });
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
