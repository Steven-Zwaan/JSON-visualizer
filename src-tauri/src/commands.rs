use crate::search::{self, PaletteResult, ParseResult, ReindexResult, SharedSearchState};
use serde_json::Value;
use tauri::State;

#[tauri::command]
pub fn parse_and_index(
    state: State<'_, SharedSearchState>,
    json_text: String,
) -> Result<ParseResult, String> {
    let mut s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    search::parse_and_index(&mut s, &json_text)
}

#[tauri::command]
pub fn reindex(
    state: State<'_, SharedSearchState>,
    root_data: Value,
) -> Result<ReindexResult, String> {
    let mut s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    Ok(search::reindex(&mut s, root_data))
}

#[tauri::command]
pub fn spotlight_search(
    state: State<'_, SharedSearchState>,
    query: String,
) -> Result<Vec<String>, String> {
    let s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    Ok(search::spotlight_search(&s, &query))
}

#[tauri::command]
pub fn palette_search(
    state: State<'_, SharedSearchState>,
    query: String,
) -> Result<Vec<PaletteResult>, String> {
    let mut s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    Ok(search::palette_search(&mut s, &query))
}

#[tauri::command]
pub fn read_file_contents(path: String) -> Result<FileContents, String> {
    let contents =
        std::fs::read_to_string(&path).map_err(|e| format!("Failed to read file: {}", e))?;
    let metadata =
        std::fs::metadata(&path).map_err(|e| format!("Failed to read metadata: {}", e))?;
    let name = std::path::Path::new(&path)
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_default();
    Ok(FileContents {
        name,
        size: metadata.len(),
        contents,
    })
}

#[derive(serde::Serialize)]
pub struct FileContents {
    pub name: String,
    pub size: u64,
    pub contents: String,
}

#[tauri::command]
pub fn write_file_contents(path: String, contents: String) -> Result<(), String> {
    std::fs::write(&path, &contents).map_err(|e| format!("Failed to write file: {}", e))
}
