#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri_plugin_shell::ShellExt;
use tauri::{Listener};
use std::sync::{Arc, Mutex}; // Cần import thêm các thứ này

fn main() {
  tauri::Builder::default()
    .plugin(tauri_plugin_shell::init())
    .setup(|app| {
      let sidecar_command = app.shell().sidecar("main").unwrap();
      let (_rx, child) = sidecar_command
        .spawn()
        .expect("Failed to spawn sidecar");

      // Bọc child vào Arc<Mutex<...>> để có thể chia sẻ và thay đổi trạng thái
      let child = Arc::new(Mutex::new(Some(child)));
      let child_clone = child.clone();

      app.listen("tauri://destroyed", move |_| {
        // Lấy quyền truy cập vào biến child một cách an toàn
        let mut child_lock = child_clone.lock().unwrap();
        if let Some(child_process) = child_lock.take() {
            let _ = child_process.kill();
        }
      });

      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}