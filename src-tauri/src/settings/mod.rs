//! App-global settings store. Persists [`AppSettings`] as JSON at `<app_config>/settings.json`.
//! Read by `LlamaServerEngine::start` (engine knobs) and the `/settings` route. Every write goes
//! through [`update`] or [`replace`], which serialise on [`SettingsStore`]. Registered via
//! `mod settings` in `lib.rs`.

pub mod types;

use std::sync::{Mutex, MutexGuard};
use std::time::Duration;

use tauri::AppHandle;

use mio_env::env_dir;
use types::{AppSettings, SettingsChange, SettingsError};

const RENAME_ATTEMPTS: u32 = 5;
const RENAME_RETRY_DELAY: Duration = Duration::from_millis(40);

/// Tauri state serialising read-modify-write cycles on `settings.json`. Reads stay lock-free,
/// because [`save`] replaces the file atomically (`docs/features/settings-atomic-writes/02_dev.md`).
#[derive(Default)]
pub struct SettingsStore {
    lock: Mutex<()>,
}

impl SettingsStore {
    // A poisoned lock guards no data, so a panicked writer must not wedge every later write.
    fn lock(&self) -> MutexGuard<'_, ()> {
        self.lock.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }
}

/// Directory holding `settings.json`. `MIO_SETTINGS_DIR` relocates it (see
/// [`mio_env::env_dir`]), else `MIO_APP_DATA_DIR` (see [`crate::paths::app_config_root`]):
/// an e2e run resetting settings to a known state would otherwise wipe the developer's real ones.
fn settings_path(app: &AppHandle) -> Result<std::path::PathBuf, SettingsError> {
    let dir = match env_dir("MIO_SETTINGS_DIR") {
        Some(dir) => dir,
        None => crate::paths::app_config_root(app).map_err(|e| SettingsError::Io(e.to_string()))?,
    };
    std::fs::create_dir_all(&dir).map_err(|e| SettingsError::Io(e.to_string()))?;
    Ok(dir.join("settings.json"))
}

/// Load persisted settings, returning defaults when the file is absent. A key no longer in
/// [`AppSettings`] is ignored here and dropped on the next save.
pub fn load(app: &AppHandle) -> Result<AppSettings, SettingsError> {
    let path = settings_path(app)?;
    match std::fs::read_to_string(&path) {
        Ok(s) => serde_json::from_str(&s).map_err(|e| SettingsError::Parse(e.to_string())),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(AppSettings::default()),
        Err(e) => Err(SettingsError::Io(e.to_string())),
    }
}

/// Persist `settings` through a sibling temp file and a rename, so a crash mid-write cannot
/// leave a truncated `settings.json`. Callers outside this module go through [`update`] or [`replace`].
fn save(app: &AppHandle, settings: &AppSettings) -> Result<(), SettingsError> {
    use std::io::Write;

    let path = settings_path(app)?;
    let json =
        serde_json::to_string_pretty(settings).map_err(|e| SettingsError::Parse(e.to_string()))?;
    let tmp = path.with_file_name("settings.json.tmp");
    let io = |e: std::io::Error| SettingsError::Io(e.to_string());
    let written = std::fs::File::create(&tmp).and_then(|mut file| {
        file.write_all(json.as_bytes())?;
        file.sync_all()
    });
    if let Err(e) = written {
        let _ = std::fs::remove_file(&tmp);
        return Err(io(e));
    }
    // Windows refuses to replace a file another process holds open without share-delete.
    // Retry briefly; never fall back to an in-place write.
    let mut attempt = 1;
    loop {
        match std::fs::rename(&tmp, &path) {
            Ok(()) => return Ok(()),
            Err(_) if attempt < RENAME_ATTEMPTS => {
                attempt += 1;
                std::thread::sleep(RENAME_RETRY_DELAY);
            }
            Err(e) => {
                let _ = std::fs::remove_file(&tmp);
                return Err(io(e));
            }
        }
    }
}

/// Applies `changes` in order to a fresh read of the file and saves, all under the store lock.
/// Returns the resulting settings. A failed save leaves the file as it was.
pub fn update(
    app: &AppHandle,
    store: &SettingsStore,
    changes: Vec<SettingsChange>,
) -> Result<AppSettings, SettingsError> {
    let _guard = store.lock();
    let mut settings = load(app)?;
    for change in changes {
        settings.apply(change);
    }
    save(app, &settings)?;
    Ok(settings)
}

/// Replaces the whole file under the store lock. Only for resetting settings to a known object
/// (e2e fixtures); app code changes single fields through [`update`].
pub fn replace(
    app: &AppHandle,
    store: &SettingsStore,
    settings: &AppSettings,
) -> Result<(), SettingsError> {
    let _guard = store.lock();
    save(app, settings)
}
