mod executor;

pub use executor::*;

#[cfg(target_os = "macos")]
mod macos;

#[cfg(target_os = "windows")]
mod windows;

#[cfg(target_os = "linux")]
mod linux;

use std::sync::Arc;
#[cfg(not(target_os = "macos"))]
use tauri::WebviewWindow;
use tauri::Runtime;

/// Create a platform-specific executor for the given webview (sandbox-mio patch: a `Webview`, not a
/// `WebviewWindow`, so child webviews are drivable)
#[cfg(target_os = "macos")]
pub fn create_executor<R: Runtime + 'static>(
    webview: tauri::Webview<R>,
) -> Arc<dyn PlatformExecutor> {
    Arc::new(macos::MacOSExecutor::new(webview))
}

/// Create a platform-specific executor for the given window
#[cfg(target_os = "windows")]
pub fn create_executor<R: Runtime + 'static>(
    window: WebviewWindow<R>,
) -> Arc<dyn PlatformExecutor> {
    Arc::new(windows::WindowsExecutor::new(window))
}

/// Create a platform-specific executor for the given window
#[cfg(target_os = "linux")]
pub fn create_executor<R: Runtime + 'static>(
    window: WebviewWindow<R>,
) -> Arc<dyn PlatformExecutor> {
    Arc::new(linux::LinuxExecutor::new(window))
}
