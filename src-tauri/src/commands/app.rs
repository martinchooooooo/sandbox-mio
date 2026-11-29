//! App-wide odds and ends: the activity snapshot and settings.

use tauri::{Manager, State};

use crate::activity::types::Task;
use crate::activity::TaskRegistry;
use crate::error::AppError;
use crate::settings;
use crate::settings::types::{AppSettings, SettingsChange, SettingsError};
use crate::settings::SettingsStore;

/// Snapshot activity registry (infallible).
#[tauri::command]
pub fn list_tasks(activity: State<'_, TaskRegistry>) -> Vec<Task> {
    activity.snapshot()
}

#[tauri::command]
pub fn get_settings(app: tauri::AppHandle) -> Result<AppSettings, AppError> {
    Ok(settings::load(&app)?)
}

/// Applies field-level changes atomically and returns the settings that resulted. The only write
/// path app code uses (`docs/features/settings-atomic-writes/02_dev.md`).
#[tauri::command]
pub async fn update_settings(
    changes: Vec<SettingsChange>,
    app: tauri::AppHandle,
) -> Result<AppSettings, AppError> {
    off_main_thread(app, move |app, store| settings::update(app, store, changes)).await
}

/// Replaces the whole file; has no frontend wrapper and exists for e2e fixtures that reset settings.
#[tauri::command]
pub async fn set_settings(settings: AppSettings, app: tauri::AppHandle) -> Result<(), AppError> {
    off_main_thread(app, move |app, store| settings::replace(app, store, &settings)).await
}

// A synchronous command runs on the main thread, which would serialise writers before they reach
// the lock and stall the UI through the rename retries. On the blocking pool the lock does the work.
async fn off_main_thread<T: Send + 'static>(
    app: tauri::AppHandle,
    write: impl FnOnce(&tauri::AppHandle, &SettingsStore) -> Result<T, SettingsError> + Send + 'static,
) -> Result<T, AppError> {
    let result = tauri::async_runtime::spawn_blocking(move || write(&app, &app.state::<SettingsStore>()))
        .await
        .map_err(|e| SettingsError::Io(e.to_string()))?;
    Ok(result?)
}

/// Writes a first-run milestone (a short fixed name, no user data) to the application log, so the
/// time to the first model reply can be read off the log
/// (docs/features/fastest-time-to-wow/02_dev.md, Phase H).
#[tauri::command]
pub fn log_milestone(name: String, elapsed_ms: u64) -> Result<(), AppError> {
    let name: String = name.chars().filter(|c| c.is_ascii_alphanumeric() || *c == '-').take(48).collect();
    tracing::info!(target: "milestone", %name, elapsed_ms, "first-run milestone");
    Ok(())
}
