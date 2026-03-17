mod commands;
mod search;

use std::sync::Mutex;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .manage(Mutex::new(search::SearchState::default()))
        .invoke_handler(tauri::generate_handler![
            commands::parse_and_index,
            commands::reindex,
            commands::spotlight_search,
            commands::palette_search,
            commands::read_file_contents,
            commands::write_file_contents,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
